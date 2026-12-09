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

export type ResearchRunStatus = 'queued' | 'running' | 'completed' | 'failed';
export type AgentRole = 'bull' | 'bear' | 'risk' | 'judge';
export type EvidenceKind = 'filing' | 'market_data' | 'news' | 'sentiment' | 'feed_item';
export type EvidenceVerification = 'verified' | 'unverified' | 'rejected';
export type ClaimKind = 'fact' | 'interpretation' | 'forecast';
export type ForecastDirection = 'beat_index' | 'match_index' | 'trail_index';
export type FeedItemKind = 'news' | 'market_shock' | 'community';

export interface EvidenceCitation {
  id: string;
  kind: EvidenceKind;
  title: string;
  sourceName: string;
  url?: string;
  publishedAt?: string;
  retrievedAt: string;
  passage: string;
  verification: EvidenceVerification;
  credibility: number;
}

export interface ResearchClaim {
  id: string;
  text: string;
  kind: ClaimKind;
  evidenceIds: string[];
}

export interface AgentArgument {
  text: string;
  claimIds: string[];
  evidenceIds: string[];
}

export interface AgentPosition {
  role: 'bull' | 'bear' | 'risk';
  stance: 'bullish' | 'bearish' | 'cautious';
  confidence: number;
  summary: string;
  arguments: AgentArgument[];
  keyRisks: string[];
  assumptions: string[];
}

export interface DebateRound {
  round: number;
  positions: AgentPosition[];
  judgeNote?: string;
}

export interface ResearchForecast {
  direction: ForecastDirection;
  probability: number;
  horizonDays: number;
  benchmarkSymbol: string;
  rationale: string;
  invalidationSignals: string[];
}

export interface ManipulationAssessment {
  status: 'clear' | 'flagged' | 'blocked';
  score: number;
  flags: Array<{
    kind: 'rumour' | 'coordinated_hype' | 'unverified_source' | 'prompt_injection' | 'other';
    explanation: string;
    feedItemIds: string[];
  }>;
}

export interface ResearchReport {
  runId: string;
  status: ResearchRunStatus;
  symbol: string;
  companyName: string;
  benchmarkSymbol: string;
  horizonDays: number;
  createdAt: string;
  updatedAt: string;
  progress?: { stage: string; percent: number };
  plainLanguageSummary?: string;
  quote?: MarketQuote;
  claims?: ResearchClaim[];
  evidence?: EvidenceCitation[];
  debate?: DebateRound[];
  judgeThesis?: { summary: string; confidence: number; reasoning: string[] };
  forecast?: ResearchForecast;
  manipulation?: ManipulationAssessment;
  error?: string;
  disclaimer: string;
}

export interface CreateResearchRunRequest {
  symbol: string;
  benchmarkSymbol?: string;
  horizonDays?: number;
  feedItemIds?: string[];
}

export interface CreateResearchRunResponse {
  runId: string;
  status: ResearchRunStatus;
  statusUrl: string;
}

export interface FeedItem {
  id: string;
  symbol: string;
  kind: FeedItemKind;
  title: string;
  content: string;
  sourceName: string;
  sourceUrl?: string;
  submittedAt: string;
  verification: EvidenceVerification;
  manipulation?: ManipulationAssessment;
}

export interface CreateFeedItemRequest {
  symbol: string;
  kind: FeedItemKind;
  title: string;
  content: string;
  sourceName: string;
  sourceUrl?: string;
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
