import { fresh, deploy, id, amount, mine, seed } from "../scripts/lib.mjs";
import { isolation } from "./isolation.mjs";
import { Central } from "./baseline.mjs";
import { steps, sizes, summarize } from "./stats.mjs";
import { execFileSync } from "node:child_process";
import { ZeroAddress } from "ethers";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import solc from "solc";
const key = (i) => id("LD-" + String(i + 1).padStart(3, "0"));
const meta = {
  at: new Date().toISOString(),
  revision: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  node: process.version,
  hardhat: JSON.parse(fs.readFileSync("node_modules/hardhat/package.json"))
    .version,
  solc: solc.version(),
  cpu: os.cpus()[0].model,
  os: os.platform() + " " + os.release() + " " + os.arch(),
  ramGiB: os.totalmem() / 2 ** 30,
  depositWei: amount.toString(),
  operators: 3,
  customers: 5,
};
async function integrity() {
  const { actors, provider, close } = await fresh();
  try {
    const c = await deploy(actors[0]);
    await seed(actors, c);
    const events = [],
      checks = [];
    async function audit(i, stage) {
      const items = await Promise.all(
        Array.from({ length: 10 }, (_, j) => c.containers(key(j))),
      );
      const credits = await Promise.all(
        actors.slice(4, 9).map((x) => c.credits(x.address)),
      );
      const active = items.reduce(
          (s, x) => s + (x.state === 2n ? x.deposit : 0n),
          0n,
        ),
        owed = credits.reduce((a, b) => a + b, 0n);
      const balance = await provider.getBalance(c.target);
      const ok =
        active === (await c.activeDeposits()) &&
        owed === (await c.refundable()) &&
        balance >= active + owed &&
        items.every((x) =>
          x.state === 0n
            ? x.consumer === ZeroAddress
            : x.consumer !== ZeroAddress,
        );
      checks.push({
        i,
        stage,
        active: String(active),
        owed: String(owed),
        balance: String(balance),
        ok,
      });
      assert(ok);
    }
    async function denied(signer, k, cycle, rule) {
      try {
        await c.connect(signer).returnContainer.staticCall(k, cycle);
        return false;
      } catch (e) {
        if (e.revert?.name !== rule) throw e;
        return true;
      }
    }
    for (let i = 0; i < 10; i++) {
      const a = actors[1 + (i % 3)],
        b = actors[1 + ((i + 1) % 3)],
        u = actors[4 + (i % 5)],
        cycle = i + 1,
        k = key(i);
      await mine(c.connect(a).prepareCheckout(k, u.address));
      await audit(i, "reserved");
      await mine(c.connect(u).checkout(k, cycle, { value: amount }));
      await audit(i, "borrowed");
      const unauthorized = await denied(
        actors[4 + ((i + 1) % 5)],
        k,
        cycle,
        "Forbidden",
      );
      await audit(i, "unauthorized");
      await mine(c.connect(b).returnContainer(k, cycle));
      await audit(i, "returned");
      const legitimate =
        (await c.containers(k)).custodian === b.address &&
        (await c.credits(u.address)) === amount &&
        (await c.credits(b.address)) === 0n;
      const duplicate = await denied(b, k, cycle, "WrongState");
      await audit(i, "duplicate");
      await mine(c.connect(u).withdrawRefund());
      await audit(i, "withdrawn");
      events.push({
        cycle,
        unauthorizedBlocked: unauthorized,
        legitimate,
        duplicateBlocked: duplicate,
      });
      assert(legitimate && duplicate && unauthorized);
    }
    assert.equal(await c.completed(), 10n);
    return { events, checks };
  } finally {
    await close();
  }
}
async function bench(n) {
  const { actors, close } = await fresh();
  try {
    const c = await deploy(actors[0]);
    await seed(actors, c, n);
    const central = new Central(actors.slice(1, 4).map((x) => x.address));
    for (let i = 0; i < n; i++)
      central.register(actors[1 + (i % 3)].address, key(i), amount);
    const rows = [];
    // Warm up on the last container and follow its new custodian if reused.
    for (let round = 0; round <= 10; round++) {
      const i = round ? round - 1 : n - 1,
        k = key(i),
        cycle = BigInt(round + 1);
      const a = actors[1 + ((i + (round && i === n - 1 ? 1 : 0)) % 3)],
        b = actors[1 + ((i + 1 + (round && i === n - 1 ? 1 : 0)) % 3)],
        user = actors[4 + (round ? i % 5 : 0)];
      const chain = [
        () => c.connect(a).prepareCheckout(k, user.address),
        () => c.connect(user).checkout(k, cycle, { value: amount }),
        () => c.connect(b).returnContainer(k, cycle),
        () => c.connect(user).withdrawRefund(),
      ];
      const base = [
        () => central.prepare(a.address, k, user.address),
        () => central.checkout(user.address, k, cycle, amount),
        () => central.giveBack(b.address, k, cycle),
        () => central.withdraw(user.address),
      ];
      for (const [j, op] of steps.entries()) {
        const start = performance.now();
        const rec = await mine(chain[j]());
        const evm = performance.now() - start;
        const before = performance.now();
        base[j]();
        const ms = performance.now() - before;
        assert.equal(rec.status, 1);
        if (round)
          rows.push({
            n,
            round,
            op,
            gas: Number(rec.gasUsed),
            evm,
            central: ms,
          });
      }
      assert.equal(
        central.items.get(k).merchant,
        (await c.containers(k)).custodian,
      );
      assert.equal(central.balance, 0n);
      assert.equal((await c.activeDeposits()) + (await c.refundable()), 0n);
    }
    return rows;
  } finally {
    await close();
  }
}
const rq1 = await integrity(),
  rq2 = [await isolation(false), await isolation(true)],
  raw = [];
for (const n of sizes) raw.push(...(await bench(n)));
const rq3 = summarize(raw);
const out = process.argv.includes("--archive")
  ? "experiments/results"
  : ".local/runs/" + Date.now();
fs.mkdirSync(out, { recursive: true });
const json = (name, v) =>
  fs.writeFileSync(
    out + "/" + name + ".json",
    JSON.stringify(v, null, 2) + "\n",
  );
json("results", { meta, rq1, rq2, rq3 });
json("observations", raw);
fs.writeFileSync(
  out + "/operations.csv",
  [Object.keys(raw[0]), ...raw.map(Object.values)]
    .map((x) => x.join(","))
    .join("\n") + "\n",
);
console.table(
  rq3.map((x) => ({
    n: x.n,
    gas: x.total.gas.mean,
    ms: x.total.evm.mean,
    baselineMs: x.total.central.mean,
  })),
);
console.log(out);
