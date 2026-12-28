import { defineConfig } from "hardhat/config";
export default defineConfig({
  solidity: "0.8.30",
  networks: { default: { type: "edr-simulated", chainId: 31337 } },
});
