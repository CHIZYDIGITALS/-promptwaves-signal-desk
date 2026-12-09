import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import {
  MarketHistorySchema,
  MarketQuoteSchema,
  YahooResponseSchema,
  type YahooResponse,
} from './market.schemas';
import type { MarketHistory, MarketQuote } from '../../../shared/types/research';

const ranges = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y']);
const intervals = new Set(['1m', '5m', '15m', '1d', '1wk']);
const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart/';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 60_000; // 1 minute TTL

@Injectable()
export class MarketService {
  private readonly quoteCache = new Map<string, CacheEntry<MarketQuote>>();
  private readonly historyCache = new Map<string, CacheEntry<MarketHistory>>();

  async getQuote(symbolInput: string, range: string, interval: string): Promise<MarketQuote> {
    const symbol = this.normaliseSymbol(symbolInput);
    const cacheKey = `${symbol}:${range}:${interval}`;
    const cached = this.quoteCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const chart = await this.fetchChart(symbol, range, interval);
    const result = chart.chart.result?.[0];
    if (!result) throw new ServiceUnavailableException('Market data provider returned no quote.');

    const meta = result.meta;
    const price = meta.regularMarketPrice;
    if (typeof price !== 'number' || !Number.isFinite(price)) {
      throw new ServiceUnavailableException('Market data provider returned an invalid price.');
    }
    const previous = meta.chartPreviousClose ?? meta.previousClose ?? price;
    const quote = MarketQuoteSchema.safeParse({
      symbol: symbol.replace(/\.NS$/, ''),
      exchange: 'NSE',
      currency: meta.currency ?? 'INR',
      price,
      previousClose: previous,
      change: price - previous,
      changePercent: previous === 0 ? 0 : ((price - previous) / previous) * 100,
      marketTime: new Date((meta.regularMarketTime ?? Math.floor(Date.now() / 1000)) * 1000).toISOString(),
      marketState: meta.marketState ?? 'UNKNOWN',
      source: 'Yahoo Finance chart API',
      sourceUrl: `${YAHOO_BASE}${encodeURIComponent(symbol)}`,
    });
    if (!quote.success) throw new ServiceUnavailableException('Market data provider returned an invalid quote.');

    this.quoteCache.set(cacheKey, { data: quote.data, expiresAt: Date.now() + CACHE_TTL_MS });
    this.pruneCache(this.quoteCache);
    return quote.data;
  }

  async getHistory(symbolInput: string, range: string, interval: string): Promise<MarketHistory> {
    const symbol = this.normaliseSymbol(symbolInput);
    const cacheKey = `${symbol}:${range}:${interval}`;
    const cached = this.historyCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const chart = await this.fetchChart(symbol, range, interval);
    const result = chart.chart.result?.[0];
    if (!result) throw new ServiceUnavailableException('Market data provider returned no history.');
    const timestamps = result.timestamp ?? [];
    const values = result.indicators?.quote?.[0]?.close ?? [];
    const points = timestamps.flatMap((time, index) => {
      const close = values[index];
      return typeof close === 'number' && Number.isFinite(close)
        ? [{ time: new Date(time * 1000).toISOString(), close }]
        : [];
    });
    const parsed = MarketHistorySchema.safeParse({
      symbol: symbol.replace(/\.NS$/, ''),
      exchange: 'NSE',
      currency: result.meta.currency ?? 'INR',
      range,
      interval,
      points,
      source: 'Yahoo Finance chart API',
      sourceUrl: `${YAHOO_BASE}${encodeURIComponent(symbol)}`,
    });
    if (!parsed.success) throw new ServiceUnavailableException('Market data provider returned invalid history.');

    this.historyCache.set(cacheKey, { data: parsed.data, expiresAt: Date.now() + CACHE_TTL_MS });
    this.pruneCache(this.historyCache);
    return parsed.data;
  }

  normaliseSymbol(input: string): string {
    const cleaned = input.trim().toUpperCase();
    if (!/^[A-Z0-9&.-]{1,25}$/.test(cleaned)) throw new BadRequestException('Invalid NSE stock symbol.');
    return cleaned.endsWith('.NS') ? cleaned : `${cleaned}.NS`;
  }

  private async fetchChart(symbol: string, range: string, interval: string): Promise<YahooResponse> {
    if (!ranges.has(range)) throw new BadRequestException('Unsupported range. Try 1d, 5d, 1mo, 3mo, 6mo or 1y.');
    if (!intervals.has(interval)) throw new BadRequestException('Unsupported interval.');
    const url = new URL(encodeURIComponent(symbol), YAHOO_BASE);
    url.searchParams.set('range', range);
    url.searchParams.set('interval', interval);

    let response: Response;
    try {
      response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 SignalDesk/0.1', Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ServiceUnavailableException('Market data provider is unavailable. Please retry shortly.');
    }
    if (!response.ok) throw new ServiceUnavailableException(`Market data provider returned HTTP ${response.status}.`);
    try {
      const body: unknown = await response.json();
      const parsed = YahooResponseSchema.safeParse(body);
      if (!parsed.success || parsed.data.chart.error) {
        throw new ServiceUnavailableException('Market data provider could not find this NSE symbol.');
      }
      return parsed.data;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('Market data provider returned an unreadable response.');
    }
  }

  private pruneCache<T>(cache: Map<string, CacheEntry<T>>): void {
    const now = Date.now();
    for (const [key, entry] of cache.entries()) {
      if (entry.expiresAt <= now) {
        cache.delete(key);
      }
    }
    // Hard cap to prevent unbounded growth
    if (cache.size > 500) {
      const entries = [...cache.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
      const toDelete = entries.slice(0, entries.length - 500);
      for (const [key] of toDelete) {
        cache.delete(key);
      }
    }
  }
}