import { useEffect, useState, type FormEvent } from "react";
import { GlobalGuardrailsBanner } from "./components/GlobalGuardrailsBanner";
import { CompanyResearchPanel } from "./components/CompanyResearchPanel";
import { ForecastOutlookCard } from "./components/ForecastOutlookCard";
import { PaperPortfolioPanel } from "./components/portfolio/PaperPortfolioPanel";
import { SourceCitationDrawer } from "./components/SourceCitationDrawer";
import { deskApi } from "./api/deskApi";
import type {
  FeedItem,
  MarketQuote,
  ResearchRunResponse,
} from "../../shared/types/research";
import type {
  DrawerCitationContext,
  FeedItemView,
  GroundedClaimView,
} from "./types/research-view";

const COMPANIES = [
  { ticker: "RELIANCE", companyLabel: "Reliance Industries", sector: "Energy & Retail" },
  { ticker: "TCS", companyLabel: "Tata Consultancy Services", sector: "Information Technology" },
  { ticker: "HDFCBANK", companyLabel: "HDFC Bank", sector: "Financials" },
] as const;

function toFeedView(item: FeedItem): FeedItemView {
  return {
    id: item.id,
    ticker: item.symbol,
    sourceType: item.tier,
    title: item.title ?? item.source,
    content: item.text,
    docId: item.id,
    passageId: "full text",
    sourceUrl: item.url,
    publishedAt: item.publishedAt,
    verification: item.verification,
  };
}

function toGroundedClaims(run: ResearchRunResponse | null): GroundedClaimView[] {
  const analysis = run?.analysis;
  if (!run || !analysis) return [];
  const docs = new Map(run.evidence.map((doc) => [doc.id, doc]));
  const flaggedIds = new Set(analysis.flags.map((flag) => flag.docId));
  const claims: GroundedClaimView[] = [];

  const addClaim = (text: string, docId: string, quote: string, claimId: string) => {
    const doc = docs.get(docId);
    const verified = Boolean(
      doc && analysis.admittedDocIds.includes(docId) && doc.text.includes(quote)
    );
    claims.push({
      claimId,
      statement: text,
      verified,
      flaggedManipulation: flaggedIds.has(docId),
      citations: doc
        ? [
            {
              citationId: `${run.runId}-${claims.length}`,
              docId,
              passageId: `${docId}:passage`,
              excerpt: quote,
              sourceTitle: doc.title ?? doc.source,
              sourceUrl: doc.url,
              sourceDate: doc.publishedAt,
            },
          ]
        : [],
    });
  };

  for (const view of analysis.views) {
    view.claims.forEach((claim, index) =>
      addClaim(claim.text, claim.citation.docId, claim.citation.quote, `${view.role}-${index + 1}`)
    );
  }
  analysis.forecast.drivers.forEach((claim, index) =>
    addClaim(claim.text, claim.citation.docId, claim.citation.quote, `forecast-${index + 1}`)
  );
  analysis.droppedClaims.forEach((claim, index) =>
    claims.push({
      claimId: `dropped-${index + 1}`,
      statement: claim.text,
      citations: [],
      verified: false,
    })
  );
  return claims;
}

export function App() {
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");
  const [selectedTicker, setSelectedTicker] = useState<string>(COMPANIES[0].ticker);
  const [feedItems, setFeedItems] = useState<FeedItemView[]>([]);
  const [quote, setQuote] = useState<MarketQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [run, setRun] = useState<ResearchRunResponse | null>(null);
  const [researchError, setResearchError] = useState("");
  const [researchBusy, setResearchBusy] = useState(false);
  const [feedError, setFeedError] = useState("");
  const [activeCitation, setActiveCitation] = useState<DrawerCitationContext | null>(null);
  const [source, setSource] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [feedSaving, setFeedSaving] = useState(false);

  useEffect(() => {
    deskApi
      .getHealth()
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setQuoteLoading(true);
    setFeedError("");
    setRun(null);
    setResearchError("");
    Promise.allSettled([deskApi.getQuote(selectedTicker), deskApi.getFeed(selectedTicker)]).then(
      ([quoteResult, feedResult]) => {
        if (cancelled) return;
        if (quoteResult.status === "fulfilled") setQuote(quoteResult.value);
        else setQuote(null);
        if (feedResult.status === "fulfilled") setFeedItems(feedResult.value.map(toFeedView));
        else {
          setFeedItems([]);
          setFeedError(
            feedResult.reason instanceof Error ? feedResult.reason.message : "Could not load evidence feed."
          );
        }
        setQuoteLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [selectedTicker]);

  const handleAddFeedItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedSaving(true);
    setFeedError("");
    try {
      const item = await deskApi.createFeedItem({ symbol: selectedTicker, source, title, text });
      setFeedItems((current) => [toFeedView(item), ...current]);
      setSource("");
      setTitle("");
      setText("");
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : "Could not add the feed item.");
    } finally {
      setFeedSaving(false);
    }
  };

  const handleRunResearch = async () => {
    setResearchBusy(true);
    setResearchError("");
    setRun(null);
    try {
      const accepted = await deskApi.startResearch({
        symbol: selectedTicker,
        horizonDays: 28,
        feedItemIds: feedItems.map((item) => item.id),
      });
      let latest = await deskApi.getResearchRun(accepted.runId);
      setRun(latest);
      for (
        let attempt = 0;
        attempt < 60 && (latest.status === "queued" || latest.status === "running");
        attempt += 1
      ) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
        latest = await deskApi.getResearchRun(accepted.runId);
        setRun(latest);
      }
      if (latest.status === "failed") setResearchError(latest.error ?? "Research run failed.");
      else if (latest.status !== "completed")
        setResearchError("Research is still running. Try refreshing the run shortly.");
    } catch (error) {
      setResearchError(error instanceof Error ? error.message : "Could not start research.");
    } finally {
      setResearchBusy(false);
    }
  };

  const activeCompany =
    COMPANIES.find((company) => company.ticker === selectedTicker) ?? COMPANIES[0];
  const claims = toGroundedClaims(run);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <GlobalGuardrailsBanner apiStatus={apiStatus} />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6">
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-white">Add a feed item</h2>
            <p className="mt-1 text-xs text-slate-400">
              New items are marked unverified and treated as untrusted evidence until analysis checks them.
            </p>
          </div>
          <form onSubmit={handleAddFeedItem} className="grid gap-3 md:grid-cols-2">
            <label className="text-xs text-slate-300">
              Source
              <input
                required
                maxLength={120}
                value={source}
                onChange={(event) => setSource(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                placeholder="News outlet or filing source"
              />
            </label>
            <label className="text-xs text-slate-300">
              Title
              <input
                required
                maxLength={300}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                placeholder="Headline or document title"
              />
            </label>
            <label className="text-xs text-slate-300 md:col-span-2">
              Passage or item text
              <textarea
                required
                maxLength={20000}
                rows={3}
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                placeholder="Paste the evidence to verify"
              />
            </label>
            {feedError && (
              <p role="alert" className="text-sm text-rose-300 md:col-span-2">
                {feedError}
              </p>
            )}
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={feedSaving}
                className="rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {feedSaving ? "Adding…" : `Add to ${selectedTicker} feed`}
              </button>
            </div>
          </form>
        </section>

        <CompanyResearchPanel
          companies={COMPANIES}
          selectedTicker={selectedTicker}
          onSelectTicker={setSelectedTicker}
          claims={claims}
          feedItems={feedItems}
          quote={quote}
          quoteLoading={quoteLoading}
          forecast={run?.analysis?.forecast}
          analysis={run?.analysis}
          researchStatus={researchBusy ? run?.status ?? "queued" : run?.status ?? ""}
          researchError={researchError}
          onRunAnalysis={handleRunResearch}
          onOpenCitation={setActiveCitation}
        />

        <ForecastOutlookCard
          companyLabel={activeCompany.companyLabel}
          forecast={run?.analysis?.forecast}
          onOpenCitation={setActiveCitation}
        />

        <PaperPortfolioPanel />
      </main>

      <SourceCitationDrawer citation={activeCitation} onClose={() => setActiveCitation(null)} />
      <footer className="border-t border-slate-800/80 bg-slate-900/60 px-4 py-3 text-center text-xs text-slate-400">
        Research and education only. Probabilities are estimates, not guarantees. Paper trading only; no brokerage connections.
      </footer>
      <span className="sr-only">Selected company: {activeCompany.companyLabel}</span>
    </div>
  );
}

export default App;
