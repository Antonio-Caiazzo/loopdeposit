import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  CupSoda,
  ScanLine,
  Store,
  Wallet,
  FlaskConical,
} from "lucide-react";
import { Header, Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="hero wrap">
          <div>
            <h1 lang="en">
              Borrow <br />
              anywhere.
              <br />
              Return <br />
              anywhere.
            </h1>
            <p>
              Prendi un contenitore riutilizzabile, restituiscilo in un altro
              locale della rete e recupera la tua cauzione.
            </p>
            <div className="actions">
              <Button asChild className="large">
                <Link href="/app">
                  <ScanLine />
                  Prova la demo
                </Link>
              </Button>
              <a className="link" href="#ciclo">
                Come funziona <ArrowDown size={17} />
              </a>
            </div>
          </div>
          <div className="photo">
            <Image
              src="/loop.webp"
              alt="Una mano prende un bicchiere riutilizzabile verde accanto a una ciotola con coperchio."
              fill
              priority
              sizes="(max-width:760px) 100vw, 52vw"
            />
          </div>
        </section>
        <section className="flow" id="ciclo">
          <div className="wrap">
            <h2>Una cauzione, tre passaggi.</h2>
            <ol>
              {[
                [
                  CupSoda,
                  "Prendi in prestito",
                  "Il locale prepara il contenitore per il tuo wallet. Controlla il codice e versa la cauzione indicata.",
                ],
                [
                  Store,
                  "Riporta dove vuoi",
                  "Consegna il contenitore a un locale della rete. L’operatore controlla l’oggetto e conferma il reso.",
                ],
                [
                  Wallet,
                  "Recupera il credito",
                  "Il credito torna al wallet che ha pagato. Puoi ritirare insieme le cauzioni di più resi.",
                ],
              ].map(([Icon, title, body]) => {
                const Symbol = Icon as typeof CupSoda;
                return (
                  <li key={String(title)}>
                    <Symbol size={34} strokeWidth={1.6} />
                    <h3>{String(title)}</h3>
                    <p>{String(body)}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
        <section className="wrap split" id="rete">
          <h2>Il bicchiere cambia banco. La cauzione resta tua.</h2>
          <div>
            <p>
              Ogni locale vede quali contenitori custodisce. Dopo il reso può
              rimetterli in circolo. Il contratto assegna il credito a chi ha
              pagato, anche quando il bar di arrivo è diverso.
            </p>
            <p>
              In questa demo usi solo ETH di prova su Hardhat locale. Il QR
              identifica il contenitore. Per confermare il reso serve un
              operatore autorizzato.
            </p>
            <Button asChild variant="outline">
              <Link href="/app?role=merchant">
                Entra come operatore <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap mast">
          <Brand />
          <Link className="link" href="/lab">
            <FlaskConical size={18} />
            Research Lab
          </Link>
        </div>
      </footer>
    </>
  );
}
