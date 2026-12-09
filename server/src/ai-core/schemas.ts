import { z } from 'zod';

/** Trust tier of a source. Lower tiers never reach the agents uncorroborated. */
export const Tier = z.enum(['filing', 'news', 'social', 'unknown']);
export type Tier = z.infer<typeof Tier>;

/** One item in the research feed. This is the shared contract with the backend. */
export const EvidenceDoc = z.object({
  id: z.string(),
  source: z.string(), // e.g. "BSE filing", "Economic Times", "X/@user"
  url: z.string().optional(),
  title: z.string().optional(),
  text: z.string(),
  tier: Tier.default('unknown'),
  publishedAt: z.string().optional(),
});
export type EvidenceDoc = z.infer<typeof EvidenceDoc>;

export const Citation = z.object({
  docId: z.string(),
  quote: z.string().describe('Exact verbatim span copied from the document'),
});
export type Citation = z.infer<typeof Citation>;

export const Claim = z.object({ text: z.string(), citation: Citation });
export type Claim = z.infer<typeof Claim>;

export const Role = z.enum(['bull', 'bear', 'risk']);
export type Role = z.infer<typeof Role>;

export const AgentView = z.object({
  role: Role,
  stance: z.enum(['bullish', 'bearish', 'neutral']),
  claims: z.array(Claim),
  keyRisks: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});
export type AgentView = z.infer<typeof AgentView>;

export const Rebuttal = z.object({
  role: Role,
  rebuttals: z.array(z.object({ target: Role, point: z.string(), citation: Citation.optional() })),
  revisedConfidence: z.number().min(0).max(1),
});
export type Rebuttal = z.infer<typeof Rebuttal>;

export const JudgeOutput = z.object({
  thesis: z.string(),
  direction: z.enum(['outperform', 'underperform', 'neutral']),
  probability: z.number().min(0).max(1).describe('P(event) for the stated event'),
  intervalLow: z.number().min(0).max(1),
  intervalHigh: z.number().min(0).max(1),
  drivers: z.array(Claim),
  invalidators: z.array(z.string()),
  positionSizeHint: z.enum(['none', 'small', 'medium']),
  plainSummary: z.string().describe('2-4 sentences for a first-time investor, no jargon'),
});
export type JudgeOutput = z.infer<typeof JudgeOutput>;

export interface Forecast {
  ticker: string;
  event: string;
  horizonDays: number;
  direction: JudgeOutput['direction'];
  probability: number;
  interval: [number, number];
  thesis: string;
  drivers: Claim[];
  invalidators: string[];
  positionSizeHint: JudgeOutput['positionSizeHint'];
  plainSummary: string;
  disclaimer: string;
}

export interface GuardFlag {
  docId: string;
  kind: 'prompt_injection' | 'hidden_text' | 'hype_language' | 'low_trust_unverified' | 'duplicate_blast';
  detail: string;
}

export interface AnalysisResult {
  forecast: Forecast;
  views: AgentView[];
  rebuttals: Rebuttal[];
  admittedDocIds: string[];
  quarantined: { docId: string; reasons: string[] }[];
  droppedClaims: { text: string; reason: string }[];
  flags: GuardFlag[];
  usage: { calls: number; inputTokens: number; outputTokens: number };
}

export const DISCLAIMER =
  'Educational research only, not investment advice. Markets involve risk, including loss of capital. ' +
  'Probabilities are estimates, not guarantees. Paper trading only.';
