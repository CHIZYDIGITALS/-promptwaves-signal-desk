import { describe, it, expect } from 'vitest';
import { MarketService } from './market.service';

describe('MarketService', () => {
  let service: MarketService;

  beforeEach(() => {
    service = new MarketService();
  });

  describe('normaliseSymbol', () => {
    it('should add .NS suffix for NSE symbols', () => {
      expect(service.normaliseSymbol('RELIANCE')).toBe('RELIANCE.NS');
      expect(service.normaliseSymbol('TCS')).toBe('TCS.NS');
    });

    it('should not add suffix if already present', () => {
      expect(service.normaliseSymbol('RELIANCE.NS')).toBe('RELIANCE.NS');
    });

    it('should trim and uppercase input', () => {
      expect(service.normaliseSymbol('  reliance  ')).toBe('RELIANCE.NS');
      expect(service.normaliseSymbol('tcs')).toBe('TCS.NS');
    });

    it('should throw for invalid symbols', () => {
      expect(() => service.normaliseSymbol('')).toThrow('Invalid NSE stock symbol');
      expect(() => service.normaliseSymbol('INVALID@SYMBOL')).toThrow('Invalid NSE stock symbol');
      expect(() => service.normaliseSymbol('A'.repeat(26))).toThrow('Invalid NSE stock symbol');
    });
  });
});