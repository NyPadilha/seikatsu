import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, CircleDot, DollarSign, FileUp } from "lucide-react";
import AllocTable from "../../components/investments/AllocTable";
import BrokerageNoteModal from "../../components/investments/BrokerageNoteModal";
import PieCard from "../../components/investments/PieCard";
import { getActiveAccounts } from "../../services/db/finance";
import {
	getAllAssets,
	getAllCrypto,
	getAllFixedIncome,
	getAllPapers,
} from "../../services/db/investments";
import {
	CATEGORIES,
	fetchPrices,
	getBrapiToken,
	getTargets,
	saveTargets,
} from "../../services/investmentsHelper";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import {
	assetValue,
	isCryptoAsset,
	portfolioTotals,
} from "../../services/portfolio";
import { COPY } from "../../services/copy";
import type {
	Account,
	AllocRow,
	AssetWithPaper,
	CryptoAsset,
	FixedIncomeAsset,
	Paper,
	PieData,
} from "../../types/IFinance";

const today = new Date();

const FIXED_TYPES = ["Post-Fixed", "Inflation-Linked", "Prefixed"] as const;

const TERMS = [
	{
		key: "short",
		title: "Short Term",
		subtitle: "Fixed income maturing in less than 1 year",
	},
	{
		key: "medium",
		title: "Medium Term",
		subtitle: "Fixed income maturing in 1 to 5 years",
	},
	{
		key: "long",
		title: "Long Term",
		subtitle: "Variable assets, crypto and 5y+ fixed income",
	},
] as const;

type TermKey = (typeof TERMS)[number]["key"];

interface TermPlan {
	current: number;
	ideal: number;
	put: number;
}

const daysUntil = (dateStr: string) => {
	const t = new Date(`${dateStr}T00:00:00`);
	return Math.ceil((t.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const classifyFixed = (
	asset: FixedIncomeAsset,
): "Post-Fixed" | "Inflation-Linked" | "Prefixed" => {
	const idx = asset.indexer.toLowerCase();
	if (idx.includes("ipca") || idx.includes("igpm") || idx.includes("igp"))
		return "Inflation-Linked";
	if (idx.includes("prefixado") || idx.includes("pre")) return "Prefixed";
	return "Post-Fixed"; // CDI, SELIC, etc.
};

const bucketOf = (a: AssetWithPaper): string =>
	isCryptoAsset(a) ? "Crypto" : a.category;

// Splits `amount` over the positive gaps, in proportion to each gap. Cash only
// buys: a line above its target gets nothing instead of being sold.
const splitCash = (gaps: number[], amount: number): number[] => {
	const need = gaps.reduce((s, g) => s + Math.max(g, 0), 0);
	if (need <= 0 || amount <= 0) return gaps.map(() => 0);
	const share = Math.min(1, amount / need);
	return gaps.map((g) => Math.max(g, 0) * share);
};

const Portfolio: React.FC = () => {
	const copy = COPY.investments;
	const [assets, setAssets] = useState<AssetWithPaper[]>([]);
	const [fixedIncome, setFixedIncome] = useState<FixedIncomeAsset[]>([]);
	const [crypto, setCrypto] = useState<CryptoAsset[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [targets, setTargets] = useState<Record<string, number>>(getTargets());
	const [loading, setLoading] = useState(true);
	const [investmentAccounts, setInvestmentAccounts] = useState<Account[]>([]);
	const [usdBrl, setUsdBrl] = useState<string | null>(null);
	// the paper list, loaded when the note popup opens (null: closed)
	const [notePapers, setNotePapers] = useState<Paper[] | null>(null);

	const fetchAll = useCallback(async () => {
		setLoading(true);
		const [a, fi, cr, accs] = await Promise.all([
			getAllAssets(),
			getAllFixedIncome(),
			getAllCrypto(),
			getActiveAccounts(),
		]);
		setAssets(a);
		setFixedIncome(fi);
		setCrypto(cr);
		setInvestmentAccounts(accs.filter((acc) => acc.type === "investment"));

		// fetch live prices
		if (a.length > 0 && getBrapiToken()) {
			const tickers = a.map((x) => x.ticker);
			const pm = await fetchPrices(tickers);
			setPrices(pm);
		}
		setLoading(false);
	}, []);

	useEffect(() => {
		fetchAll();
		fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL")
			.then((r) => r.json())
			.then((d) => {
				const rate = Number(d.USDBRL?.bid ?? 0);
				if (rate > 0) setUsdBrl(rate.toFixed(2).replace(".", ","));
			})
			.catch(() => setUsdBrl(null));
	}, [fetchAll]);

	const openNote = async () => setNotePapers(await getAllPapers());

	const handleTargetChange = (tableKey: string, label: string, val: number) => {
		const key = `${tableKey}::${label}`;
		const next = { ...targets, [key]: val };
		setTargets(next);
		saveTargets(next);
	};

	const getTarget = (tableKey: string, label: string) =>
		targets[`${tableKey}::${label}`] ?? 0;

	// ── asset values ──
	const worth = (a: AssetWithPaper) => assetValue(a, prices);

	// the app's one portfolio value: live prices, plus the broker cash, which
	// the term targets below split up
	const totals = useMemo(
		() =>
			portfolioTotals(assets, fixedIncome, crypto, investmentAccounts, prices),
		[assets, fixedIncome, crypto, investmentAccounts, prices],
	);
	const { cash } = totals;

	// ── what each term holds today, by table row ──
	const termValues = useMemo((): Record<TermKey, Record<string, number>> => {
		const out: Record<TermKey, Record<string, number>> = {
			short: { "Post-Fixed": 0, "Inflation-Linked": 0, "Prefixed": 0 },
			medium: { "Post-Fixed": 0, "Inflation-Linked": 0, "Prefixed": 0 },
			long: {},
		};
		for (const cat of CATEGORIES) out.long[cat] = 0;
		out.long.Crypto = 0;
		for (const a of assets) {
			out.long[bucketOf(a)] = (out.long[bucketOf(a)] ?? 0) + worth(a);
		}
		for (const c of crypto) out.long.Crypto += c.total_paid_cents;
		for (const f of fixedIncome) {
			const d = daysUntil(f.maturity);
			// 5+ years is retirement money: it lives in the long-term table
			const term: TermKey = d < 365 ? "short" : d < 365 * 5 ? "medium" : "long";
			const cls = classifyFixed(f);
			out[term][cls] = (out[term][cls] ?? 0) + f.net_cents;
		}
		return out;
	}, [assets, crypto, fixedIncome, prices]);

	const termLabels = (key: TermKey): string[] =>
		key === "long"
			? [
					...CATEGORIES,
					"Crypto",
					...FIXED_TYPES.filter((ft) => (termValues.long[ft] ?? 0) > 0),
				]
			: [...FIXED_TYPES];

	// ── term targets: each term's share of everything, cash included ──
	const termPct = (key: TermKey) => getTarget("term", key);
	const termPctSum = TERMS.reduce((s, t) => s + termPct(t.key), 0);
	const termState =
		termPctSum > 100 ? "over" : termPctSum === 100 ? "ok" : "under";

	const plan = useMemo((): Record<TermKey, TermPlan> => {
		const current = TERMS.map((t) =>
			Object.values(termValues[t.key]).reduce((s, v) => s + v, 0),
		);
		const whole = current.reduce((s, v) => s + v, 0) + cash;
		const ideal = TERMS.map((t) => (termPct(t.key) / 100) * whole);
		// with no term targets yet the cash has nowhere to go
		const put =
			termPctSum > 0
				? splitCash(
						ideal.map((v, i) => v - current[i]),
						cash,
					)
				: TERMS.map(() => 0);
		return {
			short: { current: current[0], ideal: ideal[0], put: put[0] },
			medium: { current: current[1], ideal: ideal[1], put: put[1] },
			long: { current: current[2], ideal: ideal[2], put: put[2] },
		};
	}, [termValues, cash, targets]);

	// rows aim at what the term will hold once its share of the cash is in
	const rowsFor = (key: TermKey): AllocRow[] => {
		const { current, put } = plan[key];
		const base = current + put;
		const rows = termLabels(key).map((label) => {
			const value = termValues[key][label] ?? 0;
			const targetPct = getTarget(key, label);
			const idealValue = (targetPct / 100) * base;
			const diff = idealValue - value;
			return {
				label,
				value,
				targetPct,
				actualPct: current > 0 ? (value / current) * 100 : 0,
				idealValue,
				diff,
				diffPct: idealValue > 0 ? (diff / idealValue) * 100 : 0,
				put: 0,
			};
		});
		const puts = splitCash(
			rows.map((r) => r.diff),
			put,
		);
		return rows.map((r, i) => ({ ...r, put: puts[i] }));
	};

	// ── pie data ──
	const walletPie: PieData[] = [
		{ name: "Fixed Income", value: totals.fixed },
		{ name: "Variable Assets", value: totals.variable },
		{ name: "Crypto", value: totals.crypto },
	].filter((d) => d.value > 0);

	const assetAllocPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			groups[bucketOf(a)] = (groups[bucketOf(a)] ?? 0) + worth(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const brStocksPie: PieData[] = useMemo(
		() =>
			assets
				.filter((a) => bucketOf(a) === "BR Stocks")
				.map((a) => ({ name: a.ticker, value: worth(a) })),
		[assets, prices],
	);

	const sectorPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			const k = a.sector || "Other";
			groups[k] = (groups[k] ?? 0) + worth(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const subCatPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			const k = a.sub_category || a.sector || "Other";
			groups[k] = (groups[k] ?? 0) + worth(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const cryptoPie: PieData[] = useMemo(
		() => [
			...crypto.map((c) => ({ name: c.symbol, value: c.total_paid_cents })),
			...assets
				.filter(isCryptoAsset)
				.map((a) => ({ name: a.ticker, value: worth(a) })),
		],
		[crypto, assets, prices],
	);

	return (
		<main id="investments-v2">
		{notePapers && (
			<BrokerageNoteModal
				papers={notePapers}
				accounts={investmentAccounts}
				onImport={fetchAll}
				onClose={() => setNotePapers(null)}
			/>
		)}
		<div className="iv-content">
		{/* ── actions + portfolio totals ── */}
		<div className="iv-top">
		<div className="iv-nav">
			<button type="button" onClick={openNote}>
				<FileUp size={12} />
				Upload Note
			</button>
			<span className={`iv-rate${usdBrl ? "" : " is-off"}`}>
				<DollarSign size={12} />
				USD / BRL: <strong>{usdBrl ? `R$ ${usdBrl}` : "unavailable"}</strong>
			</span>
		</div>

					<div className="iv-totals">
						<div>
							<span>Fixed Income</span>
							<strong>{fmtBrl(totals.fixed)}</strong>
						</div>
						<div>
							<span>Variable Assets</span>
							<strong>{fmtBrl(totals.variable)}</strong>
						</div>
						<div>
							<span>Crypto</span>
							<strong>{fmtBrl(totals.crypto)}</strong>
						</div>
						<div>
							<span>Cash</span>
							<strong>{fmtBrl(cash)}</strong>
						</div>
						<div className="is-total">
							<span>Total Portfolio</span>
							<strong>{fmtBrl(totals.total)}</strong>
						</div>
					</div>
				</div>

				{/* ── term targets ── */}
				<section className="iv-card iv-terms">
					<h2>{copy.termsTitle}</h2>
					{TERMS.map((t) => (
						<label key={t.key}>
							<span>{t.title}</span>
							<input
								type="number"
								value={termPct(t.key)}
								min={0}
								max={100}
								step={1}
								onChange={(e) =>
									handleTargetChange("term", t.key, Number(e.target.value))
								}
							/>
							<em>%</em>
						</label>
					))}
					<span className={`iv-badge is-${termState}`}>
						{termPctSum}%{" "}
						{termState === "ok" ? (
							<Check size={11} />
						) : termState === "over" ? (
							"⚠"
						) : null}
					</span>
					<p>
						{termPctSum > 0 ? (
							<>
								{copy.cashToInvest}
								<strong>{fmtBrl(cash)}</strong>
							</>
						) : (
							copy.termsHint
						)}
					</p>
				</section>

				{loading && (
					<div className="iv-loading">Loading portfolio data...</div>
				)}

				{!loading && (
					<>
						{/* ── allocation tables ── */}
						{TERMS.map((t) => (
							<AllocTable
								key={t.key}
								title={t.title}
								subtitle={t.subtitle}
								rows={rowsFor(t.key)}
								total={plan[t.key].current}
								term={
									termPctSum > 0
										? { pct: termPct(t.key), ...plan[t.key] }
										: undefined
								}
								tableKey={t.key}
								onTargetChange={handleTargetChange}
							/>
						))}

						{/* ── pie charts ── */}
						<h2 className="iv-charts-title">
							<CircleDot size={15} />
							{copy.chartsTitle}
						</h2>
						<div className="iv-pies">
							<PieCard title="Wallet" caption="Broad Classes" data={walletPie} />
							<PieCard
								title="Assets Allocation"
								caption="Equities & Risk"
								data={assetAllocPie}
							/>
							<PieCard
								title="Brazil Stocks"
								caption={`${brStocksPie.length} Holdings`}
								data={brStocksPie}
							/>
							<PieCard
								title="Variable Income / Sector"
								caption="Sector Exposure"
								data={sectorPie}
							/>
							<PieCard
								title="Variable Income / Sub Category"
								caption="Granular Asset Class"
								data={subCatPie}
							/>
							<PieCard
								title="Crypto"
								caption="Digital Store of Value"
								data={cryptoPie}
							/>
						</div>
					</>
				)}
			</div>
		</main>
	);
};

export default Portfolio;
