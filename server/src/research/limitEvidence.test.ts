import { describe, it, expect } from 'vitest';
import { limitEvidence } from './research.service';
import type { EvidenceDoc } from '../shared/types/ai';

const createEvidence = (overrides: Partial<EvidenceDoc> = {}): EvidenceDoc => ({
  id: 'doc1',
  source: 'Test',
  text: 'A'.repeat(100),
  tier: 'filing',
  ...overrides,
});

describe('limitEvidence', () => {
  it('should return all evidence when under limits', () => {
    const evidence = [createEvidence({ id: '1' }), createEvidence({ id: '2' })];
    const result = limitEvidence(evidence);
    expect(result.length).toBe(2);
  });

  it('should limit by MAX_EVIDENCE_ITEMS', () => {
    const evidence = Array(25).fill(null).map((_, i) => createEvidence({ id: String(i) }));
    const result = limitEvidence(evidence);
    expect(result.length).toBe(20); // MAX_EVIDENCE_ITEMS
  });

  it('should limit by MAX_EVIDENCE_TOTAL_CHARS', () => {
    // Each doc is ~100 chars, 500 docs would be 50,000 chars
    const evidence = Array(600).fill(null).map((_, i) => createEvidence({ id: String(i), text: 'A'.repeat(100) }));
    const result = limitEvidence(evidence);
    const totalChars = result.reduce((sum, doc) => sum + doc.text.length + (doc.title?.length ?? 0), 0);
    expect(totalChars).toBeLessThanOrEqual(50_000);
  });

  it('should prioritize higher tier evidence', () => {
    const evidence = [
      createEvidence({ id: '1', tier: 'unknown', text: 'A'.repeat(100) }),
      createEvidence({ id: '2', tier: 'filing', text: 'B'.repeat(100) }),
      createEvidence({ id: '3', tier: 'news', text: 'C'.repeat(100) }),
      createEvidence({ id: '4', tier: 'social', text: 'D'.repeat(100) }),
    ];
    const result = limitEvidence(evidence);
    // filing should come first
    expect(result[0].tier).toBe('filing');
    expect(result[1].tier).toBe('news');
    expect(result[2].tier).toBe('social');
    expect(result[3].tier).toBe('unknown');
  });

  it('should prioritize more recent evidence within same tier', () => {
    const evidence = [
      createEvidence({ id: '1', tier: 'filing', publishedAt: '2024-01-01T00:00:00Z' }),
      createEvidence({ id: '2', tier: 'filing', publishedAt: '2024-01-02T00:00:00Z' }),
      createEvidence({ id: '3', tier: 'filing', publishedAt: '2024-01-03T00:00:00Z' }),
    ];
    const result = limitEvidence(evidence);
    expect(result[0].id).toBe('3'); // Most recent
    expect(result[1].id).toBe('2');
    expect(result[2].id).toBe('1');
  });

  it('should include title in character count', () => {
    const evidence = [
      createEvidence({ id: '1', text: 'A'.repeat(100), title: 'B'.repeat(200) }),
      createEvidence({ id: '2', text: 'A'.repeat(100), title: 'B'.repeat(200) }),
    ];
    const result = limitEvidence(evidence);
    const totalChars = result.reduce((sum, doc) => sum + doc.text.length + (doc.title?.length ?? 0), 0);
    expect(totalChars).toBeLessThanOrEqual(50_000);
  });
});