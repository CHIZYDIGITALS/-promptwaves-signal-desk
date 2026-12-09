import { Injectable } from '@nestjs/common';
import { analyze as analyzePipeline } from '../ai-core/pipeline';
import type {
  AgentRole,
  AnalysisRequest,
  AnalysisResult,
  Citation,
  Claim,
  EvidenceDoc,
} from '../../../shared/types/ai';
import type { ResearchAnalyzer } from './research.service';

const ROLES: AgentRole[] = ['bull', 'bear', 'risk'];

/**
 * The pipeline verifies citations against sanitised documents with normalised
 * whitespace/case, and does not verify rebuttal citations. The backend
 * requires every quote to be an exact substring of the original admitted
 * evidence, so re-verify here under that stricter rule: drop unsupported
 * claims (recorded in droppedClaims) and strip invalid rebuttal citations
 * instead of failing the whole run at backend validation.
 */
export function hardenAnalysisResult(result: AnalysisResult, evidence: EvidenceDoc[]): AnalysisResult {
  const docsById = new Map(evidence.map((doc) => [doc.id, doc]));
  const admitted = new Set(result.admittedDocIds.filter((id) => docsById.has(id)));
  const admittedDocIds = result.admittedDocIds.filter((id) => admitted.has(id));
  const quarantined = result.quarantined
    .filter((item) => docsById.has(item.docId) && !admitted.has(item.docId))
    .map((item) => ({ docId: item.docId, reasons: [...item.reasons] }));
  const flags = result.flags.filter((flag) => docsById.has(flag.docId));

  const isExactCitation = (citation: Citation): boolean => {
    const doc = docsById.get(citation.docId);
    return !!doc && admitted.has(doc.id) && doc.text.includes(citation.quote);
  };

  const droppedClaims = [...result.droppedClaims];
  const filterClaims = (claims: Claim[]): Claim[] =>
    claims.filter((claim) => {
      if (isExactCitation(claim.citation)) return true;
      droppedClaims.push({
        text: claim.text,
        reason: 'citation is not an exact passage from an admitted evidence document',
      });
      return false;
    });

  const viewByRole = new Map(result.views.map((view) => [view.role, view]));
  const views = ROLES.map((role) => {
    const view = viewByRole.get(role);
    if (!view) return { role, stance: 'neutral' as const, claims: [] as Claim[], keyRisks: [] as string[], confidence: 0 };
    return { ...view, claims: filterClaims(view.claims) };
  });

  const drivers = filterClaims(result.forecast.drivers);
  const forecast = { ...result.forecast, drivers };
  if (drivers.length === 0) {
    forecast.direction = 'neutral';
    forecast.probability = Math.min(0.55, Math.max(0.45, forecast.probability));
    forecast.positionSizeHint = 'none';
  }

  const rebuttalByRole = new Map(result.rebuttals.map((rebuttal) => [rebuttal.role, rebuttal]));
  const rebuttals = ROLES.map((role) => {
    const rebuttal = rebuttalByRole.get(role);
    if (!rebuttal) {
      return { role, rebuttals: [] as AnalysisResult['rebuttals'][number]['rebuttals'], revisedConfidence: viewByRole.get(role)?.confidence ?? 0 };
    }
    return {
      ...rebuttal,
      rebuttals: rebuttal.rebuttals.map((item) =>
        item.citation && isExactCitation(item.citation) ? item : { ...item, citation: undefined },
      ),
    };
  });

  return {
    ...result,
    forecast,
    views,
    rebuttals,
    admittedDocIds,
    quarantined,
    droppedClaims,
    flags,
  };
}

/**
 * Bridges the shared AI pipeline (server/src/ai-core/: guard -> Bull/Bear/Risk
 * debate -> rebuttals -> citation verification -> Judge) to the backend's
 * RESEARCH_ANALYZER slot. Feed text reaches the LLM only through the
 * pipeline's guard layer, which quarantines prompt-injection/low-trust
 * documents before any model sees them.
 */
@Injectable()
export class GeminiResearchAnalyzer implements ResearchAnalyzer {
  async analyze(input: AnalysisRequest): Promise<AnalysisResult> {
    const result = await analyzePipeline({
      ticker: input.ticker,
      horizonDays: input.horizonDays,
      docs: input.evidence,
      market: input.referencePrice !== undefined ? { price: input.referencePrice } : undefined,
      benchmark: input.benchmarkSymbol,
    });
    return hardenAnalysisResult(result, input.evidence);
  }
}
