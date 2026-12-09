import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateFeedItemRequest, FeedItem } from '../../../shared/types/research';
import { CreateFeedItemSchema } from './feed.schemas';

interface FeedEntry extends FeedItem {
  expiresAt: number;
}

const FEED_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_FEED_ITEMS = 10_000;

@Injectable()
export class FeedService {
  private readonly items = new Map<string, FeedEntry>();

  /** Public feed submissions are always untrusted; clients cannot assign their own tier. */
  create(input: unknown): FeedItem {
    const request = this.parseRequest(input);
    return this.store(request, 'unknown', 'unverified');
  }

  /**
   * Internal ingestion hook for a source adapter that has fetched and verified the
   * document from its origin. Never call this for client-supplied text or metadata.
   */
  ingestVerifiedSource(input: unknown, tier: 'filing' | 'news'): FeedItem {
    if (tier !== 'filing' && tier !== 'news') throw new BadRequestException('Only filing or news sources can be ingested as verified.');
    const request = this.parseRequest(input);
    return this.store(request, tier, 'verified');
  }

  private parseRequest(input: unknown): CreateFeedItemRequest {
    const parsed = CreateFeedItemSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues.map((issue) => issue.message));
    return parsed.data;
  }

  private store(request: CreateFeedItemRequest, tier: FeedItem['tier'], verification: FeedItem['verification']): FeedItem {
    const now = Date.now();
    const item: FeedEntry = {
      ...request,
      id: randomUUID(),
      symbol: request.symbol.toUpperCase().replace(/\.NS$/, ''),
      tier,
      submittedAt: new Date(now).toISOString(),
      verification,
      expiresAt: now + FEED_TTL_MS,
    };
    this.items.set(item.id, item);
    this.pruneItems();
    return item;
  }

  list(symbol?: string, limit = 50): FeedItem[] {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException('limit must be an integer from 1 to 100.');
    }
    this.pruneItems();
    const normalized = symbol?.toUpperCase().replace(/\.NS$/, '');
    return [...this.items.values()]
      .filter((item) => !normalized || item.symbol === normalized)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .slice(0, limit)
      .map((entry) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { expiresAt, ...item } = entry;
        return item;
      });
  }

  findMany(ids: string[]): FeedItem[] {
    this.pruneItems();
    return ids
      .map((id) => this.items.get(id))
      .filter((entry): entry is FeedEntry => !!entry)
      .map((entry) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { expiresAt, ...item } = entry;
        return item;
      });
  }

  private pruneItems(): void {
    const now = Date.now();
    // Remove expired entries
    for (const [key, entry] of this.items.entries()) {
      if (entry.expiresAt <= now) {
        this.items.delete(key);
      }
    }
    // Hard cap to prevent unbounded growth
    if (this.items.size > MAX_FEED_ITEMS) {
      const entries = [...this.items.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
      const toDelete = entries.slice(0, entries.length - MAX_FEED_ITEMS);
      for (const [key] of toDelete) {
        this.items.delete(key);
      }
    }
  }
}