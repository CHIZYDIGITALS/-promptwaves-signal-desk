import { z } from 'zod';

export const CreatePaperTradeSchema = z.object({
  symbol: z.string().trim().min(1).max(25).regex(/^[A-Za-z0-9&.^-]+$/),
  side: z.enum(['buy', 'sell']),
  quantity: z.number().int().positive().max(1_000_000),
});

export const StressTestSchema = z.object({
  scenario: z.string().trim().min(1).max(80),
  shockPercent: z.number().min(-1).max(1),
});
