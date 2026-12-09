import { z } from 'zod';

export const CreateFeedItemSchema = z.object({
  symbol: z.string().trim().min(1).max(25).regex(/^[A-Za-z0-9&.^-]+$/),
  source: z.string().trim().min(1).max(120),
  url: z.string().url().refine((value) => /^https?:\/\//i.test(value), 'URL must use HTTP or HTTPS.').optional(),
  title: z.string().trim().max(300).optional(),
  text: z.string().trim().min(1).max(20_000),
  publishedAt: z.string().datetime().optional(),
});

export type CreateFeedItemInput = z.infer<typeof CreateFeedItemSchema>;
