import fs from "node:fs";
import solc from "solc";
const files = [
  "contracts/LoopDeposit.sol",
  "test/fixtures/Laboratory.sol",
].filter((f) => fs.existsSync(f));
const input = {
  language: "Solidity",
  sources: Object.fromEntries(
    files.map((f) => [f, { content: fs.readFileSync(f, "utf8") }]),
  ),
  settings: {
    evmVersion: "cancun",
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};
const result = JSON.parse(
  solc.compile(JSON.stringify(input), {
    import: (p) => ({ contents: fs.readFileSync("node_modules/" + p, "utf8") }),
  }),
);
for (const e of result.errors ?? []) {
  console.error(e.formattedMessage);
  if (e.severity === "error") process.exit(1);
}
fs.mkdirSync("artifacts", { recursive: true });
fs.mkdirSync("lib", { recursive: true });
for (const f of files)
  for (const [name, c] of Object.entries(result.contracts[f])) {
    fs.writeFileSync(
      "artifacts/" + name + ".json",
      JSON.stringify({ abi: c.abi, bytecode: "0x" + c.evm.bytecode.object }),
    );
    if (name === "LoopDeposit")
      fs.writeFileSync("lib/abi.json", JSON.stringify(c.abi, null, 2) + "\n");
  }
console.log("solc", solc.version(), files);
