import {
  BrowserProvider,
  ContractFactory,
  JsonRpcProvider,
  encodeBytes32String,
  parseEther,
  Contract,
  keccak256,
} from "ethers";
import fs from "node:fs";
import { network } from "hardhat";
export const id = encodeBytes32String;
export const amount = parseEther("0.01");
export const artifact = (name) =>
  JSON.parse(fs.readFileSync("artifacts/" + name + ".json"));
export async function fresh() {
  const connection = await network.create();
  const provider = new BrowserProvider(connection.provider, undefined, {
    cacheTimeout: -1,
  });
  const actors = await provider.listAccounts();
  return {
    provider,
    actors,
    close: () => connection.close(),
    rpc: (method, params = []) =>
      connection.provider.request({ method, params }),
  };
}
export async function local() {
  const provider = new JsonRpcProvider(
    process.env.LOOP_E2E === "1"
      ? "http://127.0.0.1:8546"
      : "http://127.0.0.1:8545",
    undefined,
    {
      cacheTimeout: -1,
      batchMaxCount: 1,
    },
  );
  if (
    (await provider.getNetwork()).chainId !== 31337n ||
    !(await provider.send("hardhat_metadata", [])).instanceId
  )
    throw Error("È richiesto Hardhat locale");
  return { provider, actors: await provider.listAccounts() };
}
export async function deploy(signer, name = "LoopDeposit", ...args) {
  const a = artifact(name);
  const c = await new ContractFactory(a.abi, a.bytecode, signer).deploy(
    ...args,
  );
  await c.waitForDeployment();
  return c;
}
export const mine = async (tx) => (await tx).wait();
export async function seed(actors, c, count = 10) {
  for (const a of actors.slice(1, 4)) await mine(c.registerMerchant(a.address));
  for (let i = 0; i < count; i++)
    await mine(
      c
        .connect(actors[1 + (i % 3)])
        .registerContainer(id("LD-" + String(i + 1).padStart(3, "0")), amount),
    );
}
export async function readContract(provider, actors) {
  const info = JSON.parse(
    fs.readFileSync(
      process.env.LOOP_E2E === "1" ? ".local/test.json" : ".local/network.json",
    ),
  );
  if (
    info.instance !==
      (await provider.send("hardhat_metadata", [])).instanceId ||
    keccak256(await provider.getCode(info.address)) !== info.code
  )
    throw Error("Ripeti il deploy sul nodo corrente");
  return new Contract(info.address, artifact("LoopDeposit").abi, actors[0]);
}
