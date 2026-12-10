import { useCallback, useEffect, useState, type FormEvent } from "react";
import { deskApi } from "../../api/deskApi";
import type { PaperPortfolio, StressTestResult } from "../../../../shared/types/research";

export function PaperPortfolioPanel() {
  const [portfolio, setPortfolio] = useState<PaperPortfolio | null>(null);
  const [stress, setStress] = useState<StressTestResult | null>(null);
  const [symbol, setSymbol] = useState("RELIANCE");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [quantity, setQuantity] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setPortfolio(await deskApi.getPortfolio());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load paper portfolio.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const trade = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await deskApi.createPaperTrade({ symbol, side, quantity: Number(quantity) });
      setPortfolio(result.portfolio);
      setStress(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Paper trade was rejected.");
    } finally {
      setBusy(false);
    }
  };

  const runStress = async () => {
    setBusy(true);
    setError("");
    try {
      setStress(await deskApi.stressTest({ scenario: "Broad market falls 10%", shockPercent: -0.1 }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not run stress test.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Paper portfolio" className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Paper portfolio</h2>
          <p className="mt-1 text-xs text-slate-400">Simulated orders only. No broker or real-money trading.</p>
        </div>
        <button type="button" onClick={runStress} disabled={busy} className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-medium text-white disabled:opacity-50">
          Run 10% market-drop stress test
        </button>
      </div>

      {portfolio && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total value", portfolio.totalValue],
            ["Cash", portfolio.cash],
            ["Invested", portfolio.marketValue],
            ["Drawdown", portfolio.drawdown * 100],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-xs text-slate-400">{label}{label === "Drawdown" ? "" : " (INR)"}</p>
              <p className="mt-1 text-lg font-semibold text-white">{label === "Drawdown" ? `${Number(value).toFixed(2)}%` : `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={trade} className="grid gap-3 sm:grid-cols-4">
        <label className="text-xs text-slate-300">NSE symbol
          <input required value={symbol} onChange={(event) => setSymbol(event.target.value.toUpperCase())} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
        </label>
        <label className="text-xs text-slate-300">Side
          <select value={side} onChange={(event) => setSide(event.target.value as "buy" | "sell")} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
            <option value="buy">Buy</option><option value="sell">Sell</option>
          </select>
        </label>
        <label className="text-xs text-slate-300">Quantity
          <input required min="1" step="1" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
        </label>
        <button type="submit" disabled={busy} className="self-end rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">
          {busy ? "Working…" : "Place paper trade"}
        </button>
      </form>

      {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/30 p-3 text-sm text-rose-200">{error}</p>}
      {stress && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 text-sm text-amber-100">After a 10% market drop: estimated portfolio value ₹{stress.portfolioValueAfter.toLocaleString("en-IN", { maximumFractionDigits: 2 })}; change ₹{stress.loss.toLocaleString("en-IN", { maximumFractionDigits: 2 })} ({(stress.lossPercent * 100).toFixed(2)}%).</p>}

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
        <span>Position cap: {((portfolio?.limits.maxPositionWeight ?? 0.2) * 100).toFixed(0)}%</span>
        <span>Sector cap: {((portfolio?.limits.maxSectorWeight ?? 0.4) * 100).toFixed(0)}%</span>
        <span>Drawdown limit: {((portfolio?.limits.maxDrawdown ?? 0.2) * 100).toFixed(0)}%</span>
        {portfolio && <span className={portfolio.riskStatus === "within_limits" ? "text-emerald-300" : "text-amber-300"}>Risk: {portfolio.riskStatus.replaceAll("_", " ")}</span>}
      </div>

      {portfolio && <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-400"><tr><th className="py-2">Symbol</th><th>Sector</th><th>Qty</th><th>Last</th><th>Market value</th><th>Weight</th></tr></thead>
          <tbody>{portfolio.positions.map((position) => <tr key={position.symbol} className="border-t border-slate-800 text-slate-200"><td className="py-2 font-mono">{position.symbol}</td><td>{position.sector}</td><td>{position.quantity}</td><td>₹{position.lastPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td><td>₹{position.marketValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td><td>{(position.weight * 100).toFixed(1)}%</td></tr>)}</tbody>
        </table>
        {portfolio.positions.length === 0 && <p className="py-3 text-xs text-slate-500">No paper positions yet.</p>}
      </div>}
    </section>
  );
}
