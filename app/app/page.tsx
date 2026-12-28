import { Suspense } from "react";
import Workspace from "./workspace";
export default function App() {
  return (
    <Suspense fallback={<p>Caricamento…</p>}>
      <Workspace />
    </Suspense>
  );
}
