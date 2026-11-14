import {
	ArrowDownRight,
	ArrowUpRight,
	ChevronLeft,
	ChevronRight,
	FileUp,
	List,
	ListChecks,
	Settings,
	TrendingUp,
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
import { COPY } from "../../services/copy";
import Crypto from "./Crypto";
import FixedIncome from "./FixedIncome";
import MonthlyCashFlow from "./MonthlyCashFlow";
import Taxes from "./Taxes";

const nextEarningsMonth = (ym: string): string => {
	const [y, m] = ym.split("-").map(Number);
	return toYYYYMM(new Date(y, m, 1));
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
import { formatMonthLong } from "../../services/dates";

type View =
	| "assets"
	| "fixed-income"
	| "crypto"
	| "trades"
	| "taxes"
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
	{ key: "taxes", label: "Taxes" },
	{ key: "earnings", label: "Earnings" },
	{ key: "papers", label: "Paper List" },
];

const Assets: React.FC = () => {
	const copy = { ...COPY.invAssets, trades: COPY.trades };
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
			<div className="as-nav">
				<div className="as-nav-left">
					{TABS.map((tab) => (
						<button
							key={tab.key}
							type="button"
							className={view === tab.key ? "is-active" : ""}
							onClick={() => setView(tab.key)}
						>
							{tab.key === "assets" ? <TrendingUp size={13} /> : tab.icon}
							{tab.label}
						</button>
					))}
					<button type="button" onClick={() => setShowBrokerageModal(true)}>
						<FileUp size={13} /> Upload Note
					</button>
					<button
						type="button"
						className="is-icon"
						onClick={() => setShowTokenModal(true)}
						title="API Token"
					>
						<Settings size={13} />
					</button>
				</div>
				<span className="as-portfolio">
					Portfolio Value: <strong>{centsToBrl(totalValue)}</strong>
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
				<div className="as-content">
					{Object.keys(grouped).length === 0 && (
						<div className="as-empty">
							No assets yet. Import a brokerage note to get started.
						</div>
					)}
					{CATEGORIES.filter((c) => grouped[c]).map((cat) => (
						<section key={cat} className="as-category">
							<div className="as-category-head">
								<h2>
									{cat}
								</h2>
								<span>
									{centsToBrl(
										grouped[cat].reduce((s, a) => {
											const price = prices[a.ticker] ?? a.avg_price_cents;
											return s + price * a.quantity;
										}, 0),
									)}
								</span>
							</div>
							<div className="as-grid">
								{grouped[cat].map((asset) => {
									const currentPrice = prices[asset.ticker] ?? 0;
									const marketValue = currentPrice * asset.quantity;
									const costBasis = asset.avg_price_cents * asset.quantity;
									const profit = marketValue - costBasis;
									const isPositive = profit >= 0;

									return (
										<article
											key={asset.ticker}
											className={`as-card ${isPositive ? "is-up" : "is-down"}`}
										>
											<div className="as-card-top">
												<h3>{asset.ticker}</h3>
												{isPositive ? (
													<ArrowUpRight size={15} />
												) : (
													<ArrowDownRight size={15} />
												)}
											</div>
											<p className="as-name">{asset.name}</p>
											<p className="as-sector">
												{asset.sub_category || asset.sector}
											</p>
											<div className="as-stats">
												<div>
													<span>Qty</span>
													<strong>{asset.quantity}</strong>
												</div>
												<div>
													<span>Avg</span>
													<strong>{centsToBrl(asset.avg_price_cents)}</strong>
												</div>
												<div>
													<span>Price</span>
													<strong>
														{currentPrice > 0 ? centsToBrl(currentPrice) : "—"}
													</strong>
												</div>
											</div>
											<div className="as-values">
												<strong>{centsToBrl(marketValue)}</strong>
												<span>
													{isPositive ? "+" : ""}
													{centsToBrl(profit)} (
													{profitPct(costBasis, marketValue)}%)
												</span>
											</div>
										</article>
									);
								})}
							</div>
						</section>
					))}

					{/* ── reallocation table ── */}
					{assets.length > 0 &&
						(() => {
							const targetTotal =
								assets.reduce((s, a) => s + (tickerTargets[a.ticker] ?? 0), 0) +
								(cashInAccounts > 0 ? (tickerTargets[CASH_KEY] ?? 0) : 0);
							const saveTarget = (key: string, raw: string) => {
								const val = Number.parseFloat(raw) || 0;
								const next = { ...tickerTargets, [key]: val };
								setTickerTargets(next);
								saveTickerTargets(next);
							};
							const tone = (v: number) => (v >= 0 ? "is-positive" : "is-negative");
							const targetInput = (key: string, value: number) => (
								<input
									type="number"
									step="0.1"
									min="0"
									max="100"
									defaultValue={value}
									onBlur={(e) => saveTarget(key, e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter") (e.target as HTMLInputElement).blur();
									}}
								/>
							);

							return (
								<section className="as-realloc">
									<div className="as-realloc-head">
										<div>
											<h2>
												<ListChecks size={15} />
												Reallocation Table
											</h2>
										</div>
										<span
											className={`as-target ${Math.abs(targetTotal - 100) < 0.05 ? "is-ok" : "is-off"}`}
										>
											Target: <strong>{targetTotal.toFixed(1)}%</strong>
										</span>
									</div>
									<table>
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
										<th className="num">Δ Qty</th>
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
												// shares to buy (+) or sell (-) to land on the target
												const deltaQty =
													currentPrice > 0
														? Math.round(idealValue / currentPrice) - asset.quantity
														: null;

												return (
													<tr key={asset.ticker}>
														<td className="as-ticker">{asset.ticker}</td>
														<td className="num">{asset.quantity}</td>
														<td className="num">
															{centsToBrl(asset.avg_price_cents)}
														</td>
														<td className="num">
															{currentPrice > 0 ? centsToBrl(currentPrice) : "—"}
														</td>
														<td className="num is-input">
															{targetInput(asset.ticker, targetPct)}
														</td>
														<td className="num">{actualPct.toFixed(1)}%</td>
														<td className="num is-strong">
															{centsToBrl(idealValue)}
														</td>
														<td className={`num ${tone(diff)}`}>
															{diff >= 0 ? "+" : ""}
															{centsToBrl(diff)}
														</td>
														<td className={`num ${tone(deltaPct)}`}>
															{deltaPct >= 0 ? "+" : ""}
															{deltaPct.toFixed(1)}%
														</td>
														{deltaQty === null ? (
															<td className="num">—</td>
														) : deltaQty === 0 ? (
															<td className="num">OK</td>
														) : (
															<td className={`num is-strong ${tone(deltaQty)}`}>
																{deltaQty > 0 ? "buy " : "sell "}
																{Math.abs(deltaQty)}
															</td>
														)}
													</tr>
												);
											})}
											{cashInAccounts > 0 &&
												(() => {
													const targetPct = tickerTargets[CASH_KEY] ?? 0;
													const actualPct =
														planTotal > 0
															? (cashInAccounts / planTotal) * 100
															: 0;
													const idealValue = (targetPct / 100) * planTotal;
													const diff = idealValue - cashInAccounts;
													const deltaPct = (diff / cashInAccounts) * 100;

													return (
														<tr key={CASH_KEY} className="is-cash">
															<td className="as-ticker">
																Cash <em>({centsToBrl(cashInAccounts)})</em>
															</td>
															<td className="num">—</td>
															<td className="num">—</td>
															<td className="num">—</td>
															<td className="num is-input">
																{targetInput(CASH_KEY, targetPct)}
															</td>
															<td className="num">{actualPct.toFixed(1)}%</td>
															<td className="num is-strong">
																{centsToBrl(idealValue)}
															</td>
															<td className={`num ${tone(diff)}`}>
																{diff >= 0 ? "+" : ""}
																{centsToBrl(diff)}
															</td>
															<td className={`num ${tone(deltaPct)}`}>
																{deltaPct >= 0 ? "+" : ""}
																{deltaPct.toFixed(1)}%
															</td>
															<td className="num">—</td>
														</tr>
													);
												})()}
										</tbody>
									</table>
								</section>
							);
						})()}
				</div>
			)}

			{/* ── trades view ── */}
			{view === "trades" && (
				<div className="tl-content">
					<div className="tl-head">
						<div className="tl-title">
							<h1>Trades Log</h1>
						</div>
						<div className="tl-actions">
							<span className="tl-count">
								{copy.trades.filtered(trades.length)}
							</span>
						</div>
					</div>

					<section className="tl-card">
						<table>
							<thead>
								<tr>
									<th>Date</th>
									<th>Ticker</th>
									<th className="is-center">Qty</th>
									<th className="is-right">Price</th>
									<th className="is-right">Total</th>
									<th className="is-right">Fees</th>
									<th className="is-right">IRRF</th>
									<th className="is-center">Broker</th>
									<th />
								</tr>
							</thead>
							<tbody>
								{trades.map((t) => (
									<tr key={t.id} className={t.quantity > 0 ? "" : "is-sell"}>
										<td className="is-date">
											{t.date.slice(8)}/{t.date.slice(5, 7)}/
											{t.date.slice(0, 4)}
										</td>
										<td className="is-ticker">{t.ticker}</td>
										<td
											className={`is-center ${t.quantity > 0 ? "is-buy" : "is-sellqty"}`}
										>
											{t.quantity > 0 ? `+${t.quantity}` : t.quantity}
										</td>
										<td className="is-right">{centsToBrl(t.price_cents)}</td>
										<td className="is-right is-total">
											{centsToBrl(t.total_cents)}
										</td>
										<td className="is-right is-muted">
											{t.fees_cents > 0 ? centsToBrl(t.fees_cents) : "—"}
										</td>
										<td className="is-right is-muted">
											{t.irrf_cents > 0 ? centsToBrl(t.irrf_cents) : "—"}
										</td>
										<td className="is-center is-muted">{t.broker}</td>
										<td className="is-del">
											<button
												type="button"
												onClick={() => handleDeleteTrade(t.id)}
												aria-label={`Delete trade ${t.ticker}`}
											>
												<X size={12} />
											</button>
										</td>
									</tr>
								))}
								{trades.length === 0 && (
									<tr>
										<td colSpan={9} className="is-empty">
											No trades to show.
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</section>
				</div>
			)}

			{/* ── papers view ── */}
			{view === "papers" && (
				<div className="pp-content">
					<div className="pp-head">
						<button
							type="button"
							className="pp-add"
							onClick={() => setShowAddPaper(true)}
						>
							+ Add Paper
						</button>
						<span className="pp-count">
							{copy.papers.count(papers.length)}
						</span>
					</div>

					<section className="pp-card">
						<table>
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
										<td className="is-ticker">{p.ticker}</td>
										<td className="is-name">{p.name}</td>
										<td className="is-category">{p.category}</td>
										<td>
											<input
												type="text"
												defaultValue={p.sector}
												onBlur={(e) =>
													updatePaper(p.ticker, { sector: e.target.value })
												}
											/>
										</td>
										<td>
											<input
												type="text"
												defaultValue={p.sub_category}
												onBlur={(e) =>
													updatePaper(p.ticker, {
														sub_category: e.target.value,
													})
												}
											/>
										</td>
										<td className="is-del">
											<button
												type="button"
												onClick={() => handleDeletePaper(p.ticker)}
												aria-label={`Delete ${p.ticker}`}
											>
												<X size={12} />
											</button>
										</td>
									</tr>
								))}
								{papers.length === 0 && (
									<tr>
										<td colSpan={6} className="is-empty">
											No papers registered yet.
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</section>
				</div>
			)}

			{/* ── earnings view ── */}
			{view === "earnings" &&
				(() => {
					const filteredEarnings = earnings.filter(
						(e) => e.date.slice(0, 7) === earningsMonth,
					);
					const earningsTotal = filteredEarnings.reduce(
						(s, e) => s + e.total_cents,
						0,
					);
					return (
						<div className="ea-content">
							<div className="ea-head">
								<span className="ea-total">
									{copy.earningsTotal}
									<strong>{centsToBrl(earningsTotal)}</strong>
								</span>
								<div className="ea-month">
									<button
										type="button"
										onClick={() => setEarningsMonth(prevMonth(earningsMonth))}
										aria-label="Previous month"
									>
										<ChevronLeft size={14} />
									</button>
									<span>{formatMonthLong(earningsMonth)}</span>
									<button
										type="button"
										onClick={() =>
											setEarningsMonth(nextEarningsMonth(earningsMonth))
										}
										aria-label="Next month"
									>
										<ChevronRight size={14} />
									</button>
								</div>
								<button
									type="button"
									className="ea-add"
									onClick={() => setShowAddEarning(true)}
								>
									+ Add Earning
								</button>
							</div>

							<section className="ea-card">
								<table>
									<thead>
										<tr>
											<th>Date</th>
											<th>Ticker</th>
											<th className="is-center">Type</th>
											<th className="is-center">Qty</th>
											<th className="is-right">Per Share</th>
											<th className="is-right">Total</th>
											<th className="is-center">Broker</th>
											<th />
										</tr>
									</thead>
									<tbody>
										{filteredEarnings.map((e) => (
											<tr key={e.id}>
												<td className="is-date">{formatDate(e.date)}</td>
												<td className="is-ticker">{e.ticker}</td>
												<td className="is-center">
													<i
														className={`ea-type ${e.type.toLowerCase().replace(" ", "-")}`}
													>
														{e.type}
													</i>
												</td>
												<td className="is-center is-qty">{e.quantity}</td>
												<td className="is-right is-per">
													{centsToBrl(e.price_cents)}
												</td>
												<td className="is-right is-total">
													{centsToBrl(e.total_cents)}
												</td>
												<td className="is-center is-muted">{e.broker}</td>
												<td className="is-del">
													<button
														type="button"
														onClick={() => handleDeleteEarning(e)}
														aria-label={`Delete earning ${e.ticker}`}
													>
														<X size={12} />
													</button>
												</td>
											</tr>
										))}
										{filteredEarnings.length === 0 && (
											<tr>
												<td colSpan={8} className="is-empty">
													No earnings for {formatMonthLong(earningsMonth)}.
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</section>
						</div>
					);
				})()}

			{view === "taxes" && <Taxes />}
			{view === "fixed-income" && <FixedIncome />}
			{view === "crypto" && <Crypto />}
			{view === "cashflow" && <MonthlyCashFlow />}
		</main>
	);
};

export default Assets;
