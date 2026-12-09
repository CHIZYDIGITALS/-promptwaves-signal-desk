import { z } from 'zod';
import type { MarketHistory, MarketQuote } from '../../../shared/types/research';

export const MarketQuoteSchema: z.ZodType<MarketQuote> = z.object({
  symbol: z.string(),
  exchange: z.literal('NSE'),
  currency: z.string(),
  price: z.number(),
  previousClose: z.number(),
  change: z.number(),
  changePercent: z.number(),
  marketTime: z.string().datetime(),
  marketState: z.string(),
  source: z.string(),
  sourceUrl: z.string().url(),
});

export const MarketHistorySchema: z.ZodType<MarketHistory> = z.object({
  symbol: z.string(),
  exchange: z.literal('NSE'),
  currency: z.string(),
  range: z.string(),
  interval: z.string(),
  points: z.array(z.object({ time: z.string().datetime(), close: z.number() })),
  source: z.string(),
  sourceUrl: z.string().url(),
});

export const YahooResponseSchema = z.object({
  chart: z.object({
    result: z.array(z.object({
      meta: z.object({
        currency: z.string().optional(),
        regularMarketPrice: z.number().optional(),
        regularMarketTime: z.number().optional(),
        chartPreviousClose: z.number().optional(),
        previousClose: z.number().optional(),
        marketState: z.string().optional(),
      }),
      timestamp: z.array(z.number()).optional(),
      indicators: z.object({
        quote: z.array(z.object({ close: z.array(z.number().nullable()).optional() })).optional(),
      }).optional(),
    })).nullable().optional(),
    error: z.unknown().nullable().optional(),
  }),
});

export type YahooResponse = z.infer<typeof YahooResponseSchema>;
