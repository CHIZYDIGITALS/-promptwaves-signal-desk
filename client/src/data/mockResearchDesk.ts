import type {
  FeedItem,
  GroundedClaim,
} from "../../../shared/types/research";

export const ANONYMISED_COMPANIES = [
  { ticker: "A17", companyLabel: "Company A17", sector: "Enterprise Cloud Infrastructure" },
  { ticker: "B04", companyLabel: "Company B04", sector: "Industrial Semiconductor Supply" },
  { ticker: "C92", companyLabel: "Company C92", sector: "Specialty Logistics & Freight" },
] as const;

export const MOCK_FEED_BY_TICKER: Record<string, FeedItem[]> = {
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

import type {
  AgentArgument,
  JudgeDecision,
} from "../../../shared/types/research";

export const MOCK_DEBATE_BY_TICKER: Record<string, AgentArgument[]> = {
  A17: [
    {
      agentId: "AGT-BULL-01",
      agentName: "Bullish Growth Analyst",
      role: "bull",
      stance: "bullish",
      thesis:
        "Sustained 18.4% QoQ enterprise backlog expansion paired with 71.2% gross margin proves durable pricing power across Tier-1 accounts.",
      keyPoints: [
        {
          claimId: "CLM-A17-1",
          statement:
            "Recurring subscription backlog reached 412M units (+18.4% QoQ) on multi-year renewals.",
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
      ],
    },
    {
      agentId: "AGT-BEAR-02",
      agentName: "Bearish Cash-Flow Skeptic",
      role: "bear",
      stance: "bearish",
      thesis:
        "Deferred billing milestones push near-term cash conversion into next cycle, creating working-capital drag despite headline backlog growth.",
      keyPoints: [
        {
          claimId: "CLM-A17-2B",
          statement:
            "Deferred billing milestones delay cash collection into the subsequent reporting cycle.",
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
      ],
    },
    {
      agentId: "AGT-RISK-03",
      agentName: "Risk & Manipulation Guard",
      role: "risk_skeptic",
      stance: "neutral",
      thesis:
        "Quarantined social rumor claiming sovereign contract loss lacks any corroboration in pre-T filings; downside tail risk is operational timing rather than solvency.",
      keyPoints: [
        {
          claimId: "CLM-A17-3R",
          statement:
            "Channel #882 default rumor failed multi-source check and was stripped from consensus weighting.",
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
      ],
    },
    {
      agentId: "AGT-MACRO-04",
      agentName: "Supply-Chain & Ops Analyst",
      role: "macro_analyst",
      stance: "bullish",
      thesis:
        "Accelerator rack lead times compressing from 14 weeks to 9 weeks unlocks faster deployment velocity over the next two quarters.",
      keyPoints: [
        {
          claimId: "CLM-A17-2M",
          statement:
            "Custom accelerator lead times narrowed by 5 weeks late in Q3.",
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
      ],
    },
  ],
  B04: [
    {
      agentId: "AGT-BULL-01",
      agentName: "Bullish Growth Analyst",
      role: "bull",
      stance: "bullish",
      thesis:
        "Packaging fab utilization jumping to 84% alongside a 14-day drop in distributor inventory signals an active industrial restocking cycle.",
      keyPoints: [
        {
          claimId: "CLM-B04-1",
          statement:
            "Fab utilization rose from 76% to 84% while channel inventory fell from 68 to 54 days.",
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
    },
    {
      agentId: "AGT-BEAR-02",
      agentName: "Bearish Margin Skeptic",
      role: "bear",
      stance: "neutral",
      thesis:
        "While utilization improved, 54 days of channel inventory remains above historical trough levels, limiting immediate spot-price upside.",
      keyPoints: [],
    },
    {
      agentId: "AGT-RISK-03",
      agentName: "Risk & Manipulation Guard",
      role: "risk_skeptic",
      stance: "neutral",
      thesis:
        "Zero manipulation flags detected in pre-T disclosures; position sizing remains governed by standard semiconductor sector concentration caps.",
      keyPoints: [],
    },
  ],
  C92: [
    {
      agentId: "AGT-BULL-01",
      agentName: "Yield & Pricing Analyst",
      role: "bull",
      stance: "neutral",
      thesis:
        "Contracted fuel-surcharge adjustments (+4.8%) cushioned nearly 80% of the sequential corridor volume dip.",
      keyPoints: [],
    },
    {
      agentId: "AGT-BEAR-02",
      agentName: "Bearish Volume Skeptic",
      role: "bear",
      stance: "bearish",
      thesis:
        "A 6.1% sequential contraction in cross-border corridor volume reflects persistent port congestion headwinds.",
      keyPoints: [
        {
          claimId: "CLM-C92-1",
          statement:
            "Cross-border volume fell 6.1% sequentially due to port congestion.",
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
    },
    {
      agentId: "AGT-RISK-03",
      agentName: "Risk & Manipulation Guard",
      role: "risk_skeptic",
      stance: "bearish",
      thesis:
        "Port congestion duration is unquantified in pre-T filings; defensive position trimming recommended until throughput normalizes.",
      keyPoints: [],
    },
  ],
};

export const MOCK_JUDGE_BY_TICKER: Record<string, JudgeDecision> = {
  A17: {
    judgeAgentId: "JUDGE-SYNTH-01",
    finalStance: "bullish",
    summary:
      "Constructive Bullish Consensus (Medium-High Conviction): Verified pre-T filings confirm 18.4% QoQ backlog growth, resilient 71.2% gross margins, and improving 9-week rack lead times. Near-term deferred billing delays cash conversion by one cycle, while uncorroborated social default rumors were rejected.",
    resolvedDisagreements: [
      "Reconciled Bull vs. Bear timing dispute: backlog expansion and faster 9-week delivery outweigh a 1-quarter deferred billing lag.",
      "Rejected unverified Channel #882 contract-loss rumor due to zero corroborating pre-T filing evidence.",
    ],
    citations: [
      {
        citationId: "CIT-A17-1",
        docId: "DOC-A17-01",
        passageId: "P-4.2.1",
        excerpt:
          "Recurring enterprise subscription backlog rose 18.4% quarter-over-quarter to 412M units, driven by multi-year renewals across Tier-1 infrastructure accounts. Gross margin held steady at 71.2%.",
        asOfCutoffT: true,
      },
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
  B04: {
    judgeAgentId: "JUDGE-SYNTH-01",
    finalStance: "bullish",
    summary:
      "Moderately Bullish Consensus: Rising packaging utilization (84%) and falling distributor inventory days (68 → 54) confirm early restocking momentum, tempered by normal mid-cycle pricing discipline.",
    resolvedDisagreements: [
      "Balanced capacity inflection against remaining 54-day channel inventory buffer.",
    ],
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
  C92: {
    judgeAgentId: "JUDGE-SYNTH-01",
    finalStance: "bearish",
    summary:
      "Cautious Bearish Consensus: Fuel surcharges (+4.8%) partially cushioned yields, but the 6.1% sequential volume contraction from port congestion warrants defensive risk sizing.",
    resolvedDisagreements: [
      "Prioritized physical corridor volume contraction (-6.1%) over temporary surcharge yield offsets.",
    ],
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
};
