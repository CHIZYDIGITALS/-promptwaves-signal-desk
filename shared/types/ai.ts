/** Type-only mirror of the AI engineer's schemas.ts; no runtime dependency. */
export type Tier = 'filing' | 'news' | 'social' | 'unknown';
export interface EvidenceDoc { id: string; source: string; url?: string; title?: string; text: string; tier: Tier; publishedAt?: string }
export interface Citation { docId: string; quote: string }
export interface Claim { text: string; citation: Citation }
export type AgentRole = 'bull' | 'bear' | 'risk';
export interface AgentView { role: AgentRole; stance: 'bullish' | 'bearish' | 'neutral'; claims: Claim[]; keyRisks: string[]; confidence: number }
export interface Rebuttal { role: AgentRole; rebuttals: Array<{ target: AgentRole; point: string; citation?: Citation }>; revisedConfidence: number }
export type ForecastDirection = 'outperform' | 'underperform' | 'neutral';
export interface Forecast { ticker: string; event: string; horizonDays: number; direction: ForecastDirection; probability: number; interval: [number, number]; thesis: string; drivers: Claim[]; invalidators: string[]; positionSizeHint: 'none' | 'small' | 'medium'; plainSummary: string; disclaimer: string }
export interface GuardFlag { docId: string; kind: 'prompt_injection' | 'hidden_text' | 'hype_language' | 'low_trust_unverified' | 'duplicate_blast'; detail: string }
export interface AnalysisResult { forecast: Forecast; views: AgentView[]; rebuttals: Rebuttal[]; admittedDocIds: string[]; quarantined: Array<{ docId: string; reasons: string[] }>; droppedClaims: Array<{ text: string; reason: string }>; flags: GuardFlag[]; usage: { calls: number; inputTokens: number; outputTokens: number } }

export interface AnalysisRequest { ticker: string; horizonDays: number; benchmarkSymbol?: string; evidence: EvidenceDoc[]; referencePrice?: number }
export type ResearchRunStatus = 'queued' | 'running' | 'completed' | 'failed';
export interface ResearchRun { runId: string; status: ResearchRunStatus; ticker: string; horizonDays: number; evidence: EvidenceDoc[]; createdAt: string; updatedAt: string; analysis?: AnalysisResult; error?: string }
