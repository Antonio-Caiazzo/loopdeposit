import { Header } from "@/components/brand";
import { Button } from "@/components/ui/button";
import research from "@/experiments/results/results.json";
import { formatEther } from "ethers";
import "./lab.css";
const { meta, rq1, rq2, rq3 } = research;
const f = (n: number, d = 3) =>
  n.toLocaleString("it-IT", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const n = rq1.events.length;
const names = ["Preparazione", "Versamento", "Reso", "Prelievo"];
export default function Lab() {
  const sample = rq3.find((x) => x.n === 50)!;
  const duplicates = rq1.events.filter((r) => r.duplicateBlocked).length,
    unauthorized = rq1.events.filter((r) => !r.unauthorizedBlocked).length,
    accepted = rq1.events.filter((r) => r.legitimate).length;
  const bad = rq1.checks.filter((r) => !r.ok).length;
  return (
    <>
      <Header />
      <main id="main" className="lab wrap">
        <h1>
          Research <em>Lab</em>
        </h1>
        <p className="intro">
          Misure archiviate del{" "}
          {new Date(meta.at).toLocaleDateString("it-IT", { timeZone: "UTC" })}.
          Tre operatori, cinque clienti e cauzioni sintetiche di{" "}
          {formatEther(meta.depositWei)} ETH. Le operazioni della demo non
          cambiano questi risultati.
        </p>
        <div className="actions">
          <Button asChild>
            <a href="/api/results?type=csv" download>
              Scarica dati CSV
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="/api/results" download>
              Report JSON
            </a>
          </Button>
        </div>
        <section>
          <h2>Chi può chiudere un prestito?</h2>
          <div className="summaryBox">
            <div>
              Resi validi
              <b>
                {accepted} su {n}
              </b>
            </div>
            <div>
              Duplicati bloccati
              <b>
                {duplicates} su {n}
              </b>
            </div>
            <div>
              Resi abusivi accettati<b>{unauthorized}</b>
            </div>
          </div>
          <p>
            Nei {rq1.checks.length} controlli di stato e copertura delle
            passività abbiamo rilevato {bad} violazioni. Le richieste non
            autorizzate e duplicate sono chiamate di verifica simulate sullo
            stato del contratto. La verifica fisica resta a carico del locale.
          </p>
          <details>
            <summary>Esamina le prove sui dieci contenitori</summary>
            <table>
              <thead>
                <tr>
                  <th>Ciclo</th>
                  <th>Legittimo</th>
                  <th>Esterno</th>
                  <th>Duplicato</th>
                </tr>
              </thead>
              <tbody>
                {rq1.events.map((x) => (
                  <tr key={x.cycle}>
                    <td>{x.cycle}</td>
                    <td>{x.legitimate ? "Chiuso" : "Fallito"}</td>
                    <td>{x.unauthorizedBlocked ? "Bloccato" : "Accettato"}</td>
                    <td>{x.duplicateBlocked ? "Bloccato" : "Accettato"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section>
          <h2>Se il destinatario rifiuta il rimborso</h2>
          <p>
            Nel modello pull il locale chiude il reso e il cliente ritira il
            credito in seguito. Con il pagamento immediato push, il rifiuto
            annulla anche la restituzione.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Variante</th>
                  <th>Reso</th>
                  <th>Credito (ETH)</th>
                  <th>Altro cliente</th>
                  <th>Riprova (ETH)</th>
                </tr>
              </thead>
              <tbody>
                {rq2.map((x) => (
                  <tr key={x.mode}>
                    <th>{x.mode}</th>
                    <td>{x.closed ? "Chiuso" : "Annullato"}</td>
                    <td>{formatEther(x.creditWei)}</td>
                    <td>{x.independent ? "Riuscito" : "Bloccato"}</td>
                    <td>{formatEther(x.paidOnRetryWei)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2>Il costo di quattro transazioni</h2>
          <p>
            Gas medio per operazione con {sample.n} contenitori. Il ciclo
            comprende preparazione, pagamento, reso e prelievo.
          </p>
          <figure>
            {sample.ops.map((x, i) => (
              <div className="gas" key={x.op}>
                <span>{names[i]}</span>
                <div>
                  <i
                    style={{
                      width:
                        (100 * x.gas.mean) /
                          Math.max(...sample.ops.map((o) => o.gas.mean)) +
                        "%",
                    }}
                  />
                </div>
                <b>{f(x.gas.mean, 0)}</b>
              </div>
            ))}
          </figure>
          <h3>Tempi per ciclo in millisecondi</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Contenitori</th>
                  <th>Gas medio</th>
                  <th>Hardhat</th>
                  <th>p50</th>
                  <th>p95</th>
                  <th>In memoria</th>
                </tr>
              </thead>
              <tbody>
                {rq3.map((x) => (
                  <tr key={x.n}>
                    <th>{x.n}</th>
                    <td>{f(x.total.gas.mean, 0)}</td>
                    <td>{f(x.total.evm.mean)}</td>
                    <td>{f(x.total.evm.p50)}</td>
                    <td>{f(x.total.evm.p95)}</td>
                    <td>{f(x.total.central.mean)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Medie su dieci cicli per gruppo. I percentili si riferiscono a
            Hardhat. Il registro centralizzato esegue le stesse quattro
            operazioni in memoria senza persistenza. Nel gruppo piccolo l’ultimo
            prestito riutilizza un contenitore del riscaldamento. La differenza
            di gas compare nella preparazione.
          </p>
          <p>
            {meta.cpu}, {meta.ramGiB} GiB, Node {meta.node}, Hardhat{" "}
            {meta.hardhat}, solc {meta.solc.split("+")[0]}. Revisione{" "}
            {meta.revision.slice(0, 7)}. I valori locali non stimano le tariffe
            della rete pubblica.
          </p>
        </section>
      </main>
    </>
  );
}
