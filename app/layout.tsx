import type { Metadata } from "next";
import "@fontsource-variable/manrope/index.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
export const metadata: Metadata = {
  title: "LoopDeposit",
  description:
    "Borrow anywhere. Return anywhere. Cauzioni per contenitori riutilizzabili sulla rete di prova locale.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>
        <a href="#main" className="skip">
          Vai al contenuto
        </a>
        {children}
      </body>
    </html>
  );
}
import "./desk.css";
