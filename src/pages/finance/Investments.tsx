import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleDot, SlidersHorizontal, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import AllocTable from "../../components/investments/AllocTable";
import PieCard from "../../components/investments/PieCard";
import { getActiveAccounts } from "../../services/db/finance";
import {
	getAllAssets,
	getAllCrypto,
	getAllFixedIncome,
} from "../../services/db/investments";
import {
	CATEGORIES,
	fetchPrices,
	getBrapiToken,
	getTargets,
	saveTargets,
} from "../../services/investmentsHelper";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import { COPY } from "../../services/copy";
import type {
	Account,
	AllocRow,
	AssetWithPaper,
	CryptoAsset,
	FixedIncomeAsset,
	PieData,
} from "../../types/IFinance";

const today = new Date();

const FIXED_TYPES = ["Post-Fixed", "Inflation-Linked", "Prefixed"] as const;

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

// ETFs/papers whose sector is crypto (e.g. BTC ETFs) count as Crypto, not as their paper category
const isCryptoAsset = (a: AssetWithPaper) =>
	(a.sector ?? "").toLowerCase().startsWith("crypto");
const bucketOf = (a: AssetWithPaper): string =>
	isCryptoAsset(a) ? "Crypto" : a.category;

const Investments: React.FC = () => {
	const copy = COPY.investments;
	const [assets, setAssets] = useState<AssetWithPaper[]>([]);
	const [fixedIncome, setFixedIncome] = useState<FixedIncomeAsset[]>([]);
	const [crypto, setCrypto] = useState<CryptoAsset[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [targets, setTargets] = useState<Record<string, number>>(getTargets());
	const [loading, setLoading] = useState(true);
	const [investmentAccounts, setInvestmentAccounts] = useState<Account[]>([]);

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
	}, [fetchAll]);

	const handleTargetChange = (tableKey: string, label: string, val: number) => {
		const key = `${tableKey}::${label}`;
		const next = { ...targets, [key]: val };
		setTargets(next);
		saveTargets(next);
	};

	const getTarget = (tableKey: string, label: string) =>
		targets[`${tableKey}::${label}`] ?? 0;

	// ── asset values ──
	const assetValue = (a: AssetWithPaper) =>
		(prices[a.ticker] ?? a.avg_price_cents) * a.quantity;

	const totalVariable = useMemo(
		() =>
			assets
				.filter((a) => !isCryptoAsset(a))
				.reduce((s, a) => s + assetValue(a), 0),
		[assets, prices],
	);

	const totalFixed = useMemo(
		() => fixedIncome.reduce((s, f) => s + f.net_cents, 0),
		[fixedIncome],
	);

	const totalCrypto = useMemo(
		() =>
			crypto.reduce((s, c) => s + c.total_paid_cents, 0) +
			assets.filter(isCryptoAsset).reduce((s, a) => s + assetValue(a), 0),
		[crypto, assets, prices],
	);

	const totalAll = totalVariable + totalFixed + totalCrypto;

	// ── fixed income classification ──
	const shortTermFixed = useMemo(
		() => fixedIncome.filter((f) => daysUntil(f.maturity) < 365),
		[fixedIncome],
	);
	const mediumTermFixed = useMemo(
		() =>
			fixedIncome.filter((f) => {
				const d = daysUntil(f.maturity);
				return d >= 365 && d < 365 * 5;
			}),
		[fixedIncome],
	);
	// 5+ years is retirement money: it lives in the long-term table
	const longTermFixed = useMemo(
		() => fixedIncome.filter((f) => daysUntil(f.maturity) >= 365 * 5),
		[fixedIncome],
	);
	const longFixedTotal = useMemo(
		() => longTermFixed.reduce((s, f) => s + f.net_cents, 0),
		[longTermFixed],
	);

	const buildFixedRows = (
		list: FixedIncomeAsset[],
		tableKey: string,
	): AllocRow[] => {
		const groups: Record<string, number> = { "Post-Fixed": 0, "Inflation-Linked": 0, "Prefixed": 0 };
		for (const f of list) {
			const cls = classifyFixed(f);
			groups[cls] = (groups[cls] ?? 0) + f.net_cents;
		}
		const total = Object.values(groups).reduce((s, v) => s + v, 0);
		return FIXED_TYPES.map((label) => {
			const value = groups[label] ?? 0;
			const tgt = getTarget(tableKey, label);
			const idealValue = (tgt / 100) * total;
			const actualPct = total > 0 ? (value / total) * 100 : 0;
			const diff = idealValue - value;
			const diffPct = idealValue > 0 ? (diff / idealValue) * 100 : 0;
			return { label, value, targetPct: tgt, actualPct, idealValue, diff, diffPct };
		});
	};

	const cashInAccounts = useMemo(
		() => investmentAccounts.reduce((s, a) => s + Math.max(a.balance_cents, 0), 0),
		[investmentAccounts],
	);

	const buildLongRows = (tableKey: string): AllocRow[] => {
		const groups: Record<string, number> = {};
		// seed all known categories with 0
		for (const cat of CATEGORIES) groups[cat] = 0;
		groups.Crypto = 0;
		// fill actual values
		for (const a of assets) {
			const v = assetValue(a);
			groups[bucketOf(a)] = (groups[bucketOf(a)] ?? 0) + v;
		}
		for (const c of crypto) {
			groups.Crypto = (groups.Crypto ?? 0) + c.total_paid_cents;
		}
		if (cashInAccounts > 0) {
			groups.Cash = cashInAccounts;
		}
		for (const f of longTermFixed) {
			const cls = classifyFixed(f);
			groups[cls] = (groups[cls] ?? 0) + f.net_cents;
		}
		const total = Object.values(groups).reduce((s, v) => s + v, 0);
		const labels = [
			...CATEGORIES,
			"Crypto",
			...(cashInAccounts > 0 ? ["Cash"] : []),
			...FIXED_TYPES.filter((ft) => (groups[ft] ?? 0) > 0),
		];
		return labels.map((label) => {
			const value = groups[label] ?? 0;
			const tgt = getTarget(tableKey, label);
			const idealValue = (tgt / 100) * total;
			const actualPct = total > 0 ? (value / total) * 100 : 0;
			const diff = idealValue - value;
			const diffPct = idealValue > 0 ? (diff / idealValue) * 100 : 0;
			return { label, value, targetPct: tgt, actualPct, idealValue, diff, diffPct };
		});
	};

	const shortRows = useMemo(
		() => buildFixedRows(shortTermFixed, "short"),
		[shortTermFixed, targets],
	);
	const shortTotal = useMemo(
		() => shortTermFixed.reduce((s, f) => s + f.net_cents, 0),
		[shortTermFixed],
	);

	const medRows = useMemo(
		() => buildFixedRows(mediumTermFixed, "medium"),
		[mediumTermFixed, targets],
	);
	const medTotal = useMemo(
		() => mediumTermFixed.reduce((s, f) => s + f.net_cents, 0),
		[mediumTermFixed],
	);

	const longRows = useMemo(
		() => buildLongRows("long"),
		[assets, crypto, targets, prices, cashInAccounts, longTermFixed],
	);
	const longTotal = useMemo(
		() => totalVariable + totalCrypto + cashInAccounts + longFixedTotal,
		[totalVariable, totalCrypto, cashInAccounts, longFixedTotal],
	);

	// ── global total ──
	const globalTotal = shortTotal + medTotal + longTotal;

	// ── auxiliar table ──
	// Combined: all variable asset categories (no Cash) + all 3 fixed income types
	const auxTotal = (longTotal - cashInAccounts) + shortTotal + medTotal;
	const auxRows = useMemo((): AllocRow[] => {
		// variable rows: BR Stocks, US Stocks, FIIs, Crypto
		const varGroups: Record<string, number> = { "BR Stocks": 0, "US Stocks": 0, "FIIs": 0, "Crypto": 0 };
		for (const a of assets) {
			const bucket = bucketOf(a);
			if (bucket in varGroups) {
				varGroups[bucket] += assetValue(a);
			}
		}
		for (const c of crypto) {
			varGroups.Crypto += c.total_paid_cents;
		}
		// fixed income rows: merge short + medium by type
		const fixedGroups: Record<string, number> = { "Post-Fixed": 0, "Inflation-Linked": 0, "Prefixed": 0 };
		for (const f of fixedIncome) {
			const cls = classifyFixed(f);
			fixedGroups[cls] = (fixedGroups[cls] ?? 0) + f.net_cents;
		}
		const allLabels = ["BR Stocks", "US Stocks", "FIIs", "Crypto", ...FIXED_TYPES];
		const total = auxTotal;
		return allLabels.map((label) => {
			const value = (varGroups[label] ?? fixedGroups[label]) ?? 0;
			const tgt = getTarget("aux", label);
			const idealValue = (tgt / 100) * total;
			const actualPct = total > 0 ? (value / total) * 100 : 0;
			const diff = idealValue - value;
			const diffPct = idealValue > 0 ? (diff / idealValue) * 100 : 0;
			return { label, value, targetPct: tgt, actualPct, idealValue, diff, diffPct };
		});
	}, [assets, crypto, fixedIncome, targets, prices, auxTotal]);

	// ── pie data ──
	const walletPie: PieData[] = [
		{ name: "Fixed Income", value: totalFixed },
		{ name: "Variable Assets", value: totalVariable },
		{ name: "Crypto", value: totalCrypto },
	].filter((d) => d.value > 0);

	const assetAllocPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			groups[bucketOf(a)] = (groups[bucketOf(a)] ?? 0) + assetValue(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const brStocksPie: PieData[] = useMemo(
		() =>
			assets
				.filter((a) => bucketOf(a) === "BR Stocks")
				.map((a) => ({ name: a.ticker, value: assetValue(a) })),
		[assets, prices],
	);

	const sectorPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			const k = a.sector || "Other";
			groups[k] = (groups[k] ?? 0) + assetValue(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const subCatPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			const k = a.sub_category || a.sector || "Other";
			groups[k] = (groups[k] ?? 0) + assetValue(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const cryptoPie: PieData[] = useMemo(
		() => [
			...crypto.map((c) => ({ name: c.symbol, value: c.total_paid_cents })),
			...assets
				.filter(isCryptoAsset)
				.map((a) => ({ name: a.ticker, value: assetValue(a) })),
		],
		[crypto, assets, prices],
	);

	return (
		<main id="investments-v2">
			<div className="iv-content">
				{/* ── nav + portfolio totals ── */}
				<div className="iv-top">
					<div className="iv-nav">
						<Link to="/assets">
							<Wallet size={12} />
							Assets
						</Link>
						<Link to="/first-allocation">
							<SlidersHorizontal size={12} />
							First Allocation
						</Link>
					</div>

					<div className="iv-totals">
						<div>
							<span>Fixed Income</span>
							<strong>{fmtBrl(totalFixed)}</strong>
						</div>
						<div>
							<span>Variable Assets</span>
							<strong>{fmtBrl(totalVariable)}</strong>
						</div>
						<div>
							<span>Crypto</span>
							<strong>{fmtBrl(totalCrypto)}</strong>
						</div>
						<div className="is-total">
							<span>Total Portfolio</span>
							<strong>{fmtBrl(totalAll)}</strong>
						</div>
					</div>
				</div>

				{loading && (
					<div className="iv-loading">Loading portfolio data...</div>
				)}

				{!loading && (
					<>
						{/* ── allocation tables ── */}
						<AllocTable
							title="Short Term"
							subtitle="Fixed income maturing in less than 1 year"
							rows={shortRows}
							total={shortTotal}
							tableKey="short"
							onTargetChange={handleTargetChange}
						/>
						<AllocTable
							title="Medium Term"
							subtitle="Fixed income maturing in 1 to 5 years"
							rows={medRows}
							total={medTotal}
							tableKey="medium"
							onTargetChange={handleTargetChange}
						/>
						<AllocTable
							title="Long Term"
							subtitle="Variable assets, crypto, cash and 5y+ fixed income"
							rows={longRows}
							total={longTotal}
							showDiff
							tableKey="long"
							onTargetChange={handleTargetChange}
						/>

						{/* ── global total ── */}
						<div className="iv-card iv-global">
							<span>{copy.globalTotal}</span>
							<strong>{fmtBrl(globalTotal)}</strong>
						</div>

						{/* ── auxiliar rebalancing table ── */}
						<AllocTable
							title="Auxiliar — Rebalancing"
							subtitle="All categories combined (variable assets + fixed income)"
							rows={auxRows}
							total={auxTotal}
							showDiff
							tableKey="aux"
							onTargetChange={handleTargetChange}
						/>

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

export default Investments;
