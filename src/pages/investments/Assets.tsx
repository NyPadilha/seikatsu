import {
	ArrowDownLeft,
	ArrowUpRight,
	ChevronLeft,
	ChevronRight,
	FileUp,
	List,
	Plus,
	X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import papersData from "../../assets/papers.json";
import AddEarningModal from "../../components/investments/AddEarningModal";
import AddPaperModal from "../../components/investments/AddPaperModal";
import BrokerageNoteModal from "../../components/investments/BrokerageNoteModal";
import TokenModal from "../../components/investments/TokenModal";
import {
	getActiveAccounts,
	setAccountBalance,
} from "../../services/db/finance";
import {
	createPaper,
	deleteEarning,
	deletePaper,
	deleteTrade,
	getAllAssets,
	getAllEarnings,
	getAllPapers,
	getAllTrades,
	updatePaper,
} from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import {
	CATEGORIES,
	fetchPrices,
	formatDate,
	getBrapiToken,
	profitPct,
} from "../../services/investmentsHelper";
import { prevMonth, toYYYYMM } from "../../services/monthlyCashFlowHelper";
import Crypto from "./Crypto";
import FixedIncome from "./FixedIncome";
import MonthlyCashFlow from "./MonthlyCashFlow";

const nextEarningsMonth = (ym: string): string => {
	const [y, m] = ym.split("-").map(Number);
	return toYYYYMM(new Date(y, m, 1));
};

const formatEarningsMonth = (ym: string): string => {
	const [y, m] = ym.split("-").map(Number);
	return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
	});
};

const TICKER_TARGET_KEY = "assets-ticker-targets";
const CASH_KEY = "__CASH__";
const loadTickerTargets = (): Record<string, number> => {
	try {
		return JSON.parse(localStorage.getItem(TICKER_TARGET_KEY) ?? "{}");
	} catch {
		return {};
	}
};
const saveTickerTargets = (t: Record<string, number>) =>
	localStorage.setItem(TICKER_TARGET_KEY, JSON.stringify(t));
import type {
	Account,
	AssetCategory,
	AssetWithPaper,
	Earning,
	Paper,
	Trade,
} from "../../types/IFinance";

type View =
	| "assets"
	| "fixed-income"
	| "crypto"
	| "trades"
	| "earnings"
	| "cashflow"
	| "papers";

// overview -> holdings -> activity -> registry
const TABS: { key: View; label: string; icon?: React.ReactNode }[] = [
	{ key: "cashflow", label: "Monthly Cash Flow" },
	{ key: "assets", label: "Assets" },
	{ key: "fixed-income", label: "Fixed Income" },
	{ key: "crypto", label: "Crypto" },
	{ key: "trades", label: "Trades", icon: <List size={13} /> },
	{ key: "earnings", label: "Earnings" },
	{ key: "papers", label: "Paper List" },
];

const Assets: React.FC = () => {
	const [view, setView] = useState<View>("assets");
	const [assets, setAssets] = useState<AssetWithPaper[]>([]);
	const [trades, setTrades] = useState<Trade[]>([]);
	const [papers, setPapers] = useState<Paper[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [showBrokerageModal, setShowBrokerageModal] = useState(false);
	const [showAddPaper, setShowAddPaper] = useState(false);
	const [investmentAccounts, setInvestmentAccounts] = useState<Account[]>([]);
	const [showTokenModal, setShowTokenModal] = useState(false);
	const [earnings, setEarnings] = useState<Earning[]>([]);
	const [showAddEarning, setShowAddEarning] = useState(false);
	const [earningsMonth, setEarningsMonth] = useState(toYYYYMM(new Date()));
	const [tickerTargets, setTickerTargets] = useState<Record<string, number>>(loadTickerTargets);

	const fetchAll = async () => {
		const [a, t, p, accs, e] = await Promise.all([
			getAllAssets(),
			getAllTrades(),
			getAllPapers(),
			getActiveAccounts(),
			getAllEarnings(),
		]);
		setAssets(a);
		setTrades(t);
		setPapers(p);
		setEarnings(e);
		setInvestmentAccounts(accs.filter((a) => a.type === "investment"));
		// fetch prices for current assets
		if (a.length > 0) {
			const token = getBrapiToken();
			if (!token) {
				setShowTokenModal(true); // no token → prompt
			} else {
				const tickers = a.map((x) => x.ticker);
				const priceMap = await fetchPrices(tickers);
				setPrices(priceMap);
			}
		}
	};

	useEffect(() => {
		const seedPapers = async () => {
			const existing = await getAllPapers();
			if (existing.length >= 100) return; // already seeded

			for (const p of papersData) {
				await createPaper({
					ticker: p.ticker,
					name: p.name,
					category: p.category as AssetCategory,
					sector: p.sector,
					sub_category: p.sub_category,
				});
			}
		};

		fetchAll();
		seedPapers();
	}, []);

	// group assets by category
	const grouped = useMemo(() => {
		const map: Record<string, AssetWithPaper[]> = {};
		for (const cat of CATEGORIES) {
			const group = assets.filter((a) => a.category === cat);
			if (group.length > 0) map[cat] = group;
		}
		return map;
	}, [assets]);

	const totalValue = useMemo(
		() =>
			assets.reduce((s, a) => {
				const price = prices[a.ticker] ?? a.avg_price_cents;
				return s + price * a.quantity;
			}, 0),
		[assets, prices],
	);

	const cashInAccounts = useMemo(
		() =>
			investmentAccounts.reduce((s, a) => s + Math.max(a.balance_cents, 0), 0),
		[investmentAccounts],
	);
	// reallocation base: assets plus the cash already sitting at the broker
	const planTotal = totalValue + cashInAccounts;

	const handleDeleteTrade = async (id: number) => {
		await deleteTrade(id);
		fetchAll();
	};

	const handleDeletePaper = async (ticker: string) => {
		await deletePaper(ticker);
		fetchAll();
	};

	const handleDeleteEarning = async (earning: Earning) => {
		const account = investmentAccounts.find((a) => a.name === earning.broker);
		await deleteEarning(earning.id);
		if (account) {
			await setAccountBalance(
				account.id,
				account.balance_cents - earning.total_cents,
			);
		}
		fetchAll();
	};

	return (
		<main id="assets">
			{showBrokerageModal && (
				<BrokerageNoteModal
					papers={papers}
					accounts={investmentAccounts}
					onImport={fetchAll}
					onClose={() => setShowBrokerageModal(false)}
				/>
			)}
			{showAddPaper && (
				<AddPaperModal
					onAdd={fetchAll}
					onClose={() => setShowAddPaper(false)}
				/>
			)}
			{showAddEarning && (
				<AddEarningModal
					accounts={investmentAccounts}
					onSave={fetchAll}
					onClose={() => setShowAddEarning(false)}
				/>
			)}

			{/* ── nav ── */}
			<div className="assets-nav">
				<div className="assets-nav-left">
					{TABS.map((tab) => (
						<button
							key={tab.key}
							type="button"
							className={view === tab.key ? "active" : ""}
							onClick={() => setView(tab.key)}
						>
							{tab.icon}
							{tab.label}
						</button>
					))}
					<button type="button" onClick={() => setShowBrokerageModal(true)}>
						<FileUp size={13} /> Upload Note
					</button>
					<button
						type="button"
						onClick={() => setShowTokenModal(true)}
						title="API Token"
					>
						⚙
					</button>
				</div>
				<span className="total-portfolio">
					Portfolio: {centsToBrl(totalValue)}
				</span>
			</div>
			{showTokenModal && (
				<TokenModal
					onSave={async () => {
						const current = await getAllAssets();
						if (current.length > 0) {
							const priceMap = await fetchPrices(current.map((a) => a.ticker));
							setPrices(priceMap);
						}
					}}
					onClose={() => setShowTokenModal(false)}
				/>
			)}

			{/* ── assets view ── */}
			{view === "assets" && (
				<div className="assets-content">
					{Object.keys(grouped).length === 0 && (
						<div className="empty-state">
							No assets yet. Import a brokerage note to get started.
						</div>
					)}
					{CATEGORIES.filter((c) => grouped[c]).map((cat) => (
						<div key={cat} className="category-section">
							<div className="category-header">
								<h2>{cat}</h2>
								<span className="category-total">
									{centsToBrl(
										grouped[cat].reduce((s, a) => {
											const price = prices[a.ticker] ?? a.avg_price_cents;
											return s + price * a.quantity;
										}, 0),
									)}
								</span>
							</div>
							<div className="assets-grid">
								{grouped[cat].map((asset) => {
									const currentPrice = prices[asset.ticker] ?? 0;
									const marketValue = currentPrice * asset.quantity;
									const costBasis = asset.avg_price_cents * asset.quantity;
									const profit = marketValue - costBasis;
									const isPositive = profit >= 0;

									return (
										<div
											key={asset.ticker}
											className={`asset-card ${isPositive ? "positive" : "negative"}`}
										>
											<div className="asset-card-top">
												<span className="asset-ticker">{asset.ticker}</span>
												{isPositive ? (
													<ArrowUpRight
														size={14}
														className="trend-icon positive"
													/>
												) : (
													<ArrowDownLeft
														size={14}
														className="trend-icon negative"
													/>
												)}
											</div>
											<div className="asset-name">{asset.name}</div>
											<div className="asset-sector">
												{asset.sub_category || asset.sector}
											</div>
											<div className="asset-stats">
												<div className="stat">
													<span>Qty</span>
													<strong>{asset.quantity}</strong>
												</div>
												<div className="stat">
													<span>Avg</span>
													<strong>{centsToBrl(asset.avg_price_cents)}</strong>
												</div>
												<div className="stat">
													<span>Price</span>
													<strong
														className={currentPrice > 0 ? "" : "no-price"}
													>
														{currentPrice > 0 ? centsToBrl(currentPrice) : "—"}
													</strong>
												</div>
											</div>
											<div className="asset-values">
												<span className="market-value">
													{centsToBrl(marketValue)}
												</span>
												<span
													className={`profit ${isPositive ? "positive" : "negative"}`}
												>
													{isPositive ? "+" : ""}
													{centsToBrl(profit)} (
													{profitPct(costBasis, marketValue)}%)
												</span>
											</div>
										</div>
									);
								})}
							</div>
						</div>
					))}

					{/* ── reallocation table ── */}
					{assets.length > 0 && (
						<div className="realloc-section">
							<div className="realloc-header">
								<h2>Reallocation</h2>
								<span className="realloc-total-pct">
									Target:{" "}
									{(
										assets.reduce((s, a) => s + (tickerTargets[a.ticker] ?? 0), 0) +
										(cashInAccounts > 0 ? (tickerTargets[CASH_KEY] ?? 0) : 0)
									).toFixed(1)}
									%
								</span>
							</div>
							<table className="realloc-table">
								<thead>
									<tr>
										<th>Ticker</th>
										<th className="num">Qty</th>
										<th className="num">Avg</th>
										<th className="num">Price</th>
										<th className="num">Target %</th>
										<th className="num">Actual %</th>
										<th className="num">Ideal Value</th>
										<th className="num">Difference</th>
										<th className="num">% Δ</th>
									</tr>
								</thead>
								<tbody>
									{assets.map((asset) => {
										const currentPrice = prices[asset.ticker] ?? 0;
										const marketValue = currentPrice * asset.quantity;
										const targetPct = tickerTargets[asset.ticker] ?? 0;
										const actualPct =
											planTotal > 0 ? (marketValue / planTotal) * 100 : 0;
										const idealValue = (targetPct / 100) * planTotal;
										const diff = idealValue - marketValue;
										const deltaPct =
											marketValue > 0 ? (diff / marketValue) * 100 : 0;

										return (
											<tr key={asset.ticker}>
												<td className="ticker-cell">{asset.ticker}</td>
												<td className="num">{asset.quantity}</td>
												<td className="num">
													{centsToBrl(asset.avg_price_cents)}
												</td>
												<td className="num">
													{currentPrice > 0 ? centsToBrl(currentPrice) : "—"}
												</td>
												<td className="num target-pct-cell">
													<input
														type="number"
														step="0.1"
														min="0"
														max="100"
														defaultValue={targetPct}
														onBlur={(e) => {
															const val = Number.parseFloat(e.target.value) || 0;
															const next = { ...tickerTargets, [asset.ticker]: val };
															setTickerTargets(next);
															saveTickerTargets(next);
														}}
														onKeyDown={(e) => {
															if (e.key === "Enter")
																(e.target as HTMLInputElement).blur();
														}}
													/>
												</td>
												<td className="num">{actualPct.toFixed(1)}%</td>
												<td className="num">{centsToBrl(idealValue)}</td>
												<td
													className={`num diff-cell ${diff >= 0 ? "positive" : "negative"}`}
												>
													{diff >= 0 ? "+" : ""}
													{centsToBrl(diff)}
												</td>
												<td
													className={`num diff-cell ${deltaPct >= 0 ? "positive" : "negative"}`}
												>
													{deltaPct >= 0 ? "+" : ""}
													{deltaPct.toFixed(1)}%
												</td>
											</tr>
										);
									})}
									{cashInAccounts > 0 &&
										(() => {
											const targetPct = tickerTargets[CASH_KEY] ?? 0;
											const actualPct =
												planTotal > 0 ? (cashInAccounts / planTotal) * 100 : 0;
											const idealValue = (targetPct / 100) * planTotal;
											const diff = idealValue - cashInAccounts;
											const deltaPct = (diff / cashInAccounts) * 100;

											return (
												<tr key={CASH_KEY}>
													<td className="ticker-cell">
														Cash
														<span
															style={{ marginLeft: 8, fontWeight: 400, opacity: 0.6 }}
														>
															{centsToBrl(cashInAccounts)}
														</span>
													</td>
													<td className="num">—</td>
													<td className="num">—</td>
													<td className="num">—</td>
													<td className="num target-pct-cell">
														<input
															type="number"
															step="0.1"
															min="0"
															max="100"
															defaultValue={targetPct}
															onBlur={(e) => {
																const val = Number.parseFloat(e.target.value) || 0;
																const next = { ...tickerTargets, [CASH_KEY]: val };
																setTickerTargets(next);
																saveTickerTargets(next);
															}}
															onKeyDown={(e) => {
																if (e.key === "Enter")
																	(e.target as HTMLInputElement).blur();
															}}
														/>
													</td>
													<td className="num">{actualPct.toFixed(1)}%</td>
													<td className="num">{centsToBrl(idealValue)}</td>
													<td
														className={`num diff-cell ${diff >= 0 ? "positive" : "negative"}`}
													>
														{diff >= 0 ? "+" : ""}
														{centsToBrl(diff)}
													</td>
													<td
														className={`num diff-cell ${deltaPct >= 0 ? "positive" : "negative"}`}
													>
														{deltaPct >= 0 ? "+" : ""}
														{deltaPct.toFixed(1)}%
													</td>
												</tr>
											);
										})()}
								</tbody>
							</table>
						</div>
					)}
				</div>
			)}

			{/* ── trades view ── */}
			{view === "trades" && (
				<div className="trades-content">
					<table className="inv-table">
						<thead>
							<tr>
								<th>Date</th>
								<th>Ticker</th>
								<th>Qty</th>
								<th>Price</th>
								<th>Total</th>
								<th>Fees</th>
								<th>IRRF</th>
								<th>Broker</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{trades.map((t) => (
								<tr
									key={t.id}
									className={t.quantity > 0 ? "buy-row" : "sell-row"}
								>
									<td>
										{t.date.slice(8)}/{t.date.slice(5, 7)}/{t.date.slice(0, 4)}
									</td>
									<td className="ticker-cell">{t.ticker}</td>
									<td className={t.quantity > 0 ? "qty-buy" : "qty-sell"}>
										{t.quantity > 0 ? `+${t.quantity}` : t.quantity}
									</td>
									<td>{centsToBrl(t.price_cents)}</td>
									<td>{centsToBrl(t.total_cents)}</td>
									<td>{t.fees_cents > 0 ? centsToBrl(t.fees_cents) : "—"}</td>
									<td>{t.irrf_cents > 0 ? centsToBrl(t.irrf_cents) : "—"}</td>
									<td>{t.broker}</td>
									<td>
										<button
											type="button"
											className="delete-btn"
											onClick={() => handleDeleteTrade(t.id)}
										>
											<X size={12} />
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			{/* ── papers view ── */}
			{view === "papers" && (
				<div className="papers-content">
					<div className="papers-header">
						<button
							type="button"
							className="inv-btn-primary"
							onClick={() => setShowAddPaper(true)}
						>
							<Plus size={13} /> Add Paper
						</button>
					</div>
					<table className="inv-table">
						<thead>
							<tr>
								<th>Ticker</th>
								<th>Name</th>
								<th>Category</th>
								<th>Sector</th>
								<th>Sub Category</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{papers.map((p) => (
								<tr key={p.ticker}>
									<td className="ticker-cell">{p.ticker}</td>
									<td>{p.name}</td>
									<td>{p.category}</td>
									<td>
										<input
											type="text"
											defaultValue={p.sector}
											onBlur={(e) =>
												updatePaper(p.ticker, { sector: e.target.value })
											}
											className="inline-input"
										/>
									</td>
									<td>
										<input
											type="text"
											defaultValue={p.sub_category}
											onBlur={(e) =>
												updatePaper(p.ticker, { sub_category: e.target.value })
											}
											className="inline-input"
										/>
									</td>
									<td>
										<button
											type="button"
											className="delete-btn"
											onClick={() => handleDeletePaper(p.ticker)}
										>
											<X size={12} />
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			{/* ── earnings view ── */}
			{view === "earnings" && (() => {
				const filteredEarnings = earnings.filter(
					(e) => e.date.slice(0, 7) === earningsMonth,
				);
				const earningsTotal = filteredEarnings.reduce((s, e) => s + e.total_cents, 0);
				return (
					<div className="earnings-content">
						<div className="papers-header">
							<div className="earn-header-left">
								{filteredEarnings.length > 0 && (
									<span className="earnings-total">
										Total: <strong>{centsToBrl(earningsTotal)}</strong>
									</span>
								)}
							</div>
							<div className="earn-month-nav">
								<button
									type="button"
									onClick={() => setEarningsMonth(prevMonth(earningsMonth))}
								>
									<ChevronLeft size={14} />
								</button>
								<span>{formatEarningsMonth(earningsMonth)}</span>
								<button
									type="button"
									onClick={() => setEarningsMonth(nextEarningsMonth(earningsMonth))}
								>
									<ChevronRight size={14} />
								</button>
							</div>
							<button
								type="button"
								className="inv-btn-primary"
								onClick={() => setShowAddEarning(true)}
							>
								<Plus size={13} /> Add Earning
							</button>
						</div>
						{filteredEarnings.length === 0 ? (
							<div className="empty-state">
								No earnings for {formatEarningsMonth(earningsMonth)}.
							</div>
						) : (
							<table className="inv-table">
								<thead>
									<tr>
										<th>Date</th>
										<th>Ticker</th>
										<th>Type</th>
										<th>Qty</th>
										<th>Per Share</th>
										<th>Total</th>
										<th>Broker</th>
										<th />
									</tr>
								</thead>
								<tbody>
									{filteredEarnings.map((e) => (
										<tr key={e.id}>
											<td>{formatDate(e.date)}</td>
											<td className="ticker-cell">{e.ticker}</td>
											<td>
												<span
													className={`earn-type-badge ${e.type.toLowerCase().replace(" ", "-")}`}
												>
													{e.type}
												</span>
											</td>
											<td>{e.quantity}</td>
											<td>{centsToBrl(e.price_cents)}</td>
											<td className="earn-total-cell">
												{centsToBrl(e.total_cents)}
											</td>
											<td className="earn-broker">{e.broker}</td>
											<td>
												<button
													type="button"
													className="delete-btn"
													onClick={() => handleDeleteEarning(e)}
												>
													<X size={12} />
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>
				);
			})()}

			{view === "fixed-income" && <FixedIncome />}
			{view === "crypto" && <Crypto />}
			{view === "cashflow" && <MonthlyCashFlow />}
		</main>
	);
};

export default Assets;
