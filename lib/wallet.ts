import {
  BrowserProvider,
  Contract,
  JsonRpcProvider,
  keccak256,
  type Eip1193Provider,
} from "ethers";
import type { Snapshot } from "./models";
import abi from "./abi.json";
type Injected = Eip1193Provider & {
  on?: (name: string, fn: () => void) => void;
  removeListener?: (name: string, fn: () => void) => void;
};
declare global {
  interface Window {
    ethereum?: Injected;
  }
}
export async function connect() {
  const wallet = window.ethereum;
  if (!wallet)
    throw Error("Installa MetaMask oppure scegli un account di prova.");
  if (Number(await wallet.request({ method: "eth_chainId" })) !== 31337)
    throw Error("Seleziona Hardhat locale 31337 in MetaMask.");
  const accounts = (await wallet.request({
    method: "eth_requestAccounts",
  })) as string[];
  if (!accounts.length) throw Error("Nessun account selezionato.");
  return accounts[0];
}
export async function send(
  s: Snapshot,
  user: string,
  injected: boolean,
  method: string,
  args: unknown[],
  pending: (hash: string) => void,
) {
  const local = new JsonRpcProvider(
    s.test ? "http://127.0.0.1:8546" : "http://127.0.0.1:8545",
    undefined,
    {
      cacheTimeout: -1,
      batchMaxCount: 1,
    },
  );
  try {
    if (
      ![
        "registerMerchant",
        "revokeMerchant",
        "registerContainer",
        "prepareCheckout",
        "cancelCheckout",
        "checkout",
        "returnContainer",
        "withdrawRefund",
      ].includes(method)
    )
      throw Error("Operazione sconosciuta");
    if ((await local.send("hardhat_metadata", [])).instanceId !== s.instance)
      throw Error("La rete è cambiata. Ricarica.");
    if (injected && !window.ethereum) throw Error("Riconnetti il wallet.");
    const provider = injected ? new BrowserProvider(window.ethereum!) : local;
    if (
      (await provider.getNetwork()).chainId !== 31337n ||
      keccak256(await provider.getCode(s.address)) !== s.code
    )
      throw Error("Usa solo Hardhat locale 31337.");
    if (injected) {
      const [a, b] = await Promise.all([
        provider.getBlock(s.height),
        local.getBlock(s.height),
      ]);
      if (!a || !b || a.hash !== b.hash)
        throw Error("Il wallet è connesso a un nodo diverso.");
    }
    const signer = await provider.getSigner(user);
    const c = new Contract(s.address, abi, signer);
    const tx = await c.getFunction(method).send(...args);
    pending(tx.hash);
    const receipt = await local.waitForTransaction(tx.hash, 1, 45000);
    if (receipt?.status !== 1)
      throw Error("Transazione non confermata. Controlla lo storico.");
    return tx.hash as string;
  } finally {
    local.destroy();
  }
}
