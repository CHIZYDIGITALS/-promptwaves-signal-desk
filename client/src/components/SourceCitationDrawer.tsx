import React from "react";
import {
  X,
  FileText,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Quote,
  Lock,
} from "lucide-react";
import type { SourceCitation } from "../../../shared/types/research";

export interface DrawerCitationContext extends SourceCitation {
  companyLabel: string;
  statement: string;
  verified: boolean;
  flaggedManipulation?: boolean;
  sourceTitle?: string;
}

interface SourceCitationDrawerProps {
  citation: DrawerCitationContext | null;
  onClose: () => void;
}

export const SourceCitationDrawer: React.FC<SourceCitationDrawerProps> = ({
  citation,
  onClose,
}) => {
  if (!citation) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="citation-drawer-title"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-sky-400">
              <Lock className="h-3.5 w-3.5" />
              <span>ANONYMISED CORPUS EVIDENCE • {citation.companyLabel}</span>
            </div>
            <h2
              id="citation-drawer-title"
              className="mt-1 text-base font-semibold text-white"
            >
              Document &amp; Passage Verification
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close citation drawer"
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-400 transition hover:border-slate-600 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {citation.verified && !citation.flaggedManipulation ? (
            <div className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-950/40 p-3.5 text-xs text-emerald-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold text-emerald-300">
                  Verified Pre-T Dataset Citation
                </p>
                <p className="mt-0.5 text-emerald-200/80">
                  Grounded strictly in the anonymised pre-event document store with zero post-T leakage.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-lg border border-rose-500/40 bg-rose-950/50 p-3.5 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <p className="font-semibold text-rose-300">
                  {citation.flaggedManipulation
                    ? "Manipulation / Rumor Guardrail Triggered"
                    : "Unverified Evidence"}
                </p>
                <p className="mt-0.5 text-rose-200/90">
                  This passage failed multi-source verification and is quarantined from Judge thesis weighting.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-sky-300 ring-1 ring-sky-500/30">
                <FileText className="h-3.5 w-3.5" />
                {citation.docId}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
                Cutoff T Validated:{" "}
                <strong className="text-slate-200">
                  {citation.asOfCutoffT ? "Yes (Pre-T)" : "Out of Window"}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Citation / Source</p>
                <p className="mt-0.5 font-medium text-slate-200">
                  {citation.sourceTitle || citation.citationId}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Passage ID</p>
                <p className="mt-0.5 font-mono font-medium text-amber-300">
                  {citation.passageId}
                </p>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Quote className="h-3.5 w-3.5 text-sky-400" />
              Exact Source Passage
            </p>
            <blockquote
              className={`rounded-xl border p-4 text-sm leading-relaxed ${
                citation.verified && !citation.flaggedManipulation
                  ? "border-sky-500/30 bg-sky-950/20 text-slate-100"
                  : "border-rose-500/30 bg-rose-950/20 text-rose-100"
              }`}
            >
              “{citation.excerpt}”
            </blockquote>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Evaluated Agent Claim
            </p>
            <div className="rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 text-xs leading-relaxed text-slate-300">
              {citation.statement}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 bg-slate-950/60 px-6 py-3 text-xs text-slate-400 flex items-center justify-between">
          <span>Strict Anonymisation Active • No External Tickers</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-700"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};
