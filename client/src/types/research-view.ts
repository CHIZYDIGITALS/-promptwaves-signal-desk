export type Stance = 'bullish' | 'bearish' | 'neutral';

export interface SourceCitationView {
  citationId: string;
  docId: string;
  passageId: string;
  excerpt: string;
  sourceTitle?: string;
  sourceUrl?: string;
  sourceDate?: string;
  asOfCutoffT?: boolean;
}

export interface GroundedClaimView {
  claimId: string;
  statement: string;
  citations: SourceCitationView[];
  verified: boolean;
  flaggedManipulation?: boolean;
}

export interface FeedItemView {
  id: string;
  ticker: string;
  sourceType: string;
  title: string;
  content: string;
  docId: string;
  passageId: string;
  sourceUrl?: string;
  publishedAt?: string;
  verification?: 'unverified' | 'verified' | 'rejected';
  flagged?: boolean;
}

export interface DrawerCitationContext extends SourceCitationView {
  companyLabel: string;
  statement: string;
  verified: boolean;
  flaggedManipulation?: boolean;
}
