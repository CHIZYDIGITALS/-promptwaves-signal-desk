import { BadRequestException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AnalysisRequest, AnalysisResult, EvidenceDoc, ResearchRun } from '../../../shared/types/ai';
import type { CreateResearchRunRequest, MarketQuote } from '../../../shared/types/research';
import { FeedService } from '../feed/feed.service';
import { MarketService } from '../market/market.service';
import { AnalysisResultSchema, CreateResearchRunSchema } from './research.schemas';
import { verifyCitations } from './citations';

export const RESEARCH_ANALYZER = 'RESEARCH_ANALYZER';
export interface ResearchAnalyzer {
  analyze(input: AnalysisRequest): Promise<AnalysisResult>;
}

export interface StoredRun extends ResearchRun {
  benchmarkSymbol: string;
  marketQuote?: MarketQuote;
  disclaimer: string;
}

interface RunEntry extends StoredRun {
  expiresAt: number;
}

const DISCLAIMER = 'Educational research only, not investment advice. Markets involve risk, including loss of capital. Probabilities are estimates, not guarantees. Paper trading only.';

const RUN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_RUNS = 1000;

// Evidence limits to prevent token blow-up in LLM calls
export const MAX_EVIDENCE_ITEMS = 20;
export const MAX_EVIDENCE_TOTAL_CHARS = 50_000;

export function limitEvidence(evidence: EvidenceDoc[]): EvidenceDoc[] {
  // Sort by tier priority (filing > news > social > unknown) then by recency
  const tierPriority: Record<EvidenceDoc['tier'], number> = { filing: 0, news: 1, social: 2, unknown: 3 };
  const sorted = [...evidence].sort((a, b) => {
    const tierDiff = tierPriority[a.tier] - tierPriority[b.tier];
    if (tierDiff !== 0) return tierDiff;
    // More recent first (publishedAt or submittedAt)
    const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return dateB - dateA;
  });

  let totalChars = 0;
  const limited: EvidenceDoc[] = [];
  for (const doc of sorted) {
    if (limited.length >= MAX_EVIDENCE_ITEMS) break;
    const docChars = doc.text.length + (doc.title?.length ?? 0);
    if (totalChars + docChars > MAX_EVIDENCE_TOTAL_CHARS) break;
    limited.push(doc);
    totalChars += docChars;
  }
  return limited;
}

@Injectable()
export class ResearchService {
  private readonly runs = new Map<string, RunEntry>();

  constructor(
    @Inject(FeedService) private readonly feed: FeedService,
    @Inject(MarketService) private readonly market: MarketService,
    @Optional() @Inject(RESEARCH_ANALYZER) private readonly analyzer?: ResearchAnalyzer,
  ) {}

  start(input: unknown): { runId: string; status: ResearchRun['status']; statusUrl: string } {
    const parsed = CreateResearchRunSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues.map((issue) => issue.message));
    const request: CreateResearchRunRequest = parsed.data;
    const ticker = request.symbol.toUpperCase().replace(/\.NS$/, '');
    const attached = this.feed.findMany(request.feedItemIds ?? []);
    if (attached.length !== (request.feedItemIds ?? []).length) {
      throw new NotFoundException('One or more feed item IDs were not found.');
    }
    if (attached.some((item) => item.symbol !== ticker)) {
      throw new BadRequestException('Feed items must belong to the requested stock symbol.');
    }
    const evidence: EvidenceDoc[] = limitEvidence(
      attached.map(({ id, source, url, title, text, tier, publishedAt }) => ({ id, source, url, title, text, tier, publishedAt }))
    );
    const now = new Date().toISOString();
    const runId = randomUUID();
    const run: RunEntry = {
      runId,
      status: 'queued',
      ticker,
      horizonDays: request.horizonDays ?? 28,
      evidence,
      createdAt: now,
      updatedAt: now,
      benchmarkSymbol: request.benchmarkSymbol ?? '^NSEI',
      disclaimer: DISCLAIMER,
      expiresAt: Date.now() + RUN_TTL_MS,
    };
    this.runs.set(runId, run);
    this.pruneRuns();
    void this.process(run, request);
    return { runId, status: run.status, statusUrl: `/api/research/runs/${runId}` };
  }

  get(runId: string): StoredRun {
    this.pruneRuns();
    const entry = this.runs.get(runId);
    if (!entry) throw new NotFoundException('Research run not found.');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { expiresAt, ...run } = entry;
    return run;
  }

  list(symbol?: string, limit = 10): { items: StoredRun[]; nextCursor: null } {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new BadRequestException('limit must be an integer from 1 to 50.');
    this.pruneRuns();
    const normalized = symbol?.toUpperCase().replace(/\.NS$/, '');
    const items = [...this.runs.values()]
      .filter((entry) => !normalized || entry.ticker === normalized)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((entry) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { expiresAt, ...run } = entry;
        return run;
      });
    return { items, nextCursor: null };
  }

  private async process(run: RunEntry, _request: CreateResearchRunRequest): Promise<void> {
    // Yield so the API can return the 202 response before background work changes status.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    if (!this.analyzer) {
      this.update(run, {
        status: 'failed',
        error: 'Research analysis engine is not connected yet. The AI engineer must register a RESEARCH_ANALYZER provider.',
      });
      return;
    }
    this.update(run, { status: 'running' });
    let referencePrice: number | undefined;
    try {
      const quote = await this.market.getQuote(run.ticker, '1d', '5m');
      run.marketQuote = quote;
      referencePrice = quote.price;
    } catch {
      // Analysis can still proceed from submitted evidence if the quote provider is unavailable.
    }
    try {
      const result = await this.analyzer.analyze({
        ticker: run.ticker,
        horizonDays: run.horizonDays,
        benchmarkSymbol: run.benchmarkSymbol,
        evidence: run.evidence,
        referencePrice,
        benchmarkSymbol: run.benchmarkSymbol,
      });
      const parsed = AnalysisResultSchema.safeParse(result);
      if (!parsed.success) throw new Error(`AI result failed validation: ${parsed.error.issues[0]?.message ?? 'invalid result'}`);
      if (parsed.data.forecast.ticker.toUpperCase() !== run.ticker) throw new Error('AI result ticker did not match the requested symbol.');
      if (parsed.data.forecast.horizonDays !== run.horizonDays) throw new Error('AI result horizon did not match the request.');
      verifyCitations(parsed.data, run.evidence);
      this.update(run, { status: 'completed', analysis: parsed.data });
    } catch (error) {
      this.update(run, { status: 'failed', error: error instanceof Error ? error.message : 'Research analysis failed.' });
    }
  }

  private update(run: RunEntry, values: Partial<StoredRun>): void {
    Object.assign(run, values, { updatedAt: new Date().toISOString() });
    // Extend TTL on update
    run.expiresAt = Date.now() + RUN_TTL_MS;
    this.runs.set(run.runId, run);
    this.pruneRuns();
  }

  private pruneRuns(): void {
    const now = Date.now();
    // Remove expired entries
    for (const [key, entry] of this.runs.entries()) {
      if (entry.expiresAt <= now) {
        this.runs.delete(key);
      }
    }
    // Hard cap to prevent unbounded growth
    if (this.runs.size > MAX_RUNS) {
      const entries = [...this.runs.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
      const toDelete = entries.slice(0, entries.length - MAX_RUNS);
      for (const [key] of toDelete) {
        this.runs.delete(key);
      }
    }
  }
}