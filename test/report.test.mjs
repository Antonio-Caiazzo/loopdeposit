import { test } from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { summarize } from "../experiments/stats.mjs";
import { Central } from "../experiments/baseline.mjs";
test("Report coerente con operazioni, credito, condizioni negative e checkpoint", () => {
  const read = (k) => fs.readFileSync("experiments/results/" + k, "utf8");
  const { rq1, rq2, rq3, meta } = JSON.parse(read("results.json"));
  const rows = JSON.parse(read("observations.json"));
  assert.equal(
    read("operations.csv"),
    [Object.keys(rows[0]), ...rows.map(Object.values)]
      .map((r) => r.join(","))
      .join("\n") + "\n",
  );
  assert.deepEqual(summarize(rows), rq3);
  assert.equal(rq1.events.length, 10);
  assert.equal(rq1.checks.length, 60);
  for (const x of rq1.events)
    assert(x.legitimate && x.duplicateBlocked && x.unauthorizedBlocked);
  for (const x of rq1.checks)
    assert(x.ok && BigInt(x.balance) >= BigInt(x.active) + BigInt(x.owed));
  for (const x of rq2) {
    assert.equal(x.closed, x.mode === "Pull");
    assert(x.independent);
    assert.equal(x.paidOnRetryWei, meta.depositWei);
  }
});
test("Il registro centrale verifica ruolo, importo, prestito e doppio rimborso", () => {
  const b = new Central(["a", "b"]);
  b.register("a", "1", 42n);
  assert.throws(() => b.prepare("b", "1", "x"));
  b.prepare("a", "1", "x");
  assert.throws(() => b.checkout("y", "1", 1n, 42n));
  assert.throws(() => b.checkout("x", "1", 1n, 41n));
  b.checkout("x", "1", 1n, 42n);
  assert.throws(() => b.giveBack("b", "1", 2n));
  b.giveBack("b", "1", 1n);
  assert.throws(() => b.giveBack("a", "1", 1n));
  b.withdraw("x");
  assert.throws(() => b.withdraw("x"));
});
