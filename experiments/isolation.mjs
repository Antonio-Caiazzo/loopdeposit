import { fresh, deploy, id, amount, mine } from "../scripts/lib.mjs";
import assert from "node:assert/strict";
export async function isolation(push) {
  const { actors, close } = await fresh();
  try {
    const [admin, a, b, u] = actors;
    const c = await deploy(admin, push ? "PushLab" : "LoopDeposit");
    const p = await deploy(admin, "TestRecipient", c.target);
    for (const op of [a, b]) await mine(c.registerMerchant(op.address));
    const key = id("refuse"),
      other = id("ok");
    for (const k of [key, other])
      await mine(c.connect(a).registerContainer(k, amount));
    await mine(c.connect(a).prepareCheckout(key, p.target));
    await mine(p.borrow(key, 1, { value: amount }));
    const giveBack = () =>
      mine(c.connect(b).returnContainer(key, 1, { gasLimit: 400000 }));
    if (push) {
      await assert.rejects(
        c.connect(b).returnContainer.staticCall(key, 1),
        /TransferFailed/,
      );
      await assert.rejects(giveBack());
    } else {
      await giveBack();
      await assert.rejects(
        p.claim.staticCall(),
        (err) => c.interface.parseError(err.data)?.name === "TransferFailed",
      );
      await assert.rejects(mine(p.claim({ gasLimit: 400000 })));
    }
    const closed = (await c.containers(key)).state === 0n;
    const credit = await c.credits(p.target);
    const active = await c.activeDeposits();
    assert.equal(closed, !push);
    assert.equal(credit, push ? 0n : amount);
    assert.equal(active, push ? amount : 0n);
    await mine(c.connect(a).prepareCheckout(other, u.address));
    await mine(c.connect(u).checkout(other, 2, { value: amount }));
    await mine(c.connect(b).returnContainer(other, 2));
    if (!push) await mine(c.connect(u).withdrawRefund());
    const independent =
      (await c.containers(other)).state === 0n &&
      (await c.credits(u.address)) === 0n;
    assert(independent);
    await mine(p.behavior(false, false));
    if (push) await giveBack();
    else await mine(p.claim());
    const paid = await p.paid();
    assert.equal(paid, amount);
    assert.equal((await c.activeDeposits()) + (await c.refundable()), 0n);
    return {
      mode: push ? "Push" : "Pull",
      closed,
      creditWei: String(credit),
      activeWei: String(active),
      independent,
      paidOnRetryWei: String(paid),
    };
  } finally {
    await close();
  }
}
