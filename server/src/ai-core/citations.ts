import type { Claim, EvidenceDoc } from './schemas';

const squash = (s: string) =>
  s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

/** A citation is valid only if its quote literally appears in the cited document. */
export function verifyCitation(docs: EvidenceDoc[], docId: string, quote: string): boolean {
  const doc = docs.find((d) => d.id === docId);
  if (!doc || quote.trim().length < 12) return false;
  return squash(doc.text).includes(squash(quote));
}

export function verifyClaims(claims: Claim[], docs: EvidenceDoc[]) {
  const kept: Claim[] = [];
  const dropped: { text: string; reason: string }[] = [];
  for (const c of claims) {
    if (verifyCitation(docs, c.citation.docId, c.citation.quote)) kept.push(c);
    else dropped.push({ text: c.text, reason: 'citation not found in source document (treated as hallucination)' });
  }
  return { kept, dropped };
}
