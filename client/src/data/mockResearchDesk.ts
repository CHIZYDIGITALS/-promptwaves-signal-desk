import type {
  DeskFeedItem,
  GroundedClaim,
} from "../../../shared/types/research";

export const ANONYMISED_COMPANIES = [
  { ticker: "A17", companyLabel: "Company A17", sector: "Enterprise Cloud Infrastructure" },
  { ticker: "B04", companyLabel: "Company B04", sector: "Industrial Semiconductor Supply" },
  { ticker: "C92", companyLabel: "Company C92", sector: "Specialty Logistics & Freight" },
] as const;

export const MOCK_FEED_BY_TICKER: Record<string, DeskFeedItem[]> = {
  A17: [
    {
      id: "FEED-A17-01",
      ticker: "A17",
      sourceType: "filing",
      title: "Q3 Pre-T Regulatory Operating Note — Section 4.2",
      docId: "DOC-A17-01",
      passageId: "P-4.2.1",
      content:
        "Recurring enterprise subscription backlog rose 18.4% quarter-over-quarter to 412M units, driven by multi-year renewals across Tier-1 infrastructure accounts. Gross margin held steady at 71.2% despite higher compute cluster provisioning.",
    },
    {
      id: "FEED-A17-02",
      ticker: "A17",
      sourceType: "news",
      title: "Management Operations Briefing — Q&A Passage 9",
      docId: "DOC-A17-02",
      passageId: "P-QA.9",
      content:
        "Supply chain lead times on custom accelerator racks narrowed from 14 weeks to 9 weeks late in the quarter, though management noted deferred billing milestones will push cash conversion into the next reporting cycle.",
    },
    {
      id: "FEED-A17-03",
      ticker: "A17",
      sourceType: "social",
      title: "Unverified Forum Rumor — Channel #882",
      docId: "DOC-A17-03",
      passageId: "P-SOC.882",
      content:
        "Anonymous post claiming Company A17 secretly lost its largest sovereign contract overnight and faces immediate liquidity default. [FLAGGED: Uncorroborated single-source rumor / potential manipulation]",
      flagged: true,
    },
  ],
  B04: [
    {
      id: "FEED-B04-01",
      ticker: "B04",
      sourceType: "filing",
      title: "Pre-T Inventory & Capacity Disclosure — Item 2.1",
      docId: "DOC-B04-01",
      passageId: "P-2.1.1",
      content:
        "Fab utilization averaged 84% across primary packaging lines, up from 76% in the prior period. Channel inventory days declined from 68 days to 54 days as industrial distributor restocking accelerated.",
    },
  ],
  C92: [
    {
      id: "FEED-C92-01",
      ticker: "C92",
      sourceType: "macro",
      title: "Pre-T Fleet & Tariff Sensitivity Memo — Sec 3.1",
      docId: "DOC-C92-01",
      passageId: "P-3.1.1",
      content:
        "Cross-border corridor volume fell 6.1% sequentially due to port congestion, partially offset by a 4.8% fuel-surcharge yield adjustment on contracted lanes.",
    },
  ],
};

export const MOCK_CLAIMS_BY_TICKER: Record<string, GroundedClaim[]> = {
  A17: [
    {
      claimId: "CLM-A17-1",
      statement:
        "Recurring enterprise backlog expanded 18.4% QoQ to 412M units while preserving a 71.2% gross margin.",
      verified: true,
      citations: [
        {
          citationId: "CIT-A17-1",
          docId: "DOC-A17-01",
          passageId: "P-4.2.1",
          excerpt:
            "Recurring enterprise subscription backlog rose 18.4% quarter-over-quarter to 412M units, driven by multi-year renewals across Tier-1 infrastructure accounts. Gross margin held steady at 71.2%.",
          asOfCutoffT: true,
        },
      ],
    },
    {
      claimId: "CLM-A17-2",
      statement:
        "Hardware lead times improved from 14 to 9 weeks, but deferred billing milestones delay near-term cash conversion.",
      verified: true,
      citations: [
        {
          citationId: "CIT-A17-2",
          docId: "DOC-A17-02",
          passageId: "P-QA.9",
          excerpt:
            "Supply chain lead times on custom accelerator racks narrowed from 14 weeks to 9 weeks late in the quarter, though management noted deferred billing milestones will push cash conversion into the next reporting cycle.",
          asOfCutoffT: true,
        },
      ],
    },
    {
      claimId: "CLM-A17-3",
      statement:
        "Sovereign contract cancellation and imminent liquidity default alleged in social channel #882.",
      verified: false,
      flaggedManipulation: true,
      citations: [
        {
          citationId: "CIT-A17-3",
          docId: "DOC-A17-03",
          passageId: "P-SOC.882",
          excerpt:
            "Anonymous post claiming Company A17 secretly lost its largest sovereign contract overnight and faces immediate liquidity default.",
          asOfCutoffT: true,
        },
      ],
    },
    {
      claimId: "CLM-A17-4",
      statement:
        "Projected 40% dividend hike scheduled prior to next earnings cycle.",
      verified: false,
      citations: [],
    },
  ],
  B04: [
    {
      claimId: "CLM-B04-1",
      statement:
        "Packaging fab utilization climbed from 76% to 84% while distributor inventory normalized from 68 to 54 days.",
      verified: true,
      citations: [
        {
          citationId: "CIT-B04-1",
          docId: "DOC-B04-01",
          passageId: "P-2.1.1",
          excerpt:
            "Fab utilization averaged 84% across primary packaging lines, up from 76% in the prior period. Channel inventory days declined from 68 days to 54 days.",
          asOfCutoffT: true,
        },
      ],
    },
  ],
  C92: [
    {
      claimId: "CLM-C92-1",
      statement:
        "Cross-border corridor volume contracted 6.1% sequentially amid port delays, cushioned by +4.8% fuel-surcharge yield.",
      verified: true,
      citations: [
        {
          citationId: "CIT-C92-1",
          docId: "DOC-C92-01",
          passageId: "P-3.1.1",
          excerpt:
            "Cross-border corridor volume fell 6.1% sequentially due to port congestion, partially offset by a 4.8% fuel-surcharge yield adjustment on contracted lanes.",
          asOfCutoffT: true,
        },
      ],
    },
  ],
};
