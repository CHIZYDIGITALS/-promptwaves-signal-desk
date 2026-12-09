import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateFeedItemRequest, FeedItem } from '../../../shared/types/research';
import { CreateFeedItemSchema } from './feed.schemas';

@Injectable()
export class FeedService {
  private readonly items = new Map<string, FeedItem>();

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
    const item: FeedItem = {
      ...request,
      id: randomUUID(),
      symbol: request.symbol.toUpperCase().replace(/\.NS$/, ''),
      tier,
      submittedAt: new Date().toISOString(),
      verification,
    };
    this.items.set(item.id, item);
    return item;
  }

  list(symbol?: string, limit = 50): FeedItem[] {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException('limit must be an integer from 1 to 100.');
    }
    const normalized = symbol?.toUpperCase().replace(/\.NS$/, '');
    return [...this.items.values()]
      .filter((item) => !normalized || item.symbol === normalized)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .slice(0, limit);
  }

  findMany(ids: string[]): FeedItem[] {
    return ids.map((id) => this.items.get(id)).filter((item): item is FeedItem => !!item);
  }
}
