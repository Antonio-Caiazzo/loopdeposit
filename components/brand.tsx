import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="LoopDeposit">
      <span aria-hidden>L</span>
      <svg viewBox="0 0 46 26" fill="none" aria-hidden>
        <path
          d="M25 7.7C27.5 4.8 30 3 33.6 3a10 10 0 1 1 0 20c-5.3 0-8.6-5.2-12.4-10.3C17.9 8.3 15.4 3 10.9 3A10 10 0 0 0 11 23c3.4 0 6.4-1.6 9.5-6"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
      <span aria-hidden>pDeposit</span>
    </Link>
  );
}
export function Header() {
  return (
    <header className="mast wrap">
      <Brand />
      <Button asChild>
        <Link href="/app?role=merchant&id=LD-001">Prova la demo</Link>
      </Button>
    </header>
  );
}
