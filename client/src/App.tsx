import { useEffect, useState } from "react";
import { GlobalGuardrailsBanner } from "./components/GlobalGuardrailsBanner";
import { deskApi } from "./api/deskApi";

export function App() {
  const [activeProviders, setActiveProviders] = useState<string[]>([]);

  useEffect(() => {
    deskApi
      .getAiHealth()
      .then((res) => {
        if (Array.isArray(res.activeProviders)) {
          setActiveProviders(res.activeProviders);
        }
      })
      .catch(() => {
        // Backend may not be running yet during initial UI setup
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <GlobalGuardrailsBanner activeProviders={activeProviders} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            FE-01 Ready
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">
            Scaffold &amp; Global Guardrails Initialized
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            React, Vite, TypeScript, Tailwind CSS, and Recharts are configured
            alongside shared domain types and the persistent risk/paper-trading
            guardrails banner.
          </p>
        </div>
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-950 px-4 py-4 text-center text-xs text-slate-400">
        Educational &amp; research simulation only. Paper trading only — no
        financial advice, real capital, or guaranteed outcomes.
      </footer>
    </div>
  );
}

export default App;
