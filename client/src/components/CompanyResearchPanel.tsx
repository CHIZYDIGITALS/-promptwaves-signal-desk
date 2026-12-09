import React from "react";
import {
  Building2,
  FileSearch,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShieldOff,
  FileText,
} from "lucide-react";
import type { FeedItemView as FeedItem, GroundedClaimView as GroundedClaim } from "../types/research-view";
import type { DrawerCitationContext } from "../types/research-view";
import type { MarketQuote } from "../../../shared/types/research";
import type { AnalysisResult, Forecast } from "../../../shared/types/ai";

interface CompanyResearchPanelProps {
  companies: readonly { ticker: string; companyLabel: string; sector: string }[];
  selectedTicker: string;
  onSelectTicker: (ticker: string) => void;
  claims: GroundedClaim[];
  feedItems: FeedItem[];
  quote: MarketQuote | null;
  quoteLoading: boolean;
  forecast?: Forecast;
  analysis?: AnalysisResult;
  researchStatus: string;
  researchError?: string;
  onRunAnalysis: () => void;
  onOpenCitation: (citation: DrawerCitationContext) => void;
}

export const CompanyResearchPanel: React.FC<CompanyResearchPanelProps> = ({
  companies,
  selectedTicker,
  onSelectTicker,
  claims,
  feedItems,
  quote,
  quoteLoading,
  forecast,
  analysis,
  researchStatus,
  researchError,
  onRunAnalysis,
  onOpenCitation,
}) => {
  const activeCompany =
    companies.find((c) => c.ticker === selectedTicker) || companies[0];

  const verifiedCount = claims.filter(
    (c) => c.verified && !c.flaggedManipulation
  ).length;
  const flaggedCount = claims.filter(
    (c) => !c.verified || c.flaggedManipulation
  ).length;

  return (
    <section
      aria-label="Company research and source citations"
      className="space-y-5"
    >
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                Company Research
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                Live NSE data
              </span>
            </div>
            <h2 className="text-lg font-bold text-white">
              {activeCompany.companyLabel}{" "}
              <span className="text-sm font-normal text-slate-400">
                — {activeCompany.sector}
              </span>
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {companies.map((comp) => {
            const isSelected = comp.ticker === selectedTicker;
            return (
              <button
                key={comp.ticker}
                type="button"
                onClick={() => onSelectTicker(comp.ticker)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? "bg-sky-500 text-slate-950 shadow-sm shadow-sky-500/30"
                    : "border border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-600 hover:text-white"
                }`}
              >
                {comp.companyLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          {quoteLoading ? (
            <p className="text-sm text-slate-400">Loading live quote…</p>
          ) : quote ? (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-2xl font-bold text-white">₹{quote.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              <span className={quote.change >= 0 ? "text-sm text-emerald-300" : "text-sm text-rose-300"}>
                {quote.change >= 0 ? "+" : ""}{quote.change.toFixed(2)} ({quote.changePercent.toFixed(2)}%)
              </span>
              <span className="text-xs text-slate-500">{quote.exchange} · {new Date(quote.marketTime).toLocaleString()}</span>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Live quote unavailable.</p>
          )}
          {forecast && (
            <p className="mt-2 text-sm text-slate-300">
              Forecast: <strong>{forecast.direction.replace("_", " ")}</strong> · {(forecast.probability * 100).toFixed(0)}% · {forecast.horizonDays} days
            </p>
          )}
          {researchError && <p role="alert" className="mt-2 text-sm text-rose-300">{researchError}</p>}
          {researchStatus && <p role="status" className="mt-1 text-xs text-slate-400">Research status: {researchStatus}</p>}
        </div>
        <button type="button" onClick={onRunAnalysis} disabled={researchStatus === "queued" || researchStatus === "running"} className="rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50">
          {researchStatus === "queued" || researchStatus === "running" ? "Researching…" : "Run research"}
        </button>
      </div>

      {analysis && (
        <section aria-label="Agent debate and manipulation checks" className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Agent debate</h3>
            <p className="mt-1 text-xs text-slate-400">Bull, Bear and Risk positions returned for this research run.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {analysis.views.map((view) => (
              <article key={view.role} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold capitalize text-white">{view.role}</h4>
                  <span className="text-xs text-slate-400">{(view.confidence * 100).toFixed(0)}% confidence</span>
                </div>
                <p className="mt-1 text-xs capitalize text-sky-300">{view.stance}</p>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-300">
                  {view.keyRisks.map((risk, index) => <li key={`${view.role}-risk-${index}`}>{risk}</li>)}
                </ul>
              </article>
            ))}
          </div>
          {analysis.rebuttals.some((round) => round.rebuttals.length > 0) && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Rebuttals</h4>
              {analysis.rebuttals.flatMap((round) => round.rebuttals.map((item, index) => (
                <p key={`${round.role}-${index}`} className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-300">
                  <span className="font-semibold capitalize text-white">{round.role}</span> → <span className="capitalize">{item.target}</span>: {item.point}
                </p>
              )))}
            </div>
          )}
          {(analysis.flags.length > 0 || analysis.quarantined.length > 0) && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3">
              <h4 className="text-xs font-semibold text-amber-200">Evidence guardrail results</h4>
              {analysis.flags.map((flag, index) => <p key={`${flag.docId}-${index}`} className="mt-1 text-xs text-amber-100">{flag.kind.replaceAll("_", " ")} · {flag.detail}</p>)}
              {analysis.quarantined.map((item) => <p key={item.docId} className="mt-1 text-xs text-slate-300">{item.docId} quarantined: {item.reasons.join(", ")}</p>)}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileSearch className="h-4 w-4 text-sky-400" />
              Extracted Research Claims &amp; Passage Citations
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-950/50 px-2.5 py-0.5 text-emerald-300">
                {verifiedCount} Sourced
              </span>
              {flaggedCount > 0 && (
                <span className="rounded-full border border-rose-500/40 bg-rose-950/60 px-2.5 py-0.5 font-medium text-rose-300">
                  {flaggedCount} Flagged / Unsourced
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {claims.map((claim) => {
              const isFlagged = !claim.verified || Boolean(claim.flaggedManipulation);
              return (
                <article
                  key={claim.claimId}
                  className={`rounded-xl border p-4 transition ${
                    isFlagged
                      ? "border-rose-500/50 bg-rose-950/20"
                      : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isFlagged ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-rose-300">
                          <AlertTriangle className="h-3 w-3" />
                          {claim.flaggedManipulation
                            ? "Manipulation Flagged"
                            : "Unsourced Claim"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified Grounding
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-slate-500">
                        {claim.claimId}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-100">
                    {claim.statement}
                  </p>

                  {isFlagged && (
                    <div className="mt-2.5 rounded-lg border border-rose-500/30 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
                      <strong>Guardrail Notice:</strong>{" "}
                      {claim.flaggedManipulation
                        ? "Flagged as uncorroborated / potential manipulation. Excluded from Judge synthesis."
                        : "The analysis did not verify a supporting source passage. This claim is excluded from the forecast."}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
                    {claim.citations.length > 0 ? (
                      claim.citations.map((cit) => (
                        <button
                          key={cit.citationId}
                          type="button"
                          onClick={() =>
                            onOpenCitation({
                              ...cit,
                              companyLabel: activeCompany.companyLabel,
                              statement: claim.statement,
                              verified: claim.verified,
                              flaggedManipulation: claim.flaggedManipulation,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                            isFlagged
                              ? "border-rose-500/40 bg-rose-950/60 text-rose-200 hover:bg-rose-900/70"
                              : "border-sky-500/30 bg-sky-950/40 text-sky-300 hover:border-sky-400 hover:bg-sky-900/50"
                          }`}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span className="font-mono">{cit.docId}</span>
                          <span className="text-slate-400">•</span>
                          <span>{cit.passageId}</span>
                          <ExternalLink className="h-3 w-3 opacity-80" />
                        </button>
                      ))
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/50 px-2.5 py-1 text-xs font-medium text-amber-300">
                        <ShieldOff className="h-3.5 w-3.5" />
                        No Supporting Passage Found in Corpus
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <FileText className="h-4 w-4 text-emerald-400" />
            Live Evidence Feed ({feedItems.length})
          </h3>
          <div className="space-y-2.5">
            {feedItems.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() =>
                  onOpenCitation({
                    citationId: doc.id,
                    docId: doc.docId,
                    passageId: doc.passageId,
                    excerpt: doc.content,
                    companyLabel: activeCompany.companyLabel,
                    statement: "Direct corpus document inspection",
                    verified: doc.verification === "verified",
                    flaggedManipulation: doc.verification === "rejected",
                    sourceTitle: doc.title,
                    sourceUrl: doc.sourceUrl,
                    sourceDate: doc.publishedAt,
                  })
                }
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  doc.verification === "rejected"
                    ? "border-rose-500/40 bg-rose-950/20 hover:border-rose-400"
                    : doc.verification === "unverified"
                      ? "border-amber-500/30 bg-amber-950/10 hover:border-amber-400"
                      : "border-slate-800 bg-slate-900/70 hover:border-sky-500/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-sky-400">
                    {doc.docId}
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-slate-300">
                    {doc.passageId}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-semibold text-slate-100">
                  {doc.title}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                  {doc.content}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="uppercase text-slate-500">
                    {doc.sourceType.replaceAll("_", " ")} · {doc.verification ?? "unverified"}
                  </span>
                  <span className="font-medium text-sky-400">
                    Inspect passage →
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
