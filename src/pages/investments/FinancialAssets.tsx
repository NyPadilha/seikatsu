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
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import type {
	NetWorthSnapshot,
	Account,
	AssetWithPaper,
	CryptoAsset,
	FixedIncomeAsset,
} from "../../types/IFinance";
import type { SetupItem } from "../../types/IGoals";

const PERSONAL_KEYS = [
	{ key: "personal_own_properties", label: "Own properties" },
	{
		key: "personal_income_properties",
		label: "Income-generating real estate",
	},
	{ key: "personal_vehicles", label: "Vehicles & transport" },
	{ key: "personal_land", label: "" }, // themed, see LAND_KEY
	{ key: "personal_company", label: "Own enterprise (market value)" },
	{ key: "personal_other", label: "Other valuables & collectibles" },
];
const LAND_KEY = "personal_land";

const LIABILITY_CURRENT_KEYS = [
	{ key: "liab_personal_credit", label: "Personal loan / credit line" },
	{ key: "liab_other_current", label: "Other short obligations" },
];

const LIABILITY_NONCURRENT_KEYS = [
	{ key: "liab_real_estate", label: "Mortgage & real estate debt" },
	{ key: "liab_vehicle", label: "Vehicle financing / lease" },
	{ key: "liab_educational", label: "Educational debt (student loan)" },
	{ key: "liab_other_noncurrent", label: "Other long obligations" },
];

// nicer names for the investment rows
const FIXED_LABELS: Record<string, string> = {
	CDBs: "CDBs (fixed income)",
	"Fixed Income IF": "Inflation-linked fixed income",
	"Fixed Income Prefixed": "Prefixed fixed income",
};
const ASSET_LABELS: Record<string, string> = {
	"BR Stocks": "BR stocks (B3 equities)",
	FIIs: "FIIs (real estate funds)",
	"US Stocks": "US stocks & global equities",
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
				<div className="iv-empty">Loading…</div>
			</main>
		);

	return (
		<main id="financial-assets-v2">
			{/* ── the balance: what is owned, less what is owed ── */}
			<section className="iv-panel fa-balance">
				<div className="fa-side is-assets">
					<span>Total {copy.assets.toLowerCase()}</span>
					<strong>{fmtBrl(totalAssets)}</strong>
				</div>
				<span className="fa-op">−</span>
				<div className="fa-side is-liabilities">
					<span>Total {copy.liabilities.toLowerCase()}</span>
					<strong>{fmtBrl(totalLiabilities)}</strong>
				</div>
				<span className="fa-op">=</span>
				<div className={`fa-net${netWorth < 0 ? " is-negative" : ""}`}>
					<span>{copy.netWorth}</span>
					<strong>{fmtBrl(netWorth)}</strong>
				</div>
				<div className="fa-account">
					<span>Total in account</span>
					<strong>{fmtBrl(totalInAccount)}</strong>
				</div>
			</section>

			<div className="fa-grid">
				{/* ══ ASSETS ══ */}
				<section className="iv-panel fa-column is-assets">
					<h2 className="iv-heading fa-column-title">{copy.assets}</h2>
					<table className="fa-table">
						<tbody>
							{/* Current Assets */}
							<SectionRow label="Current assets" value={currentAssetsTotal} />
							<StaticRow label="Cash" value={cashTotal} indent />
							<StaticRow label="Checking account" value={bankTotal} indent />

							{/* Financial Investments */}
							<SectionRow label="Financial investments" value={financialTotal} />
							<StaticRow label="Checking account (broker)" value={investmentAccountsTotal} indent />
							{FIXED_TYPES.map((t) =>
								fixedByType[t] !== undefined ? (
									<StaticRow key={t} label={FIXED_LABELS[t] ?? t} value={fixedByType[t]} indent />
								) : null,
							)}
							{ASSET_CATEGORIES.map((cat) =>
								assetByCategory[cat] !== undefined ? (
									<StaticRow key={cat} label={ASSET_LABELS[cat] ?? cat} value={assetByCategory[cat]} indent />
								) : null,
							)}
							{cryptoTotal > 0 && <StaticRow label="Crypto" value={cryptoTotal} indent />}

							{/* Personal Assets */}
							<SectionRow label="Personal assets" value={personalTotal} />
							<StaticRow label="Setup" value={setupTotal} indent />
							{PERSONAL_KEYS.map(({ key, label }) => (
								<EditableRow
									key={key}
									label={key === LAND_KEY ? copy.land : label}
									value={getM(key)}
									onSave={(cents) => handleManual(key, cents)}
									indent
								/>
							))}
						</tbody>
						<tfoot>
							<StaticRow label={`Total ${copy.assets.toLowerCase()}`} value={totalAssets} highlight="total" />
						</tfoot>
					</table>
				</section>

				{/* ══ LIABILITIES ══ */}
				<section className="iv-panel fa-column is-liabilities">
					<h2 className="iv-heading fa-column-title">{copy.liabilities}</h2>
					<table className="fa-table">
						<tbody>
							{/* Current Liabilities */}
							<SectionRow label="Current liabilities (short term)" value={currentLiabTotal} />
							<StaticRow label="Credit card revolving debt" value={cardDebt} indent />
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
							<SectionRow label="Non-current liabilities (long term)" value={nonCurrentLiabTotal} />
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
						<tfoot>
							<StaticRow
								label={`Total ${copy.liabilities.toLowerCase()}`}
								value={totalLiabilities}
								highlight="total"
							/>
						</tfoot>
					</table>

					{totalLiabilities === 0 && (
						<div className="fa-solvency">
							<ShieldCheck size={22} />
							<div>
								<h3>{copy.solvency.title}</h3>
								<p>Nothing is owed: everything above is yours outright.</p>
							</div>
						</div>
					)}
				</section>
			</div>

			<NetWorthChart history={history} />
		</main>
	);
};

export default FinancialAssets;
