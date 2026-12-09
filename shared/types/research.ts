export interface MarketQuote {
  symbol: string;
  exchange: 'NSE';
  currency: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketTime: string;
  marketState: string;
  source: string;
  sourceUrl: string;
}

export interface MarketHistory {
  symbol: string;
  exchange: 'NSE';
  currency: string;
  range: string;
  interval: string;
  points: Array<{ time: string; close: number }>;
  source: string;
  sourceUrl: string;
}

export type EvidenceVerification = 'verified' | 'unverified' | 'rejected';

export interface ResearchReport {
  runId: string;
  status: ResearchRunStatus;
  ticker: string;
  benchmarkSymbol: string;
  horizonDays: number;
  createdAt: string;
  updatedAt: string;
  progress?: { stage: string; percent: number };
  marketQuote?: MarketQuote;
  evidence: EvidenceDoc[];
  analysis?: AnalysisResult;
  error?: string;
  disclaimer: string;
}

export interface CreateResearchRunRequest {
  symbol: string;
  benchmarkSymbol?: string;
  horizonDays?: number;
  feedItemIds?: string[];
}

export interface StressTestRequest {
  scenario: string;
  shockPercent: number;
}

export interface StressTestResult {
  scenario: string;
  portfolioValueBefore: number;
  portfolioValueAfter: number;
  loss: number;
  lossPercent: number;
  positionImpacts: Array<{ symbol: string; valueBefore: number; valueAfter: number }>;
}

export interface CreateResearchRunResponse {
  runId: string;
  status: ResearchRunStatus;
  statusUrl: string;
}

export interface ResearchRunResponse extends ResearchRun {
  benchmarkSymbol: string;
  marketQuote?: MarketQuote;
  disclaimer: string;
}

export interface FeedItem {
  id: string;
  symbol: string;
  source: string;
  url?: string;
  title?: string;
  text: string;
  tier: 'filing' | 'news' | 'social' | 'unknown';
  publishedAt?: string;
  submittedAt: string;
  verification: 'unverified' | 'verified' | 'rejected';
}

export interface CreateFeedItemRequest {
  symbol: string;
  source: string;
  url?: string;
  title?: string;
  text: string;
  publishedAt?: string;
}

export interface PortfolioPosition {
  symbol: string;
  companyName: string;
  sector: string;
  quantity: number;
  averageCost: number;
  lastPrice: number;
  marketValue: number;
  unrealisedPnl: number;
  weight: number;
}

export interface PortfolioLimits {
  maxPositionWeight: number;
  maxSectorWeight: number;
  maxDrawdown: number;
}

export interface PaperPortfolio {
  currency: string;
  startingCash: number;
  cash: number;
  marketValue: number;
  totalValue: number;
  dailyPnl: number;
  drawdown: number;
  limits: PortfolioLimits;
  positions: PortfolioPosition[];
  sectorWeights: Record<string, number>;
  riskStatus: 'within_limits' | 'warning' | 'limit_breached';
}

export interface CreatePaperTradeRequest {
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
}

export interface PaperTradeResult {
  tradeId: string;
  executedAt: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  executionPrice: number;
  total: number;
  portfolio: PaperPortfolio;
}

export interface ApiError {
  statusCode: number;
  error: string;
  message: string | string[];
  requestId?: string;
}
import type { AnalysisResult, EvidenceDoc, ResearchRun, ResearchRunStatus } from './ai';
export type { AgentRole, AnalysisResult, Citation, Claim, EvidenceDoc, Forecast, ForecastDirection, GuardFlag, ResearchRunStatus, Rebuttal, Tier } from './ai';
