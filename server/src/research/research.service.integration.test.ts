import { describe, it, expect, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { ResearchService, RESEARCH_ANALYZER, ResearchAnalyzer } from './research.service';
import { FeedService } from '../feed/feed.service';
import { MarketService } from '../market/market.service';
import type { AnalysisResult, EvidenceDoc } from '../../../shared/types/ai';
import type { CreateResearchRunRequest } from '../../../shared/types/research';

const mockAnalysisResult: AnalysisResult = {
  forecast: {
    ticker: 'RELIANCE',
    event: 'Q3 earnings',
    horizonDays: 28,
    direction: 'outperform',
    probability: 0.65,
    interval: [0.55, 0.75],
    thesis: 'Strong fundamentals',
    drivers: [],
    invalidators: [],
    positionSizeHint: 'medium',
    plainSummary: 'Expected to outperform',
    disclaimer: 'Not investment advice',
  },
  views: [
    { role: 'bull', stance: 'bullish', claims: [], keyRisks: [], confidence: 0.8 },
    { role: 'bear', stance: 'bearish', claims: [], keyRisks: [], confidence: 0.6 },
    { role: 'risk', stance: 'neutral', claims: [], keyRisks: [], confidence: 0.7 },
  ],
  rebuttals: [],
  admittedDocIds: [],
  quarantined: [],
  droppedClaims: [],
  flags: [],
  usage: { calls: 5, inputTokens: 1000, outputTokens: 500 },
};

const fakeAnalyzer: ResearchAnalyzer = {
  analyze: async () => mockAnalysisResult,
};

describe('ResearchService Integration Tests', () => {
  let module: TestingModule;
  let researchService: ResearchService;
  let feedService: FeedService;
  let marketService: MarketService;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [
        ResearchService,
        FeedService,
        {
          provide: MarketService,
          useValue: {
            getQuote: async () => ({
              symbol: 'RELIANCE',
              exchange: 'NSE' as const,
              currency: 'INR',
              price: 2500,
              previousClose: 2450,
              change: 50,
              changePercent: 2.04,
              marketTime: new Date().toISOString(),
              marketState: 'REGULAR',
              source: 'Yahoo Finance chart API',
              sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
            }),
            getHistory: async () => ({ points: [] }),
          },
        },
        { provide: RESEARCH_ANALYZER, useValue: fakeAnalyzer },
      ],
    }).compile();

    researchService = module.get(ResearchService);
    feedService = module.get(FeedService);
    marketService = module.get(MarketService);
  });

  afterEach(async () => {
    await module.close();
  });

  describe('start', () => {
    it('should create a research run and return runId', async () => {
      const result = await researchService.start({
        symbol: 'RELIANCE',
        benchmarkSymbol: '^NSEI',
        horizonDays: 28,
        feedItemIds: [],
      });

      expect(result).toHaveProperty('runId');
      expect(result.status).toBe('queued');
      expect(result.statusUrl).toContain('/api/research/runs/');
    });

    it('should reject invalid input', () => {
      expect(() => researchService.start({ symbol: '' })).toThrow('Bad Request Exception');
    });
  });

  describe('get', () => {
    it('should return the run by ID', async () => {
      const { runId } = await researchService.start({ symbol: 'RELIANCE' });
      const run = researchService.get(runId);
      expect(run.runId).toBe(runId);
      expect(run.ticker).toBe('RELIANCE');
    });

    it('should throw NotFoundException for unknown runId', () => {
      expect(() => researchService.get('unknown-id')).toThrow('Research run not found');
    });
  });

  describe('list', () => {
    it('should list runs for a symbol', async () => {
      await researchService.start({ symbol: 'RELIANCE' });
      await researchService.start({ symbol: 'TCS' });

      const { items } = researchService.list('RELIANCE');
      expect(items.length).toBe(1);
      expect(items[0].ticker).toBe('RELIANCE');
    });

    it('should respect limit', async () => {
      await researchService.start({ symbol: 'RELIANCE' });
      await researchService.start({ symbol: 'RELIANCE' });
      await researchService.start({ symbol: 'RELIANCE' });

      const { items } = researchService.list('RELIANCE', 2);
      expect(items.length).toBe(2);
    });
  });

  describe('process with analyzer', () => {
    it('should complete run with analysis when analyzer succeeds', async () => {
      // Add a feed item first
      const feedItem = feedService.create({
        symbol: 'RELIANCE',
        source: 'Test',
        text: 'Test evidence content about RELIANCE.',
      });

      const { runId } = await researchService.start({
        symbol: 'RELIANCE',
        feedItemIds: [feedItem.id],
      });

      // Wait for background processing
      await new Promise((resolve) => setTimeout(resolve, 100));

      const run = researchService.get(runId);
      expect(run.status).toBe('completed');
      expect(run.analysis).toBeDefined();
      expect(run.analysis?.forecast.ticker).toBe('RELIANCE');
    });

    it('should fail run when analyzer throws', async () => {
      const failingAnalyzer: ResearchAnalyzer = {
        analyze: async () => { throw new Error('Analyzer failed'); },
      };

      const failingModule = await Test.createTestingModule({
        providers: [
          ResearchService,
          FeedService,
          {
            provide: MarketService,
            useValue: {
              getQuote: async () => ({
                symbol: 'RELIANCE',
                exchange: 'NSE' as const,
                currency: 'INR',
                price: 2500,
                previousClose: 2450,
                change: 50,
                changePercent: 2.04,
                marketTime: new Date().toISOString(),
                marketState: 'REGULAR',
                source: 'Yahoo Finance chart API',
                sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
              }),
            },
          },
          { provide: RESEARCH_ANALYZER, useValue: failingAnalyzer },
        ],
      }).compile();

      const failingService = failingModule.get(ResearchService);

      const { runId } = await failingService.start({ symbol: 'RELIANCE' });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const run = failingService.get(runId);
      expect(run.status).toBe('failed');
      expect(run.error).toContain('Analyzer failed');

      await failingModule.close();
    });

    it('should fail run when analyzer returns invalid result', async () => {
      const invalidAnalyzer: ResearchAnalyzer = {
        analyze: async () => ({
          ...mockAnalysisResult,
          forecast: { ...mockAnalysisResult.forecast, probability: 1.5 }, // Invalid probability
        }),
      };

      const invalidModule = await Test.createTestingModule({
        providers: [
          ResearchService,
          FeedService,
          {
            provide: MarketService,
            useValue: {
              getQuote: async () => ({
                symbol: 'RELIANCE',
                exchange: 'NSE' as const,
                currency: 'INR',
                price: 2500,
                previousClose: 2450,
                change: 50,
                changePercent: 2.04,
                marketTime: new Date().toISOString(),
                marketState: 'REGULAR',
                source: 'Yahoo Finance chart API',
                sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
              }),
            },
          },
          { provide: RESEARCH_ANALYZER, useValue: invalidAnalyzer },
        ],
      }).compile();

      const invalidService = invalidModule.get(ResearchService);

      const { runId } = await invalidService.start({ symbol: 'RELIANCE' });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const run = invalidService.get(runId);
      expect(run.status).toBe('failed');
      expect(run.error).toContain('AI result failed validation');

      await invalidModule.close();
    });

    it('should fail run when citation verification fails', async () => {
      const badCitationAnalyzer: ResearchAnalyzer = {
        analyze: async () => ({
          ...mockAnalysisResult,
          admittedDocIds: ['doc1'],
          views: [
            { role: 'bull', stance: 'bullish', claims: [{ text: 'Test', citation: { docId: 'doc1', quote: 'nonexistent' } }], keyRisks: [], confidence: 0.8 },
            { role: 'bear', stance: 'bearish', claims: [], keyRisks: [], confidence: 0.6 },
            { role: 'risk', stance: 'neutral', claims: [], keyRisks: [], confidence: 0.7 },
          ],
        }),
      };

      const badCitationModule = await Test.createTestingModule({
        providers: [
          ResearchService,
          FeedService,
          {
            provide: MarketService,
            useValue: {
              getQuote: async () => ({
                symbol: 'RELIANCE',
                exchange: 'NSE' as const,
                currency: 'INR',
                price: 2500,
                previousClose: 2450,
                change: 50,
                changePercent: 2.04,
                marketTime: new Date().toISOString(),
                marketState: 'REGULAR',
                source: 'Yahoo Finance chart API',
                sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
              }),
            },
          },
          { provide: RESEARCH_ANALYZER, useValue: badCitationAnalyzer },
        ],
      }).compile();

      const badCitationService = badCitationModule.get(ResearchService);
      const badCitationFeedService = badCitationModule.get(FeedService);

      const feedItem = badCitationFeedService.create({
        symbol: 'RELIANCE',
        source: 'Test',
        text: 'Test evidence content about RELIANCE.',
      });

      const { runId } = await badCitationService.start({
        symbol: 'RELIANCE',
        feedItemIds: [feedItem.id],
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const run = badCitationService.get(runId);
      expect(run.status).toBe('failed');
      expect(run.error).toContain('Analysis refers to unknown evidence');

      await badCitationModule.close();
    });
  });

  describe('without analyzer', () => {
    it('should fail run when no analyzer is registered', async () => {
      const noAnalyzerModule = await Test.createTestingModule({
        providers: [
          ResearchService,
          FeedService,
          {
            provide: MarketService,
            useValue: {
              getQuote: async () => ({
                symbol: 'RELIANCE',
                exchange: 'NSE' as const,
                currency: 'INR',
                price: 2500,
                previousClose: 2450,
                change: 50,
                changePercent: 2.04,
                marketTime: new Date().toISOString(),
                marketState: 'REGULAR',
                source: 'Yahoo Finance chart API',
                sourceUrl: 'https://query1.finance.yahoo.com/v8/finance/chart/RELIANCE.NS',
              }),
            },
          },
          { provide: RESEARCH_ANALYZER, useValue: null },
        ],
      }).compile();

      const noAnalyzerService = noAnalyzerModule.get(ResearchService);

      const { runId } = await noAnalyzerService.start({ symbol: 'RELIANCE' });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const run = noAnalyzerService.get(runId);
      expect(run.status).toBe('failed');
      expect(run.error).toContain('not connected');

      await noAnalyzerModule.close();
    });
  });
});