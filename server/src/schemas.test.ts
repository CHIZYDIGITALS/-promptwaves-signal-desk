import { describe, it, expect } from 'vitest';
import { AnalysisResultSchema, CreateResearchRunSchema } from '../src/research/research.schemas';
import { MarketQuoteSchema, MarketHistorySchema } from '../src/market/market.schemas';
import { CreateFeedItemSchema } from '../src/feed/feed.schemas';
import { CreatePaperTradeSchema, StressTestSchema } from '../src/portfolio/portfolio.schemas';

describe('Research Schemas', () => {
  describe('CreateResearchRunSchema', () => {
    it('should validate valid input', () => {
      const result = CreateResearchRunSchema.safeParse({
        symbol: 'RELIANCE',
        benchmarkSymbol: '^NSEI',
        horizonDays: 28,
        feedItemIds: [],
      });
      expect(result.success).toBe(true);
    });

    it('should apply defaults', () => {
      const result = CreateResearchRunSchema.safeParse({
        symbol: 'RELIANCE',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.benchmarkSymbol).toBe('^NSEI');
        expect(result.data.horizonDays).toBe(28);
        expect(result.data.feedItemIds).toEqual([]);
      }
    });

    it('should reject invalid symbol', () => {
      const result = CreateResearchRunSchema.safeParse({
        symbol: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid horizonDays', () => {
      const result = CreateResearchRunSchema.safeParse({
        symbol: 'RELIANCE',
        horizonDays: 0,
      });
      expect(result.success).toBe(false);
    });

    it('should reject too many feedItemIds', () => {
      const result = CreateResearchRunSchema.safeParse({
        symbol: 'RELIANCE',
        feedItemIds: Array(51).fill('00000000-0000-0000-0000-000000000000'),
      });
      expect(result.success).toBe(false);
    });
  });

  describe('AnalysisResultSchema', () => {
    const validForecast = {
      ticker: 'RELIANCE',
      event: 'Q3 earnings',
      horizonDays: 28,
      direction: 'outperform' as const,
      probability: 0.65,
      interval: [0.55, 0.75] as [number, number],
      thesis: 'Strong fundamentals',
      drivers: [],
      invalidators: [],
      positionSizeHint: 'medium' as const,
      plainSummary: 'Expected to outperform',
      disclaimer: 'Not investment advice',
    };

    const validView = {
      role: 'bull' as const,
      stance: 'bullish' as const,
      claims: [],
      keyRisks: [],
      confidence: 0.8,
    };

    const validRebuttal = {
      role: 'bear' as const,
      rebuttals: [],
      revisedConfidence: 0.7,
    };

    it('should validate complete analysis result', () => {
      const result = AnalysisResultSchema.safeParse({
        forecast: validForecast,
        views: [
          { ...validView, role: 'bull', stance: 'bullish' },
          { ...validView, role: 'bear', stance: 'bearish' },
          { ...validView, role: 'risk', stance: 'neutral' },
        ],
        rebuttals: [validRebuttal],
        admittedDocIds: ['doc1'],
        quarantined: [],
        droppedClaims: [],
        flags: [],
        usage: { calls: 5, inputTokens: 1000, outputTokens: 500 },
      });
      expect(result.success).toBe(true);
    });

    it('should reject if views do not have all three roles', () => {
      const result = AnalysisResultSchema.safeParse({
        forecast: validForecast,
        views: [
          { ...validView, role: 'bull', stance: 'bullish' },
          { ...validView, role: 'bull', stance: 'bullish' },
        ],
        rebuttals: [],
        admittedDocIds: [],
        quarantined: [],
        droppedClaims: [],
        flags: [],
        usage: { calls: 0, inputTokens: 0, outputTokens: 0 },
      });
      expect(result.success).toBe(false);
    });

    it('should reject if probability out of range', () => {
      const result = AnalysisResultSchema.safeParse({
        forecast: { ...validForecast, probability: 1.5 },
        views: [
          { ...validView, role: 'bull', stance: 'bullish' },
          { ...validView, role: 'bear', stance: 'bearish' },
          { ...validView, role: 'risk', stance: 'neutral' },
        ],
        rebuttals: [],
        admittedDocIds: [],
        quarantined: [],
        droppedClaims: [],
        flags: [],
        usage: { calls: 0, inputTokens: 0, outputTokens: 0 },
      });
      expect(result.success).toBe(false);
    });

    it('should reject if interval low > high', () => {
      const result = AnalysisResultSchema.safeParse({
        forecast: { ...validForecast, interval: [0.8, 0.6] },
        views: [
          { ...validView, role: 'bull', stance: 'bullish' },
          { ...validView, role: 'bear', stance: 'bearish' },
          { ...validView, role: 'risk', stance: 'neutral' },
        ],
        rebuttals: [],
        admittedDocIds: [],
        quarantined: [],
        droppedClaims: [],
        flags: [],
        usage: { calls: 0, inputTokens: 0, outputTokens: 0 },
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('Market Schemas', () => {
  describe('MarketQuoteSchema', () => {
    it('should validate valid quote', () => {
      const result = MarketQuoteSchema.safeParse({
        symbol: 'RELIANCE',
        exchange: 'NSE',
        currency: 'INR',
        price: 2500,
        previousClose: 2450,
        change: 50,
        changePercent: 2.04,
        marketTime: new Date().toISOString(),
        marketState: 'REGULAR',
        source: 'Yahoo Finance chart API',
        sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid exchange', () => {
      const result = MarketQuoteSchema.safeParse({
        symbol: 'RELIANCE',
        exchange: 'NYSE',
        currency: 'INR',
        price: 2500,
        previousClose: 2450,
        change: 50,
        changePercent: 2.04,
        marketTime: new Date().toISOString(),
        marketState: 'REGULAR',
        source: 'Yahoo Finance chart API',
        sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('MarketHistorySchema', () => {
    it('should validate valid history', () => {
      const result = MarketHistorySchema.safeParse({
        symbol: 'RELIANCE',
        exchange: 'NSE',
        currency: 'INR',
        range: '1mo',
        interval: '1d',
        points: [
          { time: new Date().toISOString(), close: 2500 },
        ],
        source: 'Yahoo Finance chart API',
        sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
      });
      expect(result.success).toBe(true);
    });
  });
});

describe('Feed Schemas', () => {
  describe('CreateFeedItemSchema', () => {
    it('should validate valid feed item', () => {
      const result = CreateFeedItemSchema.safeParse({
        symbol: 'RELIANCE',
        source: 'News',
        url: 'https://example.com',
        title: 'Test',
        text: 'Content',
        publishedAt: new Date().toISOString(),
      });
      expect(result.success).toBe(true);
    });

    it('should reject missing required fields', () => {
      const result = CreateFeedItemSchema.safeParse({
        symbol: 'RELIANCE',
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('Portfolio Schemas', () => {
  describe('CreatePaperTradeSchema', () => {
    it('should validate valid trade', () => {
      const result = CreatePaperTradeSchema.safeParse({
        symbol: 'RELIANCE',
        side: 'buy',
        quantity: 10,
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid side', () => {
      const result = CreatePaperTradeSchema.safeParse({
        symbol: 'RELIANCE',
        side: 'hold',
        quantity: 10,
      });
      expect(result.success).toBe(false);
    });

    it('should reject zero quantity', () => {
      const result = CreatePaperTradeSchema.safeParse({
        symbol: 'RELIANCE',
        side: 'buy',
        quantity: 0,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('StressTestSchema', () => {
    it('should validate valid stress test', () => {
      const result = StressTestSchema.safeParse({
        scenario: 'market_crash',
        shockPercent: -0.2,
      });
      expect(result.success).toBe(true);
    });

    it('should reject shockPercent > 1', () => {
      const result = StressTestSchema.safeParse({
        scenario: 'market_crash',
        shockPercent: 1.5,
      });
      expect(result.success).toBe(false);
    });
  });
});