"use client";
import { useRef, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import QRCode from "qrcode";
import {
  formatEther,
  getAddress,
  encodeBytes32String,
  parseEther,
} from "ethers";
import {
  Wallet,
  RefreshCw,
  ArrowUpRight,
  ScanLine,
  FlaskConical,
  CheckCircle2,
  Store,
  ArrowDownToLine,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { connect, send } from "@/lib/wallet";
import type { Snapshot, Entry, Item } from "@/lib/models";
const labels = [
  "Amministratore",
  "Bar A",
  "Bar B",
  "Bar C",
  "Cliente 1",
  "Cliente 2",
  "Cliente 3",
  "Cliente 4",
  "Cliente 5",
];
const names: Record<string, string> = {
  Enabled: "Operatore attivato",
  Disabled: "Operatore revocato",
  Registered: "Contenitore registrato",
  Prepared: "Consegna preparata",
  Cancelled: "Prenotazione annullata",
  Borrowed: "Prestito attivo",
  Returned: "Reso confermato",
  Withdrawn: "Credito ritirato",
};
const receipts: Record<string, string> = {
  prepareCheckout:
    "Prenotazione pronta. Ora il cliente può versare la cauzione.",
  checkout: "Cauzione versata. Puoi ritirare il contenitore.",
  returnContainer: "Reso registrato. Il cliente può ritirare il credito.",
  withdrawRefund: "Credito trasferito al tuo wallet.",
  cancelCheckout: "Il contenitore è di nuovo disponibile.",
  registerMerchant: "Operatore autorizzato.",
  revokeMerchant: "Autorizzazione revocata.",
  registerContainer: "Contenitore aggiunto all’inventario.",
};
const short = (v: string) => v.slice(0, 6) + "…" + v.slice(-4);
const status = (item: Item) =>
  item.release
    ? "Da liberare"
    : ["Disponibile", "Prenotato", "In prestito"][item.state];
function QR({ code }: { code: string }) {
  const [img, setImg] = useState("");
  useEffect(() => {
    let on = true;
    QRCode.toDataURL(location.origin + "/app?id=" + encodeURIComponent(code), {
      width: 384,
      margin: 4,
      color: { dark: "#103d30" },
    }).then((x) => {
      if (on) setImg(x);
    });
    return () => {
      on = false;
    };
  }, [code]);
  return img ? (
    <a href={img} download={code + ".png"} className="qr">
      <Image
        width={144}
        height={144}
        src={img}
        unoptimized
        alt={"QR " + code}
      />
      <span>
        <ArrowDownToLine size={15} />
        Scarica QR
      </span>
    </a>
  ) : null;
}
function message(e: unknown) {
  const err = e as { code?: string | number; message?: string };
  if (err.code === "ACTION_REJECTED" || err.code === 4001)
    return "Firma annullata nel wallet.";
  if (err.code === "INVALID_ARGUMENT")
    return "Verifica il formato del codice, dell’indirizzo o della cauzione.";
  if (err.code === "CALL_EXCEPTION")
    return "Operazione rifiutata dal contratto. Verifica ruolo, importo e stato aggiornato.";
  return err.message && err.message.length < 135
    ? err.message
    : "Operazione non confermata. Aggiorna lo storico prima di riprovare.";
}
export default function Workspace() {
  const query = useSearchParams();
  const [index, setIndex] = useState(query.get("role") === "merchant" ? 1 : 4);
  const [wallet, setWallet] = useState("");
  const [data, setData] = useState<Snapshot>();
  const [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  const [code, setCode] = useState(query.get("id") || "LD-001");
  const [input, setInput] = useState(code);
  const [customer, setCustomer] = useState("");
  const [checked, setChecked] = useState("");
  const [tab, setTab] = useState<"account" | "network">("account");
  const [revision, setRevision] = useState(0);
  const change = useRef(0);
  const refresh = () => setRevision((r) => r + 1);
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const r = await fetch(
          "/api/network?demo=" + index + (wallet ? "&user=" + wallet : ""),
          { cache: "no-store" },
        );
        const value = await r.json();
        if (!r.ok) throw Error(value.error);
        if (live) {
          setData(value);
          setError("");
        }
      } catch (e) {
        if (live) {
          setError(message(e));
          setData(undefined);
        }
      }
    };
    void load();
    const timer = setInterval(load, 10000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [wallet, index, revision]);
  useEffect(() => {
    const provider = window.ethereum;
    if (!wallet || !provider) return;
    const reset = () => {
      change.current++;
      setWallet("");
      setData(undefined);
      setNote("Wallet cambiato. Sei tornato alla demo locale.");
      setChecked("");
    };
    provider.on?.("accountsChanged", reset);
    provider.on?.("chainChanged", reset);
    return () => {
      provider.removeListener?.("accountsChanged", reset);
      provider.removeListener?.("chainChanged", reset);
    };
  }, [wallet]);
  function selectCode(v: string) {
    setCode(v);
    setInput(v);
    setChecked("");
    setNote("");
    setTab("account");
  }
  function changeUser(i: number, w = "") {
    if (i === index && w === wallet) return;
    change.current++;
    setData(undefined);
    setWallet(w);
    setIndex(i);
    setNote("");
    setError("");
    setChecked("");
    setCustomer("");
    setTab("account");
  }
  async function handleWallet() {
    const nonce = change.current;
    if (wallet) {
      changeUser(4);
      return;
    }
    try {
      setBusy(true);
      changeUser(4, getAddress(await connect()));
    } catch (e) {
      if (nonce === change.current) {
        setNote(message(e));
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    } finally {
      setBusy(false);
    }
  }
  const top = (
    <>
      <header className="wrap mast">
        <Brand />
        <Link className="link" href="/lab">
          <FlaskConical size={18} />
          Research Lab
        </Link>
      </header>
    </>
  );
  if (!data)
    return (
      <>
        {top}
        <main id="main" className="wrap">
          <h1>{error || "Lettura della rete…"}</h1>
          {error && <Button onClick={refresh}>Riprova</Button>}
        </main>
      </>
    );
  const s = data,
    user = wallet || s.actors[index],
    admin = user === s.admin;
  const merchant = s.merchants.some((m) => m.enabled && m.address === user);
  const actor = (a?: string) =>
    a ? labels[s.actors.indexOf(a)] || short(a) : "—";
  const item = s.items.find((x) => x.code === code);
  const mine = s.items.filter((x) =>
    merchant ? x.custodian === user : x.consumer === user,
  );
  const ownEvents = s.events.filter((e) =>
    [e.consumer, e.merchant, e.previous].includes(user),
  );
  const token = item?.id + "/" + item?.cycle;
  const held = mine.filter((x) => x.state === 2);
  const active = formatEther(
    held.reduce((n, x) => n + parseEther(x.deposit), 0n),
  );
  async function transact(
    method: string,
    args: unknown[] = [],
    selected?: string,
  ) {
    const nonce = change.current;
    setBusy(true);
    setNote(wallet ? "Conferma nel wallet…" : "Invio al nodo locale…");
    try {
      const hash = await send(s, user, !!wallet, method, args, (h) =>
        setNote("In attesa di conferma " + short(h)),
      );
      if (nonce === change.current) {
        if (selected) selectCode(selected);
        setChecked("");
        setNote("Confermata · " + short(hash) + " — " + receipts[method]);
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    } catch (e) {
      if (nonce === change.current) {
        setNote(message(e));
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    } finally {
      refresh();
      setBusy(false);
    }
  }
  function form(e: FormEvent<HTMLFormElement>, kind: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      if (kind === "registerContainer") {
        const id = String(f.get("code")).trim().toUpperCase();
        if (!/^[A-Z0-9-]{1,31}$/.test(id))
          throw Error("Usa fino a 31 lettere, cifre o trattini.");
        const value = parseEther(String(f.get("value")).replace(",", "."));
        if (value <= 0n) throw Error("Inserisci una cauzione positiva.");
        void transact(kind, [encodeBytes32String(id), value], id);
      } else {
        const a = getAddress(String(f.get("address")).trim());
        void transact(kind, kind === "registerMerchant" ? [a] : [item!.id, a]);
      }
    } catch (err) {
      setNote(message(err));
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
  function history(list: Entry[]) {
    return (
      <section className="ledger">
        <h2>Storico</h2>
        {!list.length && <p>Le operazioni confermate appariranno qui.</p>}
        {list.map((e) => (
          <details key={e.hash}>
            <summary>
              {names[e.name]} {e.id}{" "}
              <span>{e.amount ? e.amount + " ETH" : "Blocco " + e.block}</span>
            </summary>
            <p>
              {actor(e.merchant)} {e.consumer && actor(e.consumer)}{" "}
              {e.cycle && " / Ciclo " + e.cycle} / Blocco {e.block}
            </p>
            <small>{e.hash}</small>
          </details>
        ))}
      </section>
    );
  }
  function operators() {
    return (
      <section className="ledger">
        <h2>Operatori della rete</h2>
        {s.merchants.map((m) => (
          <div key={m.address} className="row line">
            <div>
              <strong>{actor(m.address)}</strong>{" "}
              {m.enabled ? "Attivo" : "Revocato"}
              <small>{m.address}</small>
            </div>
            {admin && (
              <Button
                disabled={busy}
                variant={m.enabled ? "danger" : "outline"}
                onClick={() =>
                  // eslint-disable-next-line react-hooks/refs -- Invocato solo dal click, non durante il render.
                  void transact(
                    m.enabled ? "revokeMerchant" : "registerMerchant",
                    [m.address],
                  )
                }
              >
                {m.enabled ? "Revoca" : "Riattiva"}
              </Button>
            )}
          </div>
        ))}
        {admin && (
          <form onSubmit={(e) => form(e, "registerMerchant")}>
            <label>
              Indirizzo del nuovo operatore
              <input name="address" placeholder="0x…" required />
            </label>
            <Button disabled={busy}>Autorizza</Button>
          </form>
        )}
      </section>
    );
  }
  function list(items: Item[], title: string) {
    return (
      <section className="ledger">
        <h2>
          {title} ({items.length})
        </h2>
        {items.length === 0 && (
          <p>Quando un locale prepara un prestito per te lo trovi qui.</p>
        )}
        {items.map((x) => (
          <button
            type="button"
            className="row line"
            key={x.id}
            onClick={() => {
              selectCode(x.code);
              document.getElementById("identify")?.scrollIntoView();
            }}
          >
            <strong>{x.code}</strong>
            <span>{status(x)}</span>
            <span>{x.deposit} ETH</span>
            <ArrowUpRight size={17} />
          </button>
        ))}
      </section>
    );
  }
  return (
    <>
      {top}
      <main id="main" className="wrap desk">
        <div className="row toolbar">
          <label>
            {wallet ? "Wallet connesso" : "Account demo"}
            {wallet ? (
              <strong>{short(wallet)}</strong>
            ) : (
              <select
                value={index}
                disabled={busy}
                onChange={(e) => changeUser(+e.target.value)}
              >
                {labels.map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            )}
          </label>
          <Button disabled={busy} variant="outline" onClick={handleWallet}>
            <Wallet />
            {wallet ? "Torna alla demo" : "Connetti MetaMask"}
          </Button>
        </div>
        <div className="row context">
          <small>{user}</small>
          <button onClick={refresh} aria-label="Aggiorna rete">
            <RefreshCw size={16} />
            Hardhat locale / {s.height}
          </button>
        </div>
        <div className="tabs">
          <button
            aria-pressed={tab === "account"}
            onClick={() => setTab("account")}
          >
            {admin
              ? "Amministrazione"
              : merchant
                ? "Banco operatore"
                : "Portafoglio"}
          </button>
          <button
            aria-pressed={tab === "network"}
            onClick={() => setTab("network")}
          >
            Rete
          </button>
        </div>
        <div role="status" className={note ? "notice" : ""}>
          {note}
        </div>
        {tab === "network" ? (
          <>
            <h1>
              Rete <em>di prova</em>
            </h1>
            <div className="stats">
              {[
                [s.items.length, "Contenitori"],
                [s.completed, "Cicli completati"],
                [s.active, "Cauzioni (ETH)"],
                [s.refundable, "Crediti (ETH)"],
                [s.balance, "Saldo (ETH)"],
              ].map(([value, label]) => (
                <div key={label}>
                  {label}
                  <b>{value}</b>
                </div>
              ))}
            </div>
            <p>
              Contratto <small>{s.address}</small>
            </p>
            <div className="columns">
              <div>
                {operators()}
                {list(s.items, "Contenitori")}
              </div>
              {history(s.events)}
            </div>
          </>
        ) : admin ? (
          <>
            <h1>Amministrazione</h1>
            <div className="columns">
              {operators()}
              {history(s.events)}
            </div>
          </>
        ) : (
          <>
            <h1>
              {merchant && actor(user).startsWith("Bar ") ? (
                <>
                  Bar <em>{actor(user).slice(4)}</em>
                </>
              ) : merchant ? (
                actor(user)
              ) : (
                <>
                  I miei <em>contenitori</em>
                </>
              )}
            </h1>
            <div className="summaryBox">
              {merchant ? (
                <>
                  <div>
                    Disponibili<b>{mine.filter((x) => x.state === 0).length}</b>
                  </div>
                  <div>
                    Prenotati<b>{mine.filter((x) => x.state === 1).length}</b>
                  </div>
                  <div>
                    In prestito<b>{held.length}</b>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    Cauzioni attive<b>{active} ETH</b>
                  </div>
                  <div>
                    Credito da ritirare<b>{s.credit} ETH</b>
                  </div>
                </>
              )}
              {parseEther(s.credit) > 0n && (
                <Button
                  variant="light"
                  disabled={busy}
                  onClick={() => void transact("withdrawRefund")}
                >
                  Ritira credito
                </Button>
              )}
            </div>
            <div className="columns">
              <div id="identify">
                <section className="receipt">
                  <h2>
                    <ScanLine size={24} /> Identifica contenitore
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      selectCode(input.trim().toUpperCase());
                    }}
                  >
                    <label>
                      Codice sul contenitore
                      <input
                        required
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="LD-001"
                      />
                    </label>
                    <Button variant="outline">Cerca</Button>
                  </form>
                  {item ? (
                    <>
                      <div className="ticket">
                        <div>
                          <h3>{code}</h3>
                          <b>{status(item)}</b>
                          <p>Custode · {actor(item.custodian)}</p>
                          <p>Cauzione · {item.deposit} ETH</p>
                          {item.state !== 0 && (
                            <p>
                              Ciclo {item.cycle} · {actor(item.consumer)}
                            </p>
                          )}
                        </div>
                        <QR key={code} code={code} />
                      </div>
                      {item.state === 0 &&
                        (merchant && user === item.custodian ? (
                          <form onSubmit={(e) => form(e, "prepareCheckout")}>
                            <label>
                              Wallet del cliente
                              <input
                                name="address"
                                required
                                list="customers"
                                value={customer}
                                placeholder="Scegli o inserisci 0x…"
                                onChange={(e) => setCustomer(e.target.value)}
                              />
                            </label>
                            <datalist id="customers">
                              {s.actors.slice(4).map((a) => (
                                <option key={a} value={a}>
                                  {actor(a)}
                                </option>
                              ))}
                            </datalist>
                            <Button disabled={busy}>Prepara consegna</Button>
                          </form>
                        ) : (
                          <p>
                            <Store size={17} /> Il custode prepara la consegna
                            per il wallet del cliente.
                          </p>
                        ))}
                      {item.state === 0 &&
                        merchant &&
                        user === item.custodian && (
                          <button
                            className="quick"
                            onClick={() => setCustomer(s.actors[4])}
                          >
                            Usa Cliente 1
                          </button>
                        )}
                      {item.state === 1 && (
                        <div className="stack">
                          <p>
                            {item.release
                              ? "Prenotazione scaduta o invalidata. Libera il contenitore."
                              : "Prenotazione fino alle " +
                                new Date(
                                  item.deadline * 1000,
                                ).toLocaleTimeString("it-IT")}
                          </p>
                          {user === item.consumer && !item.release && (
                            <Button
                              disabled={busy}
                              onClick={() =>
                                void transact("checkout", [
                                  item.id,
                                  item.cycle,
                                  { value: parseEther(item.deposit) },
                                ])
                              }
                            >
                              Versa {item.deposit} ETH di prova
                            </Button>
                          )}
                          {(item.release || user === item.custodian) && (
                            <Button
                              disabled={busy}
                              variant="outline"
                              onClick={() =>
                                void transact("cancelCheckout", [item.id])
                              }
                            >
                              {item.release
                                ? "Libera contenitore"
                                : "Annulla prenotazione"}
                            </Button>
                          )}
                        </div>
                      )}
                      {item.state === 2 &&
                        (merchant ? (
                          <div className="stack">
                            <label className="check">
                              <input
                                type="checkbox"
                                checked={checked === token}
                                onChange={(e) =>
                                  setChecked(e.target.checked ? token : "")
                                }
                              />{" "}
                              Ho ricevuto e verificato il contenitore {code}
                            </label>
                            <Button
                              disabled={busy || checked !== token}
                              onClick={() =>
                                void transact("returnContainer", [
                                  item.id,
                                  item.cycle,
                                ])
                              }
                            >
                              <CheckCircle2 />
                              Conferma reso
                            </Button>
                          </div>
                        ) : (
                          <p>
                            Riporta il contenitore in un qualsiasi locale attivo
                            della rete. Il locale confermerà il reso.
                          </p>
                        ))}
                    </>
                  ) : (
                    <p role="alert">
                      Codice non registrato. Controlla l’etichetta e riprova.
                    </p>
                  )}
                </section>
                {merchant && (
                  <details className="receipt">
                    <summary>Registra contenitore</summary>
                    <form onSubmit={(e) => form(e, "registerContainer")}>
                      <label>
                        Nuovo codice
                        <input required name="code" maxLength={31} />
                      </label>
                      <label>
                        Cauzione (ETH)
                        <input
                          required
                          name="value"
                          defaultValue="0.01"
                          inputMode="decimal"
                        />
                      </label>
                      <Button disabled={busy}>Registra</Button>
                    </form>
                  </details>
                )}
                {!merchant && operators()}
              </div>
              <div>
                {list(
                  mine,
                  merchant ? "Inventario" : "Prestiti e prenotazioni",
                )}
                {history(ownEvents)}
              </div>
            </div>
          </>
        )}
        <footer>
          Solo ETH di prova. I conti demo sono condivisi sul nodo locale. Il QR
          identifica il contenitore e non autentica chi lo presenta.
        </footer>
      </main>
    </>
  );
}
