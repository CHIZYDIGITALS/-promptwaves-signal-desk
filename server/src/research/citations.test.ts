import { describe, it, expect } from 'vitest';
import { verifyCitations } from './citations';
import type { AnalysisResult, EvidenceDoc, AgentView, Rebuttal, Forecast, Claim, Citation, GuardFlag } from '../../../shared/types/ai';

const createMockEvidence = (overrides: Partial<EvidenceDoc> = {}): EvidenceDoc => ({
  id: 'doc1',
  source: 'Test Source',
  text: 'This is test evidence content about RELIANCE earnings.',
  tier: 'filing',
  ...overrides,
});

const createMockClaim = (overrides: Partial<Claim> = {}): Claim => ({
  text: 'Test claim',
  citation: { docId: 'doc1', quote: 'test evidence content' },
  ...overrides,
});

const createMockView = (overrides: Partial<AgentView> = {}): AgentView => ({
  role: 'bull',
  stance: 'bullish',
  claims: [],
  keyRisks: [],
  confidence: 0.8,
  ...overrides,
});

const createMockRebuttal = (overrides: Partial<Rebuttal> = {}): Rebuttal => ({
  role: 'bear',
  rebuttals: [],
  revisedConfidence: 0.7,
  ...overrides,
});

const createMockForecast = (overrides: Partial<Forecast> = {}): Forecast => ({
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
  ...overrides,
});

const createMockResult = (overrides: Partial<AnalysisResult> = {}): AnalysisResult => ({
  forecast: createMockForecast(),
  views: [
    createMockView({ role: 'bull', stance: 'bullish' }),
    createMockView({ role: 'bear', stance: 'bearish' }),
    createMockView({ role: 'risk', stance: 'neutral' }),
  ],
  rebuttals: [],
  admittedDocIds: ['doc1'],
  quarantined: [],
  droppedClaims: [],
  flags: [],
  usage: { calls: 5, inputTokens: 1000, outputTokens: 500 },
  ...overrides,
});

describe('verifyCitations', () => {
  const evidence = [createMockEvidence()];

  it('should pass for valid citations', () => {
    const result = createMockResult({
      views: [
        createMockView({ role: 'bull', stance: 'bullish', claims: [createMockClaim()] }),
        createMockView({ role: 'bear', stance: 'bearish' }),
        createMockView({ role: 'risk', stance: 'neutral' }),
      ],
      forecast: createMockForecast({ drivers: [createMockClaim()] }),
    });

    expect(() => verifyCitations(result, evidence)).not.toThrow();
  });

  it('should throw for unknown evidence in admittedDocIds', () => {
    const result = createMockResult({ admittedDocIds: ['doc1', 'doc2'] });
    expect(() => verifyCitations(result, evidence)).toThrow('Analysis refers to unknown evidence doc2');
  });

  it('should throw for unknown evidence in quarantined', () => {
    const result = createMockResult({ quarantined: [{ docId: 'doc2', reasons: ['test'] }] });
    expect(() => verifyCitations(result, evidence)).toThrow('Analysis refers to unknown evidence doc2');
  });

  it('should throw for unknown evidence in flags', () => {
    const result = createMockResult({ flags: [{ docId: 'doc2', kind: 'hype_language', detail: 'test' }] });
    expect(() => verifyCitations(result, evidence)).toThrow('Analysis refers to unknown evidence doc2');
  });

  it('should throw if evidence is both admitted and quarantined', () => {
    const result = createMockResult({
      admittedDocIds: ['doc1'],
      quarantined: [{ docId: 'doc1', reasons: ['test'] }],
    });
    expect(() => verifyCitations(result, evidence)).toThrow('Evidence cannot be both admitted and quarantined');
  });

  it('should throw if claim cites unknown evidence', () => {
    const result = createMockResult({
      views: [
        createMockView({ role: 'bull', stance: 'bullish', claims: [createMockClaim({ citation: { docId: 'doc2', quote: 'test' } })] }),
        createMockView({ role: 'bear', stance: 'bearish' }),
        createMockView({ role: 'risk', stance: 'neutral' }),
      ],
    });
    expect(() => verifyCitations(result, evidence)).toThrow('Citation verification failed for evidence doc2');
  });

  it('should throw if claim cites non-admitted evidence', () => {
    const result = createMockResult({
      admittedDocIds: [],
      views: [
        createMockView({ role: 'bull', stance: 'bullish', claims: [createMockClaim()] }),
        createMockView({ role: 'bear', stance: 'bearish' }),
        createMockView({ role: 'risk', stance: 'neutral' }),
      ],
    });
    expect(() => verifyCitations(result, evidence)).toThrow('Citation verification failed for evidence doc1');
  });

  it('should throw if quote not found in evidence text', () => {
    const result = createMockResult({
      views: [
        createMockView({ role: 'bull', stance: 'bullish', claims: [createMockClaim({ citation: { docId: 'doc1', quote: 'nonexistent quote' } })] }),
        createMockView({ role: 'bear', stance: 'bearish' }),
        createMockView({ role: 'risk', stance: 'neutral' }),
      ],
    });
    expect(() => verifyCitations(result, evidence)).toThrow('Citation verification failed for evidence doc1');
  });

  it('should verify rebuttal citations', () => {
    const rebuttalCitation: Citation = { docId: 'doc1', quote: 'test evidence content' };
    const result = createMockResult({
      rebuttals: [
        createMockRebuttal({
          rebuttals: [{ target: 'bull', point: 'Counter argument', citation: rebuttalCitation }],
        }),
      ],
    });

    expect(() => verifyCitations(result, evidence)).not.toThrow();
  });

  it('should throw for invalid rebuttal citation', () => {
    const result = createMockResult({
      rebuttals: [
        createMockRebuttal({
          rebuttals: [{ target: 'bull', point: 'Counter argument', citation: { docId: 'doc2', quote: 'test' } }],
        }),
      ],
    });
    expect(() => verifyCitations(result, evidence)).toThrow('Citation verification failed for evidence doc2');
  });

  it('should handle optional rebuttal citation', () => {
    const result = createMockResult({
      rebuttals: [
        createMockRebuttal({
          rebuttals: [{ target: 'bull', point: 'Counter argument' }],
        }),
      ],
    });
    expect(() => verifyCitations(result, evidence)).not.toThrow();
  });
});