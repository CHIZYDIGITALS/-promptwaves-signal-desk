import { z } from 'zod';

/** Trust tier of a source. Lower tiers never reach the agents uncorroborated. */
export const TierSchema = z.enum(['filing', 'news', 'social', 'unknown']);
export type Tier = z.infer<typeof TierSchema>;

/** One item in the research feed. This is the shared contract with the backend. */
export const EvidenceDocSchema = z.object({
  id: z.string(),
  source: z.string(), // e.g. "BSE filing", "Economic Times", "X/@user"
  url: z.string().optional(),
  title: z.string().optional(),
  text: z.string(),
  tier: TierSchema.default('unknown'),
  publishedAt: z.string().optional(),
});
export type EvidenceDoc = z.infer<typeof EvidenceDocSchema>;

export const CitationSchema = z.object({
  docId: z.string(),
  quote: z.string().describe('Exact verbatim span copied from the document'),
});
export type Citation = z.infer<typeof CitationSchema>;

export const ClaimSchema = z.object({ text: z.string(), citation: CitationSchema });
export type Claim = z.infer<typeof ClaimSchema>;

export const RoleSchema = z.enum(['bull', 'bear', 'risk']);
export type Role = z.infer<typeof RoleSchema>;

export const AgentViewSchema = z.object({
  role: RoleSchema,
  stance: z.enum(['bullish', 'bearish', 'neutral']),
  claims: z.array(ClaimSchema),
  keyRisks: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});
export type AgentView = z.infer<typeof AgentViewSchema>;

export const RebuttalSchema = z.object({
  role: RoleSchema,
  rebuttals: z.array(z.object({ target: RoleSchema, point: z.string(), citation: CitationSchema.optional() })),
  revisedConfidence: z.number().min(0).max(1),
});
export type Rebuttal = z.infer<typeof RebuttalSchema>;

export const JudgeOutputSchema = z.object({
  thesis: z.string(),
  direction: z.enum(['outperform', 'underperform', 'neutral']),
  probability: z.number().min(0).max(1).describe('P(event) for the stated event'),
  intervalLow: z.number().min(0).max(1),
  intervalHigh: z.number().min(0).max(1),
  drivers: z.array(ClaimSchema),
  invalidators: z.array(z.string()),
  positionSizeHint: z.enum(['none', 'small', 'medium']),
  plainSummary: z.string().describe('2-4 sentences for a first-time investor, no jargon'),
});
export type JudgeOutput = z.infer<typeof JudgeOutputSchema>;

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
