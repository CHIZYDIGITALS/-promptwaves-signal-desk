import { describe, it, expect } from 'vitest';
import { sectorFor } from './portfolio.service';

describe('PortfolioService - sectorFor', () => {
  it('should return Financials for major banks', () => {
    expect(sectorFor('HDFCBANK')).toBe('Financials');
    expect(sectorFor('ICICIBANK')).toBe('Financials');
    expect(sectorFor('SBIN')).toBe('Financials');
    expect(sectorFor('KOTAKBANK')).toBe('Financials');
    expect(sectorFor('AXISBANK')).toBe('Financials');
  });

  it('should return Information Technology for major IT companies', () => {
    expect(sectorFor('TCS')).toBe('Information Technology');
    expect(sectorFor('INFY')).toBe('Information Technology');
    expect(sectorFor('WIPRO')).toBe('Information Technology');
    expect(sectorFor('HCLTECH')).toBe('Information Technology');
    expect(sectorFor('TECHM')).toBe('Information Technology');
  });

  it('should return Energy for major energy companies', () => {
    expect(sectorFor('RELIANCE')).toBe('Energy');
    expect(sectorFor('ONGC')).toBe('Energy');
    expect(sectorFor('BPCL')).toBe('Energy');
    expect(sectorFor('IOC')).toBe('Energy');
  });

  it('should return Unclassified for unknown symbols', () => {
    expect(sectorFor('UNKNOWN')).toBe('Unclassified');
    expect(sectorFor('XYZ')).toBe('Unclassified');
  });
});