import { useEffect, useState } from "react";
import { GlobalGuardrailsBanner } from "./components/GlobalGuardrailsBanner";
import { CompanyResearchPanel } from "./components/CompanyResearchPanel";
import {
  SourceCitationDrawer,
  type DrawerCitationContext,
} from "./components/SourceCitationDrawer";
import { deskApi } from "./api/deskApi";
import {
  ANONYMISED_COMPANIES,
  MOCK_CLAIMS_BY_TICKER,
  MOCK_FEED_BY_TICKER,
} from "./data/mockResearchDesk";
import type { DeskFeedItem } from "../../shared/types/research";

export function App() {
  const [providers, setProviders] = useState<string[]>([]);
  const [selectedTicker, setSelectedTicker] = useState<string>(
    ANONYMISED_COMPANIES[0].ticker
  );
  const [feedItems, setFeedItems] = useState<DeskFeedItem[]>(
    MOCK_FEED_BY_TICKER[ANONYMISED_COMPANIES[0].ticker] || []
  );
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
    const fallbackFeed = MOCK_FEED_BY_TICKER[selectedTicker] || [];
    setFeedItems(fallbackFeed);

    deskApi
      .getFeed(selectedTicker)
      .then((items) => {
        if (!cancelled && items.length > 0) {
          setFeedItems(items);
        }
      })
      .catch(() => {
        // Keep anonymised fallback feed when backend API is offline
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTicker]);

  const activeClaims = MOCK_CLAIMS_BY_TICKER[selectedTicker] || [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <GlobalGuardrailsBanner activeProviders={providers} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 space-y-6">
        <CompanyResearchPanel
          companies={ANONYMISED_COMPANIES}
          selectedTicker={selectedTicker}
          onSelectTicker={setSelectedTicker}
          claims={activeClaims}
          feedItems={feedItems}
          onOpenCitation={setActiveCitation}
        />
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
