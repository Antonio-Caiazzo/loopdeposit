import { local, seed, readContract } from "./lib.mjs";
const { provider, actors } = await local();
const c = await readContract(provider, actors);
if ((await c.registered()) !== 0n)
  throw Error("Registro non vuoto. Per una nuova demo esegui deploy:local.");
await seed(actors, c);
console.log(
  "3 operatori, 5 clienti di prova e",
  Number(await c.registered()),
  "contenitori",
);
