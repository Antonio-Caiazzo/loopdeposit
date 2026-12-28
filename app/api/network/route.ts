import fs from "node:fs/promises";
import {
  Contract,
  JsonRpcProvider,
  keccak256,
  decodeBytes32String,
  formatEther,
  getAddress,
  ZeroAddress,
} from "ethers";
import type { Config, Snapshot, Entry } from "@/lib/models";
import abi from "@/lib/abi.json";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const rpc = new JsonRpcProvider(
    process.env.LOOP_E2E === "1"
      ? "http://127.0.0.1:8546"
      : "http://127.0.0.1:8545",
    31337,
    {
      staticNetwork: true,
      batchMaxCount: 1,
      cacheTimeout: -1,
    },
  );
  try {
    const cfg: Config = JSON.parse(
      await fs.readFile(
        process.env.LOOP_E2E === "1"
          ? ".local/test.json"
          : ".local/network.json",
        "utf8",
      ),
    );
    const params = new URL(req.url).searchParams;
    const address = getAddress(
      params.get("user") ||
        cfg.actors[Number(params.get("demo"))] ||
        ZeroAddress,
    );
    const metadata = await rpc.send("hardhat_metadata", []);
    const height = await rpc.getBlockNumber(),
      opt = { blockTag: height };
    if (
      metadata.instanceId !== cfg.instance ||
      Number(metadata.chainId) !== 31337 ||
      keccak256(await rpc.getCode(cfg.address, height)) !== cfg.code
    )
      throw Error("Nodo cambiato");
    const c = new Contract(cfg.address, abi, rpc);
    const logs = await rpc.getLogs({
      address: cfg.address,
      fromBlock: cfg.block,
      toBlock: height,
    });
    const ids = new Map<string, string>(),
      operators = new Set<string>();
    const events: Entry[] = [];
    for (const l of logs) {
      const entry = c.interface.parseLog(l);
      if (!entry) continue;
      const a = entry.args;
      if (entry.name === "Registered") {
        let label = a.id;
        try {
          label = decodeBytes32String(a.id);
        } catch {}
        ids.set(a.id, label);
      }
      if (entry.name === "Merchant") operators.add(a.account);
      events.push({
        name:
          entry.name === "Merchant"
            ? a.enabled
              ? "Enabled"
              : "Disabled"
            : entry.name,
        merchant: a.merchant ?? a.account ?? a.actor,
        id: ids.get(a.id),
        consumer: a.consumer,
        previous: a.previous,
        cycle: a.cycle?.toString(),
        amount:
          (a.deposit ?? a.amount) != null
            ? formatEther(a.deposit ?? a.amount)
            : undefined,
        block: l.blockNumber,
        hash: l.transactionHash,
      });
    }
    const items = [];
    for (const [id, code] of ids) {
      const row = await c.containers(id, opt);
      items.push({
        id,
        code,
        state: Number(row.state),
        cycle: String(row.cycle),
        custodian: row.custodian,
        consumer: row.consumer,
        deadline: Number(row.deadline),
        release: row.state === 1n && (await c.releasable(id, opt)),
        deposit: formatEther(row.deposit),
      });
    }
    const merchants = await Promise.all(
      [...operators].map(async (address) => ({
        address,
        enabled: Boolean(await c.merchants(address, opt)),
      })),
    );
    if (BigInt(items.length) !== (await c.registered(opt)))
      throw Error("Registro incompleto");
    const data: Snapshot = {
      test: process.env.LOOP_E2E === "1",
      ...cfg,
      height,
      items,
      events: events.reverse(),
      merchants,
      admin: await c.admin(opt),
      completed: String(await c.completed(opt)),
      active: formatEther(await c.activeDeposits(opt)),
      refundable: formatEther(await c.refundable(opt)),
      credit: formatEther(await c.credits(address, opt)),
      balance: formatEther(await rpc.getBalance(c.target, height)),
    };
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      {
        error:
          "Nodo o contratto non disponibile. Avvia la rete locale, esegui il deploy e ricarica.",
      },
      { status: 503 },
    );
  } finally {
    rpc.destroy();
  }
}
