import React from "react";
import { ShieldAlert, BookOpen, FlaskConical } from "lucide-react";

interface GlobalGuardrailsBannerProps {
  apiStatus: "checking" | "online" | "offline";
}

export const GlobalGuardrailsBanner: React.FC<GlobalGuardrailsBannerProps> = ({ apiStatus }) => {
  return (
    <header
      role="region"
      aria-label="Research and paper trading guardrails"
      className="sticky top-0 z-40 border-b border-amber-500/30 bg-slate-900/95 backdrop-blur"
    >
      <div className="bg-amber-500/15 border-b border-amber-500/20 px-4 py-2 text-amber-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong>Research &amp; Education Only — Not Investment Advice:</strong>{" "}
              Simulated paper trading only. No real money, live trades, or promised returns.
            </span>
          </div>
          <span className="rounded-full border border-amber-400/30 bg-amber-950/60 px-2.5 py-0.5 text-xs font-medium text-amber-300">
            PAPER PORTFOLIO ONLY
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
              PromptWaves Signal Desk
            </h1>
            <p className="text-xs text-slate-400">
              Live market research, cited evidence and paper portfolio
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${apiStatus === "online" ? "border-emerald-500/30 bg-emerald-950/50 text-emerald-300" : apiStatus === "offline" ? "border-rose-500/30 bg-rose-950/50 text-rose-300" : "border-slate-700 bg-slate-800/80 text-slate-300"}`}>
            <FlaskConical className="h-3.5 w-3.5" />
            API: {apiStatus}
          </span>
        </div>
      </div>
    </header>
  );
};
