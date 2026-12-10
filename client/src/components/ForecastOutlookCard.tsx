import React from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  ShieldAlert,
  Sparkles,
  FileText,
  ExternalLink,
  Info,
} from "lucide-react";
import type { Forecast, ForecastDirection } from "../../../shared/types/ai";
import type { DrawerCitationContext } from "../types/research-view";

interface ForecastOutlookCardProps {
  companyLabel: string;
  forecast?: Forecast;
  onOpenCitation: (citation: DrawerCitationContext) => void;
}

const DIRECTION_CONFIG: Record<
  ForecastDirection,
  {
    label: string;
    badgeClass: string;
    barClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  outperform: {
    label: "OUTPERFORM",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    barClass: "bg-emerald-400",
    Icon: TrendingUp,
  },
  underperform: {
    label: "UNDERPERFORM",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    barClass: "bg-rose-400",
    Icon: TrendingDown,
  },
  neutral: {
    label: "NEUTRAL / INLINE",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    barClass: "bg-amber-400",
    Icon: Minus,
  },
};

export const ForecastOutlookCard: React.FC<ForecastOutlookCardProps> = ({
  companyLabel,
  forecast,
  onOpenCitation,
}) => {
  if (!forecast) {
    return (
      <section
        aria-label="Forecast and return outlook"
        className="rounded-xl border border-slate-800 bg-slate-900/70 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Forecast &amp; Return Outlook
              </h3>
              <p className="text-xs text-slate-400">
                Estimated probability, interval range, thesis, and invalidators for{" "}
                <strong className="text-slate-200">{companyLabel}</strong>
              </p>
            </div>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-400">
            Awaiting Research Run
          </span>
        </div>

        <p className="mt-3 rounded-lg border border-dashed border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
          Run research above to generate a grounded probability forecast, interval
          bounds, key drivers, and thesis invalidators for {companyLabel}.
        </p>
      </section>
    );
  }

  const dir = DIRECTION_CONFIG[forecast.direction] ?? DIRECTION_CONFIG.neutral;
  const DirectionIcon = dir.Icon;
  const probabilityPct = Math.max(
    0,
    Math.min(100, Math.round(forecast.probability * 100))
  );

  const [lowBound, highBound] = forecast.interval;
  const minVal = Math.min(lowBound, highBound);
  const maxVal = Math.max(lowBound, highBound);
  const span = Math.max(Math.abs(maxVal - minVal), 0.0001);
  const leftOffsetPct = Math.max(
    5,
    Math.min(85, ((forecast.probability - minVal) / span) * 100)
  );

  return (
    <section
      aria-label="Forecast and return outlook"
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg space-y-5"
    >
      {/* Top Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-sky-400">
                Forecast &amp; Return Outlook
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-300">
                {forecast.horizonDays}-Day Horizon
              </span>
              {forecast.event && (
                <span className="rounded bg-slate-800/80 px-2 py-0.5 text-slate-300">
                  Event: {forecast.event}
                </span>
              )}
            </div>
            <h3 className="mt-1 text-lg font-bold text-white">
              {companyLabel}{" "}
              <span className="font-mono text-sm font-normal text-slate-400">
                ({forecast.ticker})
              </span>
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${dir.badgeClass}`}
          >
            <DirectionIcon className="h-3.5 w-3.5" />
            {dir.label}
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200">
            Paper Size Hint:{" "}
            <strong className="uppercase text-sky-300">
              {forecast.positionSizeHint}
            </strong>
          </span>
        </div>
      </div>

      {/* Key Metrics + Interval Bar */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs text-slate-400">Estimated Probability</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {probabilityPct}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Over {forecast.horizonDays} days (estimate, not a guarantee)
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 md:col-span-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">Forecast Interval Band</span>
            <span className="font-mono text-slate-200">
              [{lowBound.toFixed(2)}, {highBound.toFixed(2)}]
            </span>
          </div>
          <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full ${dir.barClass} opacity-80`}
              style={{ width: `${Math.max(15, Math.min(100, probabilityPct))}%` }}
            />
            <span
              title={`Point estimate: ${forecast.probability.toFixed(2)}`}
              className="absolute top-1/2 h-3.5 w-1 -translate-y-1/2 rounded bg-white shadow"
              style={{ left: `${leftOffsetPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-500">
            <span>Lower: {lowBound.toFixed(2)}</span>
            <span>Point: {forecast.probability.toFixed(2)}</span>
            <span>Upper: {highBound.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Thesis & Plain-Language Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Sparkles className="h-3.5 w-3.5" />
            Core Analytical Thesis
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-slate-100">
            {forecast.thesis}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Info className="h-3.5 w-3.5" />
            Plain-Language Summary
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {forecast.plainSummary}
          </p>
        </div>
      </div>

      {/* Drivers & Thesis Invalidators */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Key Forecast Drivers ({forecast.drivers.length})
          </h4>
          {forecast.drivers.length > 0 ? (
            <ul className="space-y-2">
              {forecast.drivers.map((driver, idx) => (
                <li
                  key={`driver-${driver.citation.docId}-${idx}`}
                  className="rounded-lg border border-slate-800/90 bg-slate-900/70 p-3 text-xs text-slate-200"
                >
                  <p className="leading-relaxed">{driver.text}</p>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCitation({
                        citationId: `drv-${driver.citation.docId}-${idx}`,
                        docId: driver.citation.docId,
                        passageId: `${driver.citation.docId}:driver`,
                        excerpt: driver.citation.quote,
                        companyLabel,
                        statement: driver.text,
                        verified: Boolean(driver.citation.quote),
                      })
                    }
                    className="mt-2 inline-flex items-center gap-1.5 rounded border border-sky-500/30 bg-sky-950/40 px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:border-sky-400 hover:bg-sky-900/50"
                  >
                    <FileText className="h-3 w-3" />
                    <span className="font-mono">{driver.citation.docId}</span>
                    <span>Inspect citation</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              No explicit driver claims attached to this forecast.
            </p>
          )}
        </div>

        <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            Thesis Invalidators ({forecast.invalidators.length})
          </h4>
          {forecast.invalidators.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300">
              {forecast.invalidators.map((inv, idx) => (
                <li
                  key={`inv-${idx}`}
                  className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-950/15 p-3"
                >
                  <span className="mt-0.5 font-mono text-[11px] font-semibold text-amber-400">
                    #{idx + 1}
                  </span>
                  <span className="leading-relaxed">{inv}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              No thesis invalidators listed for this horizon.
            </p>
          )}
        </div>
      </div>

      {/* Forecast Disclaimer */}
      {forecast.disclaimer && (
        <p className="rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-[11px] text-slate-400">
          {forecast.disclaimer}
        </p>
      )}
    </section>
  );
};
