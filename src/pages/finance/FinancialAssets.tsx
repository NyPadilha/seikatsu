import { ShieldCheck } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import NetWorthChart from "../../components/finance/NetWorthChart";
import EditableRow from "../../components/finance/EditableRow";
import SectionRow from "../../components/finance/SectionRow";
import StaticRow from "../../components/finance/StaticRow";
import {
	getActiveAccounts,
	getAllManualValues,
	setManualValue,
	getNetWorthSnapshots,
	upsertNetWorthSnapshot,
} from "../../services/db/finance";
import { getAllSetupItems } from "../../services/db/goals";
import {
	getAllAssets,
	getAllCrypto,
	getAllFixedIncome,
} from "../../services/db/investments";
import { fetchPrices, getBrapiToken } from "../../services/investmentsHelper";
import { COPY } from "../../services/copy";
import type {
	NetWorthSnapshot,
	Account,
	AssetWithPaper,
	CryptoAsset,
	FixedIncomeAsset,
} from "../../types/IFinance";
import type { SetupItem } from "../../types/IGoals";

const PERSONAL_KEYS = [
	{ key: "personal_own_properties", label: "Own Properties" },
	{
		key: "personal_income_properties",
		label: "Income-Generating Real Estate",
	},
	{ key: "personal_vehicles", label: "Vehicles & Transport" },
	{ key: "personal_land", label: "" }, // themed, see LAND_KEY
	{ key: "personal_company", label: "Own Enterprise (Market Value)" },
	{ key: "personal_other", label: "Other Valuables & Collectibles" },
];
const LAND_KEY = "personal_land";

const LIABILITY_CURRENT_KEYS = [
	{ key: "liab_personal_credit", label: "Personal Loan / Credit Line" },
	{ key: "liab_other_current", label: "Other Short Obligations" },
];

const LIABILITY_NONCURRENT_KEYS = [
	{ key: "liab_real_estate", label: "Mortgage & Real Estate Debt" },
	{ key: "liab_vehicle", label: "Vehicle Financing / Lease" },
	{ key: "liab_educational", label: "Educational Debt (Student Loan)" },
	{ key: "liab_other_noncurrent", label: "Other Long Obligations" },
];

// nicer names for the investment rows
const FIXED_LABELS: Record<string, string> = {
	CDBs: "CDBs (Fixed Income)",
	"Fixed Income IF": "Inflation-Linked Fixed Income",
	"Fixed Income Prefixed": "Prefixed Fixed Income",
};
const ASSET_LABELS: Record<string, string> = {
	"BR Stocks": "BR Stocks (B3 Equities)",
	FIIs: "FIIs (Real Estate Funds)",
	"US Stocks": "US Stocks & Global Equities",
};

const classifyFixed = (f: FixedIncomeAsset): string => {
	const idx = f.indexer.toLowerCase();
	if (idx.includes("ipca") || idx.includes("igpm") || idx.includes("igp"))
		return "Fixed Income IF";
	if (idx.includes("prefixado") || idx.includes("pre"))
		return "Fixed Income Prefixed";
	return "CDBs";
};

const FinancialAssets: React.FC = () => {
	const copy = COPY.assets;
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [assets, setAssets] = useState<AssetWithPaper[]>([]);
	const [fixedIncome, setFixedIncome] = useState<FixedIncomeAsset[]>([]);
	const [crypto, setCrypto] = useState<CryptoAsset[]>([]);
	const [setup, setSetup] = useState<SetupItem[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [manual, setManual] = useState<Record<string, number>>({});
	const [history, setHistory] = useState<NetWorthSnapshot[]>([]);
	const [loading, setLoading] = useState(true);

	const fetchAll = async () => {
		setLoading(true);
		const [accs, a, fi, cr, si, mv] = await Promise.all([
			getActiveAccounts(),
			getAllAssets(),
			getAllFixedIncome(),
			getAllCrypto(),
			getAllSetupItems(),
			getAllManualValues(),
		]);
		setAccounts(accs);
		setAssets(a);
		setFixedIncome(fi);
		setCrypto(cr);
		setSetup(si);
		setManual(mv);

		if (a.length > 0 && getBrapiToken()) {
			const pm = await fetchPrices(a.map((x) => x.ticker));
			setPrices(pm);
		}
		setLoading(false);
	};

	useEffect(() => {
		fetchAll();
	}, []);

	const handleManual = async (key: string, cents: number) => {
		await setManualValue(key, cents);
		setManual((prev) => ({ ...prev, [key]: cents }));
	};

	const m = manual;
	const getM = (key: string) => m[key] ?? 0;

	// ── current assets ──
	const cashTotal = useMemo(
		() =>
			accounts
				.filter((a) => a.type === "cash")
				.reduce((s, a) => s + a.balance_cents, 0),
		[accounts],
	);
	const bankTotal = useMemo(
		() =>
			accounts
				.filter((a) => a.type === "bank")
				.reduce((s, a) => s + a.balance_cents, 0),
		[accounts],
	);
	const currentAssetsTotal = cashTotal + bankTotal;

	// ── financial investments ──
	const investmentAccountsTotal = useMemo(
		() =>
			accounts
				.filter((a) => a.type === "investment")
				.reduce((s, a) => s + a.balance_cents, 0),
		[accounts],
	);

	// fixed income by type
	const fixedByType = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const f of fixedIncome) {
			const k = classifyFixed(f);
			groups[k] = (groups[k] ?? 0) + f.net_cents;
		}
		return groups;
	}, [fixedIncome]);

	// variable assets by category
	const assetByCategory = useMemo(() => {
		const groups: Record<string, number> = {};
		for (const a of assets) {
			const val = (prices[a.ticker] ?? a.avg_price_cents) * a.quantity;
			groups[a.category] = (groups[a.category] ?? 0) + val;
		}
		return groups;
	}, [assets, prices]);

	const cryptoTotal = useMemo(
		() => crypto.reduce((s, c) => s + c.total_paid_cents, 0),
		[crypto],
	);

	const financialTotal = useMemo(() => {
		return (
			investmentAccountsTotal +
			Object.values(fixedByType).reduce((s, v) => s + v, 0) +
			Object.values(assetByCategory).reduce((s, v) => s + v, 0) +
			cryptoTotal
		);
	}, [investmentAccountsTotal, fixedByType, assetByCategory, cryptoTotal]);

	// ── personal assets ──
	const setupTotal = useMemo(
		() => setup.reduce((s, i) => s + i.paid_cents, 0),
		[setup],
	);
	const personalManualTotal = PERSONAL_KEYS.reduce(
		(s, k) => s + getM(k.key),
		0,
	);
	const personalTotal = setupTotal + personalManualTotal;

	// ── totals ──
	const totalAssets = currentAssetsTotal + financialTotal + personalTotal;
	const totalInAccount = accounts.reduce((s, a) => s + a.balance_cents, 0);

	// ── liabilities ──
	const cardDebt = useMemo(
		() =>
			accounts
				.filter((a) => a.type === "credit" && a.balance_cents < 0)
				.reduce((s, a) => s + Math.abs(a.balance_cents), 0),
		[accounts],
	);
	const currentLiabManual = LIABILITY_CURRENT_KEYS.reduce(
		(s, k) => s + getM(k.key),
		0,
	);
	const currentLiabTotal = cardDebt + currentLiabManual;

	const nonCurrentLiabTotal = LIABILITY_NONCURRENT_KEYS.reduce(
		(s, k) => s + getM(k.key),
		0,
	);
	const totalLiabilities = currentLiabTotal + nonCurrentLiabTotal;
	const netWorth = totalAssets - totalLiabilities;

	// keep this month's net-worth snapshot fresh; past months stay frozen
	useEffect(() => {
		if (loading) return;
		const now = new Date();
		const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
		upsertNetWorthSnapshot(ym, totalAssets, totalLiabilities).then(() =>
			getNetWorthSnapshots().then(setHistory),
		);
	}, [loading, totalAssets, totalLiabilities]);

	// ── asset categories order ──
	const ASSET_CATEGORIES = ["BR Stocks", "FIIs", "BDRs", "ETFs", "US Stocks"];
	const FIXED_TYPES = ["CDBs", "Fixed Income IF", "Fixed Income Prefixed"];

	if (loading)
		return (
			<main id="financial-assets-v2">
				<div className="fa-loading">Loading...</div>
			</main>
		);

	return (
		<main id="financial-assets-v2">
			<div className="fa-grid">
				{/* ══ ASSETS ══ */}
				<div className="fa-column">
					<h1 className="fa-column-title">{copy.assets}</h1>
					<table className="fa-table">
						<tbody>
							<StaticRow
								label="Total Assets"
								value={totalAssets}
								highlight="accent"
							/>

							{/* Current Assets */}
							<SectionRow label="Current Assets" value={currentAssetsTotal} />
							<StaticRow label="Cash" value={cashTotal} indent />
							<StaticRow label="Checking Account" value={bankTotal} indent />

							{/* Financial Investments */}
							<SectionRow
								label="Financial Investments"
								value={financialTotal}
							/>
							<StaticRow
								label="Checking Account (Broker)"
								value={investmentAccountsTotal}
								indent
							/>
							{FIXED_TYPES.map((t) =>
								fixedByType[t] !== undefined ? (
									<StaticRow
										key={t}
										label={FIXED_LABELS[t] ?? t}
										value={fixedByType[t]}
										indent
									/>
								) : null,
							)}
							{ASSET_CATEGORIES.map((cat) =>
								assetByCategory[cat] !== undefined ? (
									<StaticRow
										key={cat}
										label={ASSET_LABELS[cat] ?? cat}
										value={assetByCategory[cat]}
										indent
									/>
								) : null,
							)}
							{cryptoTotal > 0 && (
								<StaticRow label="Crypto" value={cryptoTotal} indent />
							)}

							{/* Personal Assets */}
							<SectionRow label="Personal Assets" value={personalTotal} />
							<StaticRow
								label="Setup"
								value={setupTotal}
								indent
							/>
							{PERSONAL_KEYS.map(({ key, label }) => (
								<EditableRow
									key={key}
									label={key === LAND_KEY ? copy.land : label}
									value={getM(key)}
									onSave={(cents) => handleManual(key, cents)}
									indent
								/>
							))}

							{/* Summary */}
							<StaticRow
								label="Total in Account"
								value={totalInAccount}
								highlight="dark"
							/>
							<StaticRow
								label="Total Assets"
								value={totalAssets}
								highlight="dark"
							/>
							<StaticRow
								label="Total Liabilities"
								value={totalLiabilities}
								highlight="dark"
							/>
							<StaticRow
								label={copy.netWorth}
								value={netWorth}
								highlight="accent"
							/>
						</tbody>
					</table>
				</div>

				{/* ══ LIABILITIES ══ */}
				<div className="fa-column">
					<h1 className="fa-column-title">{copy.liabilities}</h1>
					<table className="fa-table">
						<tbody>
							<StaticRow
								label="Total Liabilities"
								value={totalLiabilities}
								highlight="accent"
							/>

							{/* Current Liabilities */}
							<SectionRow
								label="Current Liabilities (Short-Term)"
								value={currentLiabTotal}
							/>
							<StaticRow
								label="Credit Card Revolving Debt"
								value={cardDebt}
								indent
							/>
							{LIABILITY_CURRENT_KEYS.map(({ key, label }) => (
								<EditableRow
									key={key}
									label={label}
									value={getM(key)}
									onSave={(cents) => handleManual(key, cents)}
									indent
								/>
							))}

							{/* Non-Current Liabilities */}
							<SectionRow
								label="Non-Current Liabilities (Long-Term)"
								value={nonCurrentLiabTotal}
							/>
							{LIABILITY_NONCURRENT_KEYS.map(({ key, label }) => (
								<EditableRow
									key={key}
									label={label}
									value={getM(key)}
									onSave={(cents) => handleManual(key, cents)}
									indent
								/>
							))}
						</tbody>
					</table>

					{totalLiabilities === 0 && (
						<div className="fa-solvency">
							<span className="fa-solvency-icon">
								<ShieldCheck size={18} />
							</span>
							<div>
								<h2>{copy.solvency.title}</h2>
							</div>
						</div>
					)}
				</div>
			</div>

			<NetWorthChart history={history} />
		</main>
	);
};

export default FinancialAssets;
