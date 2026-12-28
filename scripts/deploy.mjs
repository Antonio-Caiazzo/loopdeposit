import { local, deploy } from "./lib.mjs";
import { keccak256 } from "ethers";
import fs from "node:fs";
const { provider, actors } = await local();
const c = await deploy(actors[0]);
const address = await c.getAddress();
const info = {
  address,
  block: (await c.deploymentTransaction().wait()).blockNumber,
  code: keccak256(await provider.getCode(address)),
  instance: (await provider.send("hardhat_metadata", [])).instanceId,
  actors: actors.slice(0, 9).map((a) => a.address),
};
fs.mkdirSync(".local", { recursive: true });
fs.writeFileSync(
  process.env.LOOP_E2E === "1" ? ".local/test.json" : ".local/network.json",
  JSON.stringify(info),
);
console.log("LoopDeposit locale", address);
