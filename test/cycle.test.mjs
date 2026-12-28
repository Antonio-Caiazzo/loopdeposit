import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, deploy, id, amount, mine } from "../scripts/lib.mjs";
test("Bar A e Bar B: prestito, restituzione, credito, prelievo, diniego duplicato, nuovo ciclo", async (t) => {
  const { actors, close, provider } = await fresh();
  t.after(close);
  const [admin, a, b, user] = actors;
  const c = await deploy(admin);
  for (const m of [a, b]) await mine(c.registerMerchant(m.address));
  const key = id("LD-001");
  await mine(c.connect(a).registerContainer(key, amount));
  for (const [i, merchant] of [a, b].entries()) {
    await mine(c.connect(merchant).prepareCheckout(key, user.address));
    const cycle = BigInt(i + 1);
    await mine(c.connect(user).checkout(key, cycle, { value: amount }));
    assert.equal((await c.containers(key)).state, 2n);
    assert.equal(await c.activeDeposits(), amount);
    await mine(c.connect(b).returnContainer(key, cycle));
    assert.equal((await c.containers(key)).custodian, b.address);
    assert.equal(await c.activeDeposits(), 0n);
    assert.equal(await c.credits(user.address), amount);
    assert.equal(await c.credits(b.address), 0n);
    await mine(c.connect(user).withdrawRefund());
    assert.equal(await c.credits(user.address), 0n);
    assert.equal(await provider.getBalance(c.target), 0n);
    await assert.rejects(
      c.connect(b).returnContainer.staticCall(key, cycle),
      /WrongState/,
    );
  }
  assert.equal(await c.completed(), 2n);
});
