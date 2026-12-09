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

export interface PaperPosition {
  companyCode: string;
  sectorCode: string;
  weight: number; // e.g., 0.15 = 15%
  maxPositionCap: number;
  maxSectorCap: number;
  verdict: RiskVerdict;
  stressTestNote: string;
}

export interface PaperPortfolio {
  mode: "PAPER_ONLY";
  cashWeight: number;
  maxDrawdownLimit: number;
  estimatedMaxDrawdown: number;
  sharpeEstimate: number;
  positions: PaperPosition[];
  riskGuardrailLog: string[];
}

export interface InvestorExplanation {
  plainLanguageSummary: string;
  keyTakeawaysForBeginner: string[];
  disclaimer: string;
}

export interface FeedItem {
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
  paperPortfolio: PaperPortfolio;
  explanation: InvestorExplanation;
}

export interface AiHealthResponse {
  status: "ok" | "degraded";
  activeProviders: string[];
}
