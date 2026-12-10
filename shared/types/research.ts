import type { AnalysisResult, EvidenceDoc, ResearchRun, ResearchRunStatus } from './ai';
export type { AgentRole, AnalysisResult, Citation, Claim, EvidenceDoc, Forecast, ForecastDirection, GuardFlag, ResearchRunStatus, Rebuttal, Tier } from './ai';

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

/**
 * Legacy frontend (FE-01/FE-02) mock-era shapes, kept so the existing client
 * components and mock data keep compiling after the backend canonical types
 * above landed. Where a legacy name collided with a canonical backend name
 * (FeedItem, PaperPortfolio/PaperPosition), the legacy type is prefixed
 * `Desk*`. Migrate the client onto the canonical types (FeedItem,
 * ResearchReport, PaperPortfolio) when the FE integrates the real /api
 * routes; do not add new usages of the Desk* types.
 */
export type Stance = "bullish" | "bearish" | "neutral";
export type RiskVerdict = "allowed" | "trimmed" | "blocked";

export interface SourceCitation {
  citationId: string;
  docId: string;
  passageId: string;
  excerpt: string;
  asOfCutoffT: boolean;
}

export interface GroundedClaim {
  claimId: string;
  statement: string;
  citations: SourceCitation[];
  verified: boolean;
  flaggedManipulation?: boolean;
}

export interface ManipulationAssessment {
  itemId: string;
  flagged: boolean;
  reasons: Array<
    | "prompt_injection"
    | "unverified_rumour"
    | "coordinated_hype"
    | "false_shock_claim"
    | "out_of_dataset_attempt"
  >;
  confidence: number;
  notes: string;
}

export interface AgentArgument {
  agentId: string;
  agentName: string;
  role: "bull" | "bear" | "risk_skeptic" | "macro_analyst";
  stance: Stance;
  thesis: string;
  keyPoints: GroundedClaim[];
}

export interface JudgeDecision {
  judgeAgentId: string;
  finalStance: Stance;
  summary: string;
  resolvedDisagreements: string[];
  citations: SourceCitation[];
}

export interface ProbabilityForecast {
  companyCode: string;
  horizonWeeks: number;
  direction: "outperform" | "underperform" | "inline";
  probability: number; // 0..1
  rationale: GroundedClaim[];
}

export interface DeskPaperPosition {
  companyCode: string;
  sectorCode: string;
  weight: number; // e.g., 0.15 = 15%
  maxPositionCap: number;
  maxSectorCap: number;
  verdict: RiskVerdict;
  stressTestNote: string;
}

export interface DeskPaperPortfolio {
  mode: "PAPER_ONLY";
  cashWeight: number;
  maxDrawdownLimit: number;
  estimatedMaxDrawdown: number;
  sharpeEstimate: number;
  positions: DeskPaperPosition[];
  riskGuardrailLog: string[];
}

export interface InvestorExplanation {
  plainLanguageSummary: string;
  keyTakeawaysForBeginner: string[];
  disclaimer: string;
}

export interface DeskFeedItem {
  id: string;
  ticker: string;
  sourceType: "filing" | "price_event" | "macro" | "news" | "social";
  title: string;
  content: string;
  docId: string;
  passageId: string;
  flagged?: boolean;
}

export interface ResearchDeskReport {
  runId: string;
  ticker: string; // e.g., "A17" (anonymised code)
  companyLabel: string; // e.g., "Company A17"
  cutoffLabel: string; // e.g., "Data up to Cutoff T (Anonymised)"
  manipulationChecks: ManipulationAssessment[];
  researchedClaims: GroundedClaim[];
  debateArguments: AgentArgument[];
  judgeDecision: JudgeDecision;
  forecast: ProbabilityForecast;
  paperPortfolio: DeskPaperPortfolio;
  explanation: InvestorExplanation;
}

export interface AiHealthResponse {
  status: "ok" | "degraded";
  activeProviders: string[];
}
