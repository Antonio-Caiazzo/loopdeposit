import { RefreshCw, FlaskConical, MoveUpRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
export function Brand() {
  return (
    <Link className="brand" href="/">
      <RefreshCw strokeWidth={2.8} aria-hidden />
      LoopDeposit
    </Link>
  );
}
export function Header() {
  return (
    <header className="mast wrap">
      <Brand />
      <nav>
        <Link href="/#ciclo">Come funziona</Link>
        <Link href="/#rete">Per i locali</Link>
        <Link href="/lab">
          <FlaskConical size={17} />
          Research Lab
        </Link>
      </nav>
      <Button asChild>
        <Link href="/app">
          Apri app <MoveUpRight />
        </Link>
      </Button>
    </header>
  );
}
