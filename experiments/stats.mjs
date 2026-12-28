import assert from "node:assert/strict";
export const steps = [
  "prepareCheckout",
  "checkout",
  "returnContainer",
  "withdrawRefund",
];
export const sizes = [10, 50, 100];
function stats(a) {
  const ordered = [...a].sort((a, b) => a - b);
  const pct = (q) => ordered[Math.ceil(q * ordered.length) - 1];
  return {
    mean: a.reduce((x, y) => x + y, 0) / a.length,
    p50: pct(0.5),
    p95: pct(0.95),
  };
}
export function summarize(rows) {
  assert.equal(rows.length, 120);
  return sizes.map((n) => {
    const b = rows.filter((x) => x.n === n);
    const metric = (rows) => ({
      evm: stats(rows.map((v) => v.evm)),
      central: stats(rows.map((v) => v.central)),
      gas: stats(rows.map((v) => v.gas)),
    });
    const cycles = Array.from({ length: 10 }, (_, i) => {
      const seq = b.filter((x) => x.round === i + 1);
      assert.deepEqual(
        seq.map((x) => x.op),
        steps,
      );
      for (const x of seq) assert(x.evm >= 0 && x.central >= 0 && x.gas > 0);
      const sum = (k) => seq.reduce((s, x) => s + x[k], 0);
      return { evm: sum("evm"), central: sum("central"), gas: sum("gas") };
    });
    const total = metric(cycles);
    return {
      n,
      total,
      evmRate: 1000 / total.evm.mean,
      centralRate: 1000 / total.central.mean,
      ops: steps.map((op) => ({ op, ...metric(b.filter((x) => x.op === op)) })),
    };
  });
}
