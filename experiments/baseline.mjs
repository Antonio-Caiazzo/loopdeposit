// Registro locale a processo singolo. Le operazioni sono atomiche nel turno JS.
// Solo le regole del percorso misurato: niente disco, consenso o trasporto.
import assert from "node:assert/strict";
export class Central {
  items = new Map();
  credits = new Map();
  balance = 0n;
  active = 0n;
  owed = 0n;
  cycle = 0n;
  constructor(operators) {
    this.operators = new Set(operators);
  }
  register(merchant, id, deposit) {
    assert(
      this.operators.has(merchant) && id && !this.items.has(id) && deposit > 0n,
    );
    this.items.set(id, { merchant, deposit, state: 0 });
  }
  prepare(merchant, id, consumer) {
    const x = this.items.get(id);
    assert(
      this.operators.has(merchant) &&
        x.merchant === merchant &&
        x.state === 0 &&
        consumer,
    );
    Object.assign(x, {
      consumer,
      cycle: ++this.cycle,
      state: 1,
      deadline: Date.now() + 900000,
    });
  }
  checkout(consumer, id, cycle, value) {
    const x = this.items.get(id);
    assert(
      x.state === 1 &&
        x.cycle === cycle &&
        x.consumer === consumer &&
        x.deposit === value &&
        Date.now() < x.deadline &&
        this.operators.has(x.merchant),
    );
    x.state = 2;
    this.balance += value;
    this.active += value;
  }
  giveBack(merchant, id, cycle) {
    const x = this.items.get(id);
    assert(this.operators.has(merchant) && x.state === 2 && x.cycle === cycle);
    this.credits.set(
      x.consumer,
      (this.credits.get(x.consumer) ?? 0n) + x.deposit,
    );
    this.active -= x.deposit;
    this.owed += x.deposit;
    Object.assign(x, { state: 0, consumer: null, merchant });
  }
  withdraw(consumer) {
    const v = this.credits.get(consumer) ?? 0n;
    assert(v > 0n && this.balance >= v);
    this.credits.set(consumer, 0n);
    this.balance -= v;
    this.owed -= v;
  }
}
