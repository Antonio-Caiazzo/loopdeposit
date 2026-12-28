import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Header, Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

const scenes = [
  ["lunch", "Pranzo in una ciotola riutilizzabile"],
  ["counter", "Un barista consegna la ciotola"],
  ["coffee", "Un espresso in un bicchiere giallo"],
  ["cup", "Un bicchiere da asporto"],
  ["tote", "Il bicchiere viaggia in borsa"],
  ["stack", "Contenitori pronti per un nuovo prestito"],
  ["loop", "Un cliente ritira un bicchiere verde"],
];
const steps = [
  [
    "Prendi in prestito",
    "Al banco, controlla il codice e versa la cauzione dal tuo wallet. Ritira il contenitore quando vedi la conferma.",
  ],
  [
    "Restituisci in un altro locale",
    "Scegli un bar della rete e consegna il contenitore. Il barista verifica il codice e conferma il reso.",
  ],
  [
    "Recupera la cauzione",
    "Il credito è nel tuo portafoglio. Puoi ritirarlo subito o aspettare e recuperare più cauzioni insieme.",
  ],
];
export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <section className="hero">
          <h1 lang="en">
            <em>Borrow</em> anywhere.
            <br />
            <em>Return</em> anywhere.
          </h1>
          <div className="gallery" aria-label="Il percorso dei contenitori">
            {scenes.map(([name, alt]) => (
              <div key={name}>
                <Image
                  src={"/" + name + ".webp"}
                  alt={alt}
                  fill
                  unoptimized
                  priority
                />
              </div>
            ))}
          </div>
          <p>
            Prendi un bicchiere in un bar, riportalo in un altro e recupera la
            tua cauzione.
          </p>
          <a href="#ciclo" className="link">
            Come funziona <ArrowDown size={18} />
          </a>
        </section>
        <section className="flow wrap" id="ciclo">
          <h2>
            Una cauzione,
            <br />
            <em>tre passaggi.</em>
          </h2>
          <ol>
            {steps.map(([title, text], i) => (
              <li key={title}>
                <span aria-hidden>0{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="split wrap" id="rete">
          <Image
            src="/loop.webp"
            alt="Un bicchiere e una ciotola riutilizzabili con coperchio."
            width={720}
            height={720}
            unoptimized
          />
          <div>
            <h2>
              Un solo reso.
              <br />
              <em>Qualsiasi bar.</em>
            </h2>
            <p>
              Quando accetti il reso, il contenitore entra nel tuo inventario.
              Puoi prestarlo di nuovo anche se il cliente non ha ancora ritirato
              la cauzione.
            </p>
            <Button asChild>
              <Link href="/app?role=merchant">
                Entra come operatore <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </section>
        <section className="research wrap">
          <h2>
            Dietro <em>la demo.</em>
          </h2>
          <p>
            Chi può confermare un reso? Cosa succede se un rimborso fallisce?
            Esplora i risultati dei test condotti sulla rete locale con ETH di
            prova.
          </p>
          <Button asChild variant="outline">
            <Link href="/lab">
              Research Lab <ArrowUpRight />
            </Link>
          </Button>
        </section>
      </main>
      <footer>
        <div className="wrap mast">
          <Brand />
          <nav>
            <Link href="/app">Portafoglio</Link>
            <Link href="/#rete">Per i locali</Link>
            <Link href="/lab">Research Lab</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
