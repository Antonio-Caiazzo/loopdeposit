import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = {
  title: "LoopDeposit",
  description: "Borrow anywhere. Return anywhere.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
