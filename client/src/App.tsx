import { useEffect, useState } from "react";
import { GlobalGuardrailsBanner } from "./components/GlobalGuardrailsBanner";
import { CompanyResearchPanel } from "./components/CompanyResearchPanel";
import { MultiAgentDebatePanel } from "./components/MultiAgentDebatePanel";
import {
  SourceCitationDrawer,
  type DrawerCitationContext,
} from "./components/SourceCitationDrawer";
import { deskApi } from "./api/deskApi";
import {
  ANONYMISED_COMPANIES,
  MOCK_CLAIMS_BY_TICKER,
  MOCK_DEBATE_BY_TICKER,
  MOCK_FEED_BY_TICKER,
  MOCK_JUDGE_BY_TICKER,
} from "./data/mockResearchDesk";
import type { FeedItem, ResearchDeskReport } from "../../shared/types/research";

export function App() {
  const [providers, setProviders] = useState<string[]>([]);
  const [selectedTicker, setSelectedTicker] = useState<string>(
    ANONYMISED_COMPANIES[0].ticker
  );
  const [feedItems, setFeedItems] = useState<FeedItem[]>(
    MOCK_FEED_BY_TICKER[ANONYMISED_COMPANIES[0].ticker] || []
  );
  const [liveReport, setLiveReport] = useState<ResearchDeskReport | null>(null);
  const [activeCitation, setActiveCitation] =
    useState<DrawerCitationContext | null>(null);

  useEffect(() => {
    deskApi
      .getAiHealth()
      .then((res) => setProviders(res.activeProviders))
      .catch(() => setProviders([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFeedItems(MOCK_FEED_BY_TICKER[selectedTicker] || []);
    setLiveReport(null);

    deskApi
      .getFeed(selectedTicker)
      .then((items) => {
        if (!cancelled && items.length > 0) setFeedItems(items);
      })
      .catch(() => {});

    deskApi
      .getLatestAnalysis(selectedTicker)
      .then((report) => {
        if (!cancelled && report) setLiveReport(report);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [selectedTicker]);

  const currentCompany =
    ANONYMISED_COMPANIES.find((c) => c.ticker === selectedTicker) ||
    ANONYMISED_COMPANIES[0];

  const activeClaims =
    liveReport?.researchedClaims || MOCK_CLAIMS_BY_TICKER[selectedTicker] || [];
  const activeDebate =
    liveReport?.debateArguments || MOCK_DEBATE_BY_TICKER[selectedTicker] || [];
  const activeJudge =
    liveReport?.judgeDecision || MOCK_JUDGE_BY_TICKER[selectedTicker];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <GlobalGuardrailsBanner
        cutoffLabel={liveReport?.cutoffLabel}
        activeProviders={providers}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 space-y-8">
        <CompanyResearchPanel
          companies={ANONYMISED_COMPANIES}
          selectedTicker={selectedTicker}
          onSelectTicker={setSelectedTicker}
          claims={activeClaims}
          feedItems={feedItems}
          onOpenCitation={setActiveCitation}
        />

        {activeJudge && (
          <MultiAgentDebatePanel
            companyLabel={currentCompany.companyLabel}
            debateArguments={activeDebate}
            judgeDecision={activeJudge}
            onOpenCitation={setActiveCitation}
          />
        )}
      </main>

      <SourceCitationDrawer
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />

      <footer className="border-t border-slate-800/80 bg-slate-900/60 px-4 py-3 text-center text-xs text-slate-400">
        Educational &amp; research simulation only. Paper trading only — no
        financial advice, real capital, or guaranteed outcomes.
      </footer>
    </div>
  );
}

export default App;
