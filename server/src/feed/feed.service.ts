import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateFeedItemRequest, FeedItem } from '../../../shared/types/research';
import { CreateFeedItemSchema } from './feed.schemas';

@Injectable()
export class FeedService {
  private readonly items = new Map<string, FeedItem>();

  create(input: unknown): FeedItem {
    const parsed = CreateFeedItemSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues.map((issue) => issue.message));
    const request: CreateFeedItemRequest = parsed.data;
    const item: FeedItem = {
      ...request,
      id: randomUUID(),
      symbol: request.symbol.toUpperCase().replace(/\.NS$/, ''),
      tier: 'unknown',
      submittedAt: new Date().toISOString(),
      verification: 'unverified',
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
