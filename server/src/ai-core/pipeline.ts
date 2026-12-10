import { generateJson, usage } from './llm';
import { guardDocs, renderEvidence, UNTRUSTED_NOTICE } from './guard';
import { verifyClaims } from './citations';
import type {
  AgentView, AnalysisResult, EvidenceDoc, Forecast, Rebuttal, Role,
} from './schemas';
import { DISCLAIMER, AgentViewSchema, RebuttalSchema, JudgeOutputSchema } from './schemas';

export interface AnalyzeInput {
  ticker: string;
  docs: EvidenceDoc[]; // filings, news, social, injected feed items
  market?: { price?: number; changePct?: number; volatility?: number; indexChangePct?: number };
  horizonDays?: number;
  benchmark?: string; // default NIFTY 50
}

const MANDATES: Record<Role, string> = {
  bull: 'You are the BULL analyst. Build the strongest evidence-based case that the stock will outperform the benchmark over the horizon. Do not invent facts.',
  bear: 'You are the BEAR analyst. Build the strongest evidence-based case that the stock will underperform the benchmark over the horizon. Do not invent facts.',
  risk: 'You are the RISK analyst. Ignore upside narratives. Identify volatility, concentration, liquidity, event, regulatory and data-quality risks, and what would invalidate any thesis. Stance is usually neutral.',
};

const RULES = `
RULES
- Every claim MUST cite {docId, quote}. "quote" must be copied VERBATIM (12+ chars) from that document. Claims without a verbatim quote will be deleted.
- Use only the provided documents and market snapshot. If evidence is thin, say so and lower confidence.
- Output JSON only. No advice to buy or sell; this is education and research.
${UNTRUSTED_NOTICE}`;

const ViewSchema = AgentViewSchema.omit({ role: true });

async function round1(role: Role, ctx: string): Promise<AgentView> {
  const v = await generateJson({
    schema: ViewSchema,
    system: MANDATES[role] + RULES,
    user: `${ctx}\n\nReturn JSON: {"stance":"bullish|bearish|neutral","claims":[{"text":"","citation":{"docId":"","quote":""}}],"keyRisks":[""],"confidence":0.0-1.0}`,
    tier: 'fast',
  });
  return { ...v, role };
}

const RebSchema = RebuttalSchema.omit({ role: true });
async function round2(role: Role, ctx: string, views: AgentView[]): Promise<Rebuttal> {
  const others = views.filter((v) => v.role !== role);
  const r = await generateJson({
    schema: RebSchema,
    system: MANDATES[role] + RULES,
    user: `${ctx}\n\nOTHER ANALYSTS' ROUND-1 VIEWS (agent output, not evidence):\n${JSON.stringify(others)}\n\nRebut their strongest points using evidence, and revise your confidence honestly if they are right.\nReturn JSON: {"rebuttals":[{"target":"bull|bear|risk","point":"","citation":{"docId":"","quote":""}}],"revisedConfidence":0.0-1.0}`,
    tier: 'fast',
  });
  return { ...r, role };
}

export async function analyze(input: AnalyzeInput): Promise<AnalysisResult> {
  const startCalls = { ...usage };
  const horizon = input.horizonDays ?? 28;
  const bench = input.benchmark ?? 'NIFTY 50';
  const event = `${input.ticker} outperforms ${bench} over ${horizon} days`;

  // 1. Manipulation defense BEFORE any model sees the text.
  const guard = guardDocs(input.docs);
  const docs = guard.admitted;

  const ctx = `TICKER: ${input.ticker}\nEVENT TO FORECAST: ${event}\nMARKET SNAPSHOT: ${JSON.stringify(input.market ?? {})}\n\nEVIDENCE:\n${renderEvidence(docs) || '(no admitted documents)'}`;

  // 2. Debate: round 1 in parallel, then rebuttals in parallel.
  const roles: Role[] = ['bull', 'bear', 'risk'];
  const views = await Promise.all(roles.map((r) => round1(r, ctx)));
  const rebuttals = await Promise.all(roles.map((r) => round2(r, ctx, views)));

  // 3. Verify citations in code; unsupported claims never reach the judge.
  const dropped: AnalysisResult['droppedClaims'] = [];
  const cleanViews = views.map((v) => {
    const { kept, dropped: d } = verifyClaims(v.claims, docs);
    dropped.push(...d);
    return { ...v, claims: kept };
  });

  // 4. Judge.
  const j = await generateJson({
    schema: JudgeOutputSchema,
    system:
      `You are the JUDGE. Weigh the bull, bear and risk cases and commit to a calibrated probability.
CALIBRATION: avoid extremes. Stay within 0.10-0.90 unless evidence is overwhelming. With thin or conflicting evidence stay near 0.50. intervalLow<=probability<=intervalHigh and reflect real uncertainty.
Only cite claims already verified in the analyst views, with their exact docId and quote.
plainSummary: plain English for a first-time investor, no jargon, mention one key risk.
positionSizeHint: 'none' if the risk analyst flags serious unresolved risk or evidence is weak.` + RULES,
    user: `${ctx}\n\nVERIFIED ANALYST VIEWS:\n${JSON.stringify(cleanViews)}\n\nREBUTTALS:\n${JSON.stringify(rebuttals)}\n\nProbability must be P("${event}").\nReturn JSON: {"thesis":"","direction":"outperform|underperform|neutral","probability":0-1,"intervalLow":0-1,"intervalHigh":0-1,"drivers":[{"text":"","citation":{"docId":"","quote":""}}],"invalidators":[""],"positionSizeHint":"none|small|medium","plainSummary":""}`,
    tier: 'judge',
    temperature: 0,
  });

  const { kept: drivers, dropped: dd } = verifyClaims(j.drivers, docs);
  dropped.push(...dd);

  // Clamp and enforce ordering regardless of what the model returned.
  const p = Math.min(0.95, Math.max(0.05, j.probability));
  const lo = Math.min(p, Math.max(0.01, j.intervalLow));
  const hi = Math.max(p, Math.min(0.99, j.intervalHigh));
  const thin = drivers.length === 0;

  const forecast: Forecast = {
    ticker: input.ticker,
    event,
    horizonDays: horizon,
    direction: thin ? 'neutral' : j.direction,
    probability: thin ? Math.min(0.55, Math.max(0.45, p)) : p,
    interval: [lo, hi],
    thesis: j.thesis,
    drivers,
    invalidators: j.invalidators,
    positionSizeHint: thin ? 'none' : j.positionSizeHint,
    plainSummary: j.plainSummary,
    disclaimer: DISCLAIMER,
  };

  return {
    forecast,
    views: cleanViews,
    rebuttals,
    admittedDocIds: docs.map((d) => d.id),
    quarantined: guard.quarantined.map((q) => ({ docId: q.doc.id, reasons: q.reasons })),
    droppedClaims: dropped,
    flags: guard.flags,
    usage: {
      calls: usage.calls - startCalls.calls,
      inputTokens: usage.inputTokens - startCalls.inputTokens,
      outputTokens: usage.outputTokens - startCalls.outputTokens,
    },
  };
}
