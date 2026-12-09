import type { AnalysisResult, EvidenceDoc, AgentView, Rebuttal, Claim, Citation, GuardFlag } from '../../../shared/types/ai';

export function verifyCitations(result: AnalysisResult, evidence: EvidenceDoc[]): void {
  const admitted = new Set(result.admittedDocIds);
  const docs = new Map(evidence.map((doc: EvidenceDoc) => [doc.id, doc]));
  const quarantined = new Set(result.quarantined.map((item: { docId: string; reasons: string[] }) => item.docId));
  for (const id of [...admitted, ...quarantined, ...result.flags.map((flag: GuardFlag) => flag.docId)]) {
    if (!docs.has(id)) throw new Error(`Analysis refers to unknown evidence ${id}.`);
  }
  if ([...admitted].some((id) => quarantined.has(id))) throw new Error('Evidence cannot be both admitted and quarantined.');
  const claims = [
    ...result.views.flatMap((view: AgentView) => view.claims),
    ...result.forecast.drivers,
  ];
  const citations = [
    ...claims.map((claim: Claim) => claim.citation),
    ...result.rebuttals.flatMap((round: Rebuttal) => round.rebuttals.flatMap((rebuttal: { target: string; point: string; citation?: Citation }) => rebuttal.citation ? [rebuttal.citation] : [])),
  ];
  for (const citation of citations) {
    const doc = docs.get(citation.docId);
    if (!doc || !admitted.has(doc.id) || !doc.text.includes(citation.quote)) {
      throw new Error(`Citation verification failed for evidence ${citation.docId}.`);
    }
  }
}