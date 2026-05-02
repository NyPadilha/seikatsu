import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AllocTable from "../../components/investments/AllocTable";
import PieCard from "../../components/investments/PieCard";
import {
	getAllAssets,
	getAllCrypto,
	getAllFixedIncome,
} from "../../services/db/investments";
import {
	fetchPrices,
	getBrapiToken,
	getTargets,
	saveTargets,
} from "../../services/investmentsHelper";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import type {
	AllocRow,
	AssetWithPaper,
	CryptoAsset,
	FixedIncomeAsset,
	PieData,
} from "../../types/IFinance";

const today = new Date();

const daysUntil = (dateStr: string) => {
	const t = new Date(dateStr + "T00:00:00");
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

const Investments: React.FC = () => {
	const [assets, setAssets] = useState<AssetWithPaper[]>([]);
	const [fixedIncome, setFixedIncome] = useState<FixedIncomeAsset[]>([]);
	const [crypto, setCrypto] = useState<CryptoAsset[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [targets, setTargets] = useState<Record<string, number>>(getTargets());
	const [loading, setLoading] = useState(true);

	const fetchAll = useCallback(async () => {
		setLoading(true);
		const [a, fi, cr] = await Promise.all([
			getAllAssets(),
			getAllFixedIncome(),
			getAllCrypto(),
		]);
		setAssets(a);
		setFixedIncome(fi);
		setCrypto(cr);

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
		() => assets.reduce((s, a) => s + assetValue(a), 0),
		[assets, prices],
	);

	const totalFixed = useMemo(
		() => fixedIncome.reduce((s, f) => s + f.net_cents, 0),
		[fixedIncome],
	);

	const totalCrypto = useMemo(
		() => crypto.reduce((s, c) => s + c.total_paid_cents, 0),
		[crypto],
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

	const buildFixedRows = (
		list: FixedIncomeAsset[],
		tableKey: string,
	): AllocRow[] => {
		const groups: Record<string, number> = {};
		for (const f of list) {
			const cls = classifyFixed(f);
			groups[cls] = (groups[cls] ?? 0) + f.net_cents;
		}
		const total = Object.values(groups).reduce((s, v) => s + v, 0);
		return Object.entries(groups).map(([label, value]) => {
			const tgt = getTarget(tableKey, label);
			const idealValue = (tgt / 100) * total;
			const actualPct = total > 0 ? (value / total) * 100 : 0;
			const diff = value - idealValue;
			const diffPct = idealValue > 0 ? (diff / idealValue) * 100 : 0;
			return {
				label,
				value,
				targetPct: tgt,
				actualPct,
				idealValue,
				diff,
				diffPct,
			};
		});
	};

	const buildLongRows = (tableKey: string): AllocRow[] => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			const v = assetValue(a);
			groups[a.category] = (groups[a.category] ?? 0) + v;
		}
		for (const c of crypto) {
			groups["Crypto"] = (groups["Crypto"] ?? 0) + c.total_paid_cents;
		}
		const total = Object.values(groups).reduce((s, v) => s + v, 0);
		return Object.entries(groups).map(([label, value]) => {
			const tgt = getTarget(tableKey, label);
			const idealValue = (tgt / 100) * total;
			const actualPct = total > 0 ? (value / total) * 100 : 0;
			const diff = value - idealValue;
			const diffPct = idealValue > 0 ? (diff / idealValue) * 100 : 0;
			return {
				label,
				value,
				targetPct: tgt,
				actualPct,
				idealValue,
				diff,
				diffPct,
			};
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
		[assets, crypto, targets, prices],
	);
	const longTotal = useMemo(
		() => totalVariable + totalCrypto,
		[totalVariable, totalCrypto],
	);

	// ── pie data ──
	const walletPie: PieData[] = [
		{ name: "Fixed Income", value: totalFixed },
		{ name: "Variable Assets", value: totalVariable },
		{ name: "Crypto", value: totalCrypto },
	].filter((d) => d.value > 0);

	const assetAllocPie: PieData[] = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			groups[a.category] = (groups[a.category] ?? 0) + assetValue(a);
		}
		return Object.entries(groups).map(([name, value]) => ({ name, value }));
	}, [assets, prices]);

	const brStocksPie: PieData[] = useMemo(
		() =>
			assets
				.filter((a) => a.category === "BR Stocks")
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
		() => crypto.map((c) => ({ name: c.symbol, value: c.total_paid_cents })),
		[crypto],
	);

	return (
		<main id="investments">
			{/* ── nav ── */}
			<div className="inv-nav">
				<Link to="/monthly-cash-flow" className="inv-nav-btn">
					Monthly Cash Flow
				</Link>
				<Link to="/assets" className="inv-nav-btn">
					Assets
				</Link>
				<Link to="/fixed-income" className="inv-nav-btn">
					Fixed Income
				</Link>
				<Link to="/crypto" className="inv-nav-btn">
					Crypto
				</Link>
				<Link to="/earnings" className="inv-nav-btn">
					Earnings
				</Link>
				<Link to="/first-allocation" className="inv-nav-btn">
					First Allocation
				</Link>
			</div>

			{/* ── summary ── */}
			<div className="inv-summary">
				<div className="inv-summary-item">
					<span>Fixed Income</span>
					<strong>{fmtBrl(totalFixed)}</strong>
				</div>
				<div className="inv-summary-divider" />
				<div className="inv-summary-item">
					<span>Variable Assets</span>
					<strong>{fmtBrl(totalVariable)}</strong>
				</div>
				<div className="inv-summary-divider" />
				<div className="inv-summary-item">
					<span>Crypto</span>
					<strong>{fmtBrl(totalCrypto)}</strong>
				</div>
				<div className="inv-summary-divider" />
				<div className="inv-summary-item total">
					<span>Total Portfolio</span>
					<strong>{fmtBrl(totalAll)}</strong>
				</div>
			</div>

			{loading && <div className="inv-loading">Loading portfolio data...</div>}

			{!loading && (
				<>
					{/* ── allocation tables ── */}
					<div className="inv-tables">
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
							subtitle="Variable assets and crypto"
							rows={longRows}
							total={longTotal}
							showDiff
							tableKey="long"
							onTargetChange={handleTargetChange}
						/>
					</div>

					{/* ── pie charts ── */}
					<div className="inv-pies-title">Portfolio Charts</div>
					<div className="inv-pies">
						<PieCard title="Wallet" data={walletPie} total={totalAll} />
						<PieCard title="Assets Allocation" data={assetAllocPie} />
						<PieCard title="Brazil Stocks" data={brStocksPie} />
						<PieCard title="Variable Income / Sector" data={sectorPie} />
						<PieCard title="Variable Income / Sub Category" data={subCatPie} />
						<PieCard title="Crypto" data={cryptoPie} />
					</div>
				</>
			)}
		</main>
	);
};

export default Investments;
