import { test } from "node:test";
import assert from "node:assert/strict";
import { ZeroAddress, ZeroHash } from "ethers";
import { fresh, deploy, id, amount, mine } from "../scripts/lib.mjs";
import { isolation } from "../experiments/isolation.mjs";
const k = id("demo");
async function fixture(t) {
  const { actors, close, rpc, provider } = await fresh();
  t.after(close);
  const [admin, a, b, u, v] = actors,
    c = await deploy(admin);
  await mine(c.registerMerchant(a.address));
  await mine(c.registerMerchant(b.address));
  await mine(c.connect(a).registerContainer(k, amount));
  const prepare = async () => mine(c.connect(a).prepareCheckout(k, u.address));
  const borrow = async () =>
    mine(c.connect(u).checkout(k, 1, { value: amount }));
  return { c, admin, a, b, u, v, prepare, borrow, rpc, provider };
}
test("Autorizzazioni, zero, duplicati e custodia", async (t) => {
  const { c, a, u, b } = await fixture(t);
  await assert.rejects(
    c.connect(u).registerMerchant.staticCall(u.address),
    /Forbidden/,
  );
  await assert.rejects(
    c.connect(u).revokeMerchant.staticCall(a.address),
    /Forbidden/,
  );
  await assert.rejects(c.registerMerchant.staticCall(ZeroAddress), /Invalid/);
  await assert.rejects(c.registerMerchant.staticCall(a.address), /Invalid/);
  await assert.rejects(
    c.connect(u).registerContainer.staticCall(id("x"), amount),
    /Forbidden/,
  );
  for (const [key, value] of [
    [ZeroHash, amount],
    [k, amount],
    [id("zero"), 0n],
  ])
    await assert.rejects(
      c.connect(a).registerContainer.staticCall(key, value),
      /Invalid/,
    );
  await assert.rejects(
    c.connect(b).prepareCheckout.staticCall(k, u.address),
    /Forbidden/,
  );
  await assert.rejects(
    c.connect(a).prepareCheckout.staticCall(k, ZeroAddress),
    /Invalid/,
  );
});
test("Importo esatto, identità, secondo checkout e ritorno non autorizzato", async (t) => {
  const { c, a, u, v, prepare, borrow } = await fixture(t);
  await prepare();
  await assert.rejects(
    c.connect(a).prepareCheckout.staticCall(k, v.address),
    /WrongState/,
  );
  for (const value of [0n, amount - 1n, amount + 1n])
    await assert.rejects(
      c.connect(u).checkout.staticCall(k, 1, { value }),
      /WrongDeposit/,
    );
  await assert.rejects(
    c.connect(v).checkout.staticCall(k, 1, { value: amount }),
    /Forbidden/,
  );
  await borrow();
  await assert.rejects(
    c.connect(u).checkout.staticCall(k, 1, { value: amount }),
    /WrongState/,
  );
  await assert.rejects(
    c.connect(v).returnContainer.staticCall(k, 1),
    /Forbidden/,
  );
  assert.equal(await c.activeDeposits(), amount);
});
test("Scadenza esatta, annullamento, riattivazione e checkout superato", async (t) => {
  const { c, a, u, v, prepare, rpc } = await fixture(t);
  await prepare();
  await assert.rejects(c.connect(v).cancelCheckout.staticCall(k), /Forbidden/);
  await rpc("evm_setNextBlockTimestamp", [
    Number((await c.containers(k)).deadline),
  ]);
  await rpc("evm_mine");
  await assert.rejects(
    c.connect(u).checkout.staticCall(k, 1, { value: amount }),
    /Expired/,
  );
  assert(await c.releasable(k));
  await mine(c.connect(v).cancelCheckout(k));
  await prepare();
  await assert.rejects(
    c.connect(u).checkout.staticCall(k, 1, { value: amount }),
    /WrongCycle/,
  );
  await mine(c.revokeMerchant(a.address));
  await mine(c.registerMerchant(a.address));
  await assert.rejects(
    c.connect(u).checkout.staticCall(k, 2, { value: amount }),
    /Forbidden/,
  );
  await mine(c.connect(v).cancelCheckout(k));
  await prepare();
  await mine(c.connect(a).cancelCheckout(k));
  assert.equal(await c.activeDeposits(), 0n);
});
test("Replay tra cicli, revoca in prestito e assenza di prelievo privilegiato", async (t) => {
  const { c, a, b, u, v, prepare, borrow } = await fixture(t);
  await prepare();
  await borrow();
  await mine(c.revokeMerchant(a.address));
  await assert.rejects(
    c.connect(a).returnContainer.staticCall(k, 1),
    /Forbidden/,
  );
  await mine(c.connect(b).returnContainer(k, 1));
  for (const signer of [c, c.connect(v), c.connect(b)])
    await assert.rejects(signer.withdrawRefund.staticCall(), /NoCredit/);
  await mine(c.connect(b).prepareCheckout(k, v.address));
  await mine(c.connect(v).checkout(k, 2, { value: amount }));
  await assert.rejects(
    c.connect(b).returnContainer.staticCall(k, 1),
    /WrongCycle/,
  );
  await mine(c.connect(u).withdrawRefund());
  await assert.rejects(c.connect(u).withdrawRefund.staticCall(), /NoCredit/);
  assert.equal(await c.activeDeposits(), amount);
  await mine(c.connect(b).returnContainer(k, 2));
  assert.equal(await c.credits(v.address), amount);
});
test("Richiamo del destinatario durante il prelievo, un solo pagamento", async (t) => {
  const { c, admin, a, b } = await fixture(t);
  const p = await deploy(admin, "TestRecipient", c.target);
  await mine(c.connect(a).prepareCheckout(k, p.target));
  await mine(p.borrow(k, 1, { value: amount }));
  await mine(c.connect(b).returnContainer(k, 1));
  await mine(p.behavior(false, true));
  await mine(p.claim());
  assert(await p.blocked());
  assert.equal(await p.paid(), amount);
  assert.equal(await c.refundable(), 0n);
});
test("Credito cumulato, saldo eccedente e passività separate", async (t) => {
  const { c, a, u, rpc, provider } = await fixture(t);
  await rpc("hardhat_setBalance", [c.target, "0x11"]);
  for (const n of [1n, 2n]) {
    await mine(c.connect(a).prepareCheckout(k, u.address));
    await mine(c.connect(u).checkout(k, n, { value: amount }));
    assert.equal(
      (await c.activeDeposits()) + (await c.refundable()),
      n * amount,
    );
    await mine(c.connect(a).returnContainer(k, n));
    assert.equal(await c.credits(u.address), n * amount);
    assert.equal(await provider.getBalance(c.target), n * amount + 17n);
  }
  await mine(c.connect(u).withdrawRefund());
  assert.equal(await provider.getBalance(c.target), 17n);
});
for (const push of [false, true])
  test(
    "Rifiuto, secondo consumatore e riprova " + (push ? "push" : "pull"),
    async () => {
      await isolation(push);
    },
  );
