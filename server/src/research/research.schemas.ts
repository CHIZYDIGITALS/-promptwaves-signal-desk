import { z } from 'zod';

export const CitationSchema = z.object({ docId: z.string().min(1), quote: z.string().min(1) });
export const ClaimSchema = z.object({ text: z.string().min(1), citation: CitationSchema });
export const RoleSchema = z.enum(['bull', 'bear', 'risk']);
export const AgentViewSchema = z.object({
  role: RoleSchema,
  stance: z.enum(['bullish', 'bearish', 'neutral']),
  claims: z.array(ClaimSchema),
  keyRisks: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});
export const RebuttalSchema = z.object({
  role: RoleSchema,
  rebuttals: z.array(z.object({ target: RoleSchema, point: z.string(), citation: CitationSchema.optional() })),
  revisedConfidence: z.number().min(0).max(1),
});
export const ForecastSchema = z.object({
  ticker: z.string().min(1),
  event: z.string().min(1),
  horizonDays: z.number().int().positive(),
  direction: z.enum(['outperform', 'underperform', 'neutral']),
  probability: z.number().min(0).max(1),
  interval: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).refine(([low, high]) => low <= high),
  thesis: z.string(),
  drivers: z.array(ClaimSchema),
  invalidators: z.array(z.string()),
  positionSizeHint: z.enum(['none', 'small', 'medium']),
  plainSummary: z.string(),
  disclaimer: z.string(),
});
export const GuardFlagSchema = z.object({
  docId: z.string(),
  kind: z.enum(['prompt_injection', 'hidden_text', 'hype_language', 'low_trust_unverified', 'duplicate_blast']),
  detail: z.string(),
});
export const AnalysisResultSchema = z.object({
  forecast: ForecastSchema,
  views: z.array(AgentViewSchema).length(3),
  rebuttals: z.array(RebuttalSchema),
  admittedDocIds: z.array(z.string()),
  quarantined: z.array(z.object({ docId: z.string(), reasons: z.array(z.string()) })),
  droppedClaims: z.array(z.object({ text: z.string(), reason: z.string() })),
  flags: z.array(GuardFlagSchema),
  usage: z.object({ calls: z.number().nonnegative(), inputTokens: z.number().nonnegative(), outputTokens: z.number().nonnegative() }),
}).superRefine((result, ctx) => {
  const roles = new Set(result.views.map((view) => view.role));
  if (roles.size !== 3) ctx.addIssue({ code: 'custom', message: 'Analysis must include one Bull, one Bear and one Risk view.' });
  const ids = new Set([...result.admittedDocIds, ...result.quarantined.map((item) => item.docId)]);
  for (const view of result.views) {
    for (const claim of view.claims) {
      if (!ids.has(claim.citation.docId)) ctx.addIssue({ code: 'custom', message: `Claim cites unknown evidence ${claim.citation.docId}` });
    }
  }
});

export const CreateResearchRunSchema = z.object({
  symbol: z.string().trim().min(1).max(25).regex(/^[A-Za-z0-9&.^-]+$/),
  benchmarkSymbol: z.string().trim().min(1).max(25).default('^NSEI'),
  horizonDays: z.number().int().min(1).max(365).default(28),
  feedItemIds: z.array(z.string().uuid()).max(50).default([]),
});
