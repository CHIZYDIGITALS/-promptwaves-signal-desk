import { BadRequestException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AnalysisRequest, AnalysisResult, EvidenceDoc, ResearchRun } from '../../../shared/types/ai';
import type { CreateResearchRunRequest, MarketQuote } from '../../../shared/types/research';
import { FeedService } from '../feed/feed.service';
import { MarketService } from '../market/market.service';
import { AnalysisResultSchema, CreateResearchRunSchema } from './research.schemas';

export const RESEARCH_ANALYZER = 'RESEARCH_ANALYZER';
export interface ResearchAnalyzer {
  analyze(input: AnalysisRequest): Promise<AnalysisResult>;
}

export interface StoredRun extends ResearchRun {
  benchmarkSymbol: string;
  marketQuote?: MarketQuote;
  disclaimer: string;
}

const DISCLAIMER = 'Educational research only, not investment advice. Markets involve risk, including loss of capital. Probabilities are estimates, not guarantees. Paper trading only.';

@Injectable()
export class ResearchService {
  private readonly runs = new Map<string, StoredRun>();

  constructor(
    @Inject(FeedService) private readonly feed: FeedService,
    @Inject(MarketService) private readonly market: MarketService,
    @Optional() @Inject(RESEARCH_ANALYZER) private readonly analyzer?: ResearchAnalyzer,
  ) {}

  async start(input: unknown): Promise<{ runId: string; status: ResearchRun['status']; statusUrl: string }> {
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
    const evidence: EvidenceDoc[] = attached.map(({ id, source, url, title, text, tier, publishedAt }) => ({ id, source, url, title, text, tier, publishedAt }));
    const now = new Date().toISOString();
    const runId = randomUUID();
    const run: StoredRun = {
      runId,
      status: 'queued',
      ticker,
      horizonDays: request.horizonDays ?? 28,
      evidence,
      createdAt: now,
      updatedAt: now,
      benchmarkSymbol: request.benchmarkSymbol ?? '^NSEI',
      disclaimer: DISCLAIMER,
    };
    this.runs.set(runId, run);
    void this.process(run, request);
    return { runId, status: run.status, statusUrl: `/api/research/runs/${runId}` };
  }

  get(runId: string): StoredRun {
    const run = this.runs.get(runId);
    if (!run) throw new NotFoundException('Research run not found.');
    return run;
  }

  list(symbol?: string, limit = 10): { items: StoredRun[]; nextCursor: null } {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new BadRequestException('limit must be an integer from 1 to 50.');
    const normalized = symbol?.toUpperCase().replace(/\.NS$/, '');
    const items = [...this.runs.values()]
      .filter((run) => !normalized || run.ticker === normalized)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
    return { items, nextCursor: null };
  }

  private async process(run: StoredRun, request: CreateResearchRunRequest): Promise<void> {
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
      this.verifyCitations(parsed.data, run.evidence);
      this.update(run, { status: 'completed', analysis: parsed.data });
    } catch (error) {
      this.update(run, { status: 'failed', error: error instanceof Error ? error.message : 'Research analysis failed.' });
    }
  }

  private update(run: StoredRun, values: Partial<StoredRun>): void {
    Object.assign(run, values, { updatedAt: new Date().toISOString() });
    this.runs.set(run.runId, run);
  }

  private verifyCitations(result: AnalysisResult, evidence: EvidenceDoc[]): void {
    const admitted = new Set(result.admittedDocIds);
    const docs = new Map(evidence.map((doc) => [doc.id, doc]));
    const quarantined = new Set(result.quarantined.map((item) => item.docId));
    for (const id of [...admitted, ...quarantined, ...result.flags.map((flag) => flag.docId)]) {
      if (!docs.has(id)) throw new Error(`Analysis refers to unknown evidence ${id}.`);
    }
    if ([...admitted].some((id) => quarantined.has(id))) throw new Error('Evidence cannot be both admitted and quarantined.');
    const claims = [
      ...result.views.flatMap((view) => view.claims),
      ...result.forecast.drivers,
    ];
    const citations = [
      ...claims.map((claim) => claim.citation),
      ...result.rebuttals.flatMap((round) => round.rebuttals.flatMap((rebuttal) => rebuttal.citation ? [rebuttal.citation] : [])),
    ];
    for (const citation of citations) {
      const doc = docs.get(citation.docId);
      if (!doc || !admitted.has(doc.id) || !doc.text.includes(citation.quote)) {
        throw new Error(`Citation verification failed for evidence ${citation.docId}.`);
      }
    }
  }
}
