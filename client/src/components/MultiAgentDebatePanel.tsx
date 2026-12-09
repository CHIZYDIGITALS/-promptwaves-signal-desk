import React from "react";
import {
  Bot,
  Gavel,
  TrendingUp,
  TrendingDown,
  MinusCircle,
  CheckCircle2,
  FileText,
  ExternalLink,
  Scale,
} from "lucide-react";
import type {
  AgentArgument,
  JudgeDecision,
  Stance,
} from "../../../shared/types/research";
import type { DrawerCitationContext } from "./SourceCitationDrawer";

interface MultiAgentDebatePanelProps {
  companyLabel: string;
  debateArguments: AgentArgument[];
  judgeDecision: JudgeDecision;
  onOpenCitation: (citation: DrawerCitationContext) => void;
}

const STANCE_STYLES: Record<
  Stance,
  { badge: string; label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  bullish: {
    badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    label: "BULLISH",
    Icon: TrendingUp,
  },
  bearish: {
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    label: "BEARISH",
    Icon: TrendingDown,
  },
  neutral: {
    badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    label: "NEUTRAL / CAUTIOUS",
    Icon: MinusCircle,
  },
};

export const MultiAgentDebatePanel: React.FC<MultiAgentDebatePanelProps> = ({
  companyLabel,
  debateArguments,
  judgeDecision,
  onOpenCitation,
}) => {
  const judgeStyle = STANCE_STYLES[judgeDecision.finalStance];
  const JudgeIcon = judgeStyle.Icon;

  return (
    <section
      aria-label="Multi-agent debate and judge consensus"
      className="space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/30">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">
              Multi-Agent Adversarial Debate &amp; Judge Consensus
            </h3>
            <p className="text-xs text-slate-400">
              {debateArguments.length} specialist agents debating pre-T evidence for{" "}
              <strong className="text-slate-200">{companyLabel}</strong>
            </p>
          </div>
        </div>
        <span className="rounded-full border border-violet-500/30 bg-violet-950/50 px-3 py-1 text-xs font-medium text-violet-300">
          {debateArguments.length} Specialist Agents + Judge
        </span>
      </div>

      {/* Judge Final Synthesized Decision Highlight Card */}
      <div className="rounded-2xl border-2 border-violet-500/40 bg-gradient-to-br from-violet-950/40 via-slate-900 to-slate-900 p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-500/20 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300">
              <Gavel className="h-4 w-4" />
            </span>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                Final Judge Synthesis • {judgeDecision.judgeAgentId}
              </span>
              <h4 className="text-sm font-bold text-white">
                Adjudicated Research Verdict ({companyLabel})
              </h4>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${judgeStyle.badge}`}
          >
            <JudgeIcon className="h-3.5 w-3.5" />
            {judgeStyle.label}
          </span>
        </div>

        <p className="mt-3.5 text-sm leading-relaxed text-slate-100">
          {judgeDecision.summary}
        </p>

        {/* Resolved Disagreements */}
        {judgeDecision.resolvedDisagreements.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              How Disagreements Were Resolved
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
              {judgeDecision.resolvedDisagreements.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Judge Grounding Citations */}
        {judgeDecision.citations.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Judge Citations:</span>
            {judgeDecision.citations.map((cit) => (
              <button
                key={`judge-${cit.citationId}`}
                type="button"
                onClick={() =>
                  onOpenCitation({
                    ...cit,
                    companyLabel,
                    statement: judgeDecision.summary,
                    verified: true,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-950/50 px-2.5 py-1 text-xs font-medium text-violet-200 transition hover:border-violet-400 hover:bg-violet-900/60"
              >
                <FileText className="h-3 w-3" />
                <span className="font-mono">{cit.docId}</span>
                <span>• {cit.passageId}</span>
                <ExternalLink className="h-3 w-3 opacity-80" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Specialist Agent Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {debateArguments.map((agent) => {
          const style = STANCE_STYLES[agent.stance];
          const StanceIcon = style.Icon;

          return (
            <article
              key={agent.agentId}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-4 transition hover:border-slate-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-sky-400">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        {agent.agentName}
                      </h4>
                      <span className="font-mono text-[11px] uppercase text-slate-500">
                        {agent.role.replace("_", " ")} • {agent.agentId}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                  >
                    <StanceIcon className="h-3 w-3" />
                    {style.label}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-200">
                  {agent.thesis}
                </p>
              </div>

              {agent.keyPoints.length > 0 && (
                <div className="mt-3.5 border-t border-slate-800/80 pt-3 space-y-2">
                  {agent.keyPoints.map((kp) => (
                    <div
                      key={kp.claimId}
                      className="rounded-lg bg-slate-950/60 p-2.5 text-xs text-slate-300"
                    >
                      <p>{kp.statement}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {kp.citations.map((cit) => (
                          <button
                            key={`${kp.claimId}-${cit.citationId}`}
                            type="button"
                            onClick={() =>
                              onOpenCitation({
                                ...cit,
                                companyLabel,
                                statement: kp.statement,
                                verified: kp.verified,
                                flaggedManipulation: kp.flaggedManipulation,
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition ${
                              kp.flaggedManipulation
                                ? "border-rose-500/40 bg-rose-950/50 text-rose-300 hover:bg-rose-900/60"
                                : "border-sky-500/30 bg-sky-950/40 text-sky-300 hover:border-sky-400"
                            }`}
                          >
                            <FileText className="h-3 w-3" />
                            <span className="font-mono">{cit.docId}</span>
                            <span>• {cit.passageId}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
