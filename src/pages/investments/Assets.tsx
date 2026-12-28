import { ChevronLeft, ChevronRight, FileUp, Search, Settings, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import papersData from "../../assets/papers.json";
import AddEarningModal from "../../components/investments/AddEarningModal";
import AddPaperModal from "../../components/investments/AddPaperModal";
import BrokerageNoteModal from "../../components/investments/BrokerageNoteModal";
import {
	adjustAccountBalance,
	getActiveAccounts,
} from "../../services/db/finance";
import { getJsonSetting, setSetting } from "../../services/settings";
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

const CASH_KEY = "__CASH__";
const loadTickerTargets = (): Record<string, number> =>
	getJsonSetting("ticker_targets", {});
const saveTickerTargets = (t: Record<string, number>) =>
	setSetting("ticker_targets", JSON.stringify(t));
import type {
	Account,
	AssetCategory,
	AssetWithPaper,
	Earning,
	Paper,
	Trade,
} from "../../types/IFinance";
import { formatMonthLong } from "../../services/dates";

export type AssetsView =
	| "assets"
	| "fixed-income"
	| "crypto"
	| "trades"
	| "taxes"
	| "earnings"
	| "cashflow"
	| "papers";


// how many search results the Paper List shows at once
const PAPER_RESULTS = 50;

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const Assets: React.FC<{ view: AssetsView }> = ({ view }) => {
	const copy = { ...COPY.invAssets, trades: COPY.trades };
	const [assets, setAssets] = useState<AssetWithPaper[]>([]);
	const [trades, setTrades] = useState<Trade[]>([]);
	const [papers, setPapers] = useState<Paper[]>([]);
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [showBrokerageModal, setShowBrokerageModal] = useState(false);
	const [showAddPaper, setShowAddPaper] = useState(false);
	const [investmentAccounts, setInvestmentAccounts] = useState<Account[]>([]);
	const [noToken, setNoToken] = useState(false);
	const [earnings, setEarnings] = useState<Earning[]>([]);
	const [paperQuery, setPaperQuery] = useState("");
	const [showAddEarning, setShowAddEarning] = useState(false);
	const [earningsMonth, setEarningsMonth] = useState(toYYYYMM(new Date()));
	const [tickerTargets, setTickerTargets] = useState<Record<string, number>>(loadTickerTargets);
	const [loaded, setLoaded] = useState(false);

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
		setLoaded(true);
		// fetch prices for current assets
		if (a.length > 0) {
			const token = getBrapiToken();
			if (!token) {
				setNoToken(true); // live prices need the token set in Settings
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
			await adjustAccountBalance(account.id, -earning.total_cents);
		}
		fetchAll();
	};

	// 1,022 papers are too many to scroll: the Paper List shows what the search finds
	const paperQ = paperQuery.trim().toLowerCase();
	const foundPapers = paperQ
		? papers.filter(
				(p) =>
					p.ticker.toLowerCase().includes(paperQ) ||
					p.name.toLowerCase().includes(paperQ),
			)
		: [];
	const shownPapers = foundPapers.slice(0, PAPER_RESULTS);

	// the trade log, a month to a page (it comes newest first)
	const tradeMonths = useMemo(() => {
		const out: { month: string; trades: Trade[]; bought: number; sold: number }[] = [];
		for (const t of trades) {
			const month = t.date.slice(0, 7);
			let g = out[out.length - 1];
			if (!g || g.month !== month) {
				g = { month, trades: [], bought: 0, sold: 0 };
				out.push(g);
			}
			g.trades.push(t);
			if (t.quantity > 0) g.bought += t.total_cents;
			else g.sold += t.total_cents;
		}
		return out;
	}, [trades]);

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
			{showAddPaper && <AddPaperModal onAdd={fetchAll} onClose={() => setShowAddPaper(false)} />}
			{showAddEarning && (
				<AddEarningModal
					accounts={investmentAccounts}
					onSave={fetchAll}
					onClose={() => setShowAddEarning(false)}
				/>
			)}

			{/* ── stock actions: brokerage notes and live prices ── */}
			{(view === "assets" || view === "trades") && (
				<div className="iv-bar as-nav">
					<span className="iv-sum">
						Assets value <strong>{centsToBrl(totalValue)}</strong>
					</span>
					{noToken && (
						<Link to="/settings" className="as-token-hint">
							<Settings size={14} /> Add a brapi token for live prices
						</Link>
					)}
					<button type="button" className="iv-btn" onClick={() => setShowBrokerageModal(true)}>
						<FileUp size={14} /> Upload note
					</button>
				</div>
			)}

			{/* ── assets view: each category a column of its holdings ── */}
			{view === "assets" && (
				<div className="as-content">
					{!loaded && <div className="iv-empty">Reading the holdings…</div>}
					{loaded && Object.keys(grouped).length === 0 && (
						<div className="iv-empty">No assets yet. Import a brokerage note to get started.</div>
					)}
					<div className="as-board">
						{CATEGORIES.filter((c) => grouped[c]).map((cat) => (
							<section key={cat} className="iv-panel as-category">
								<header className="as-category-head">
									<h2 className="iv-heading">{cat}</h2>
									<strong>
										{centsToBrl(
											grouped[cat].reduce((s, a) => {
												const price = prices[a.ticker] ?? a.avg_price_cents;
												return s + price * a.quantity;
											}, 0),
										)}
									</strong>
									<em>{plural(grouped[cat].length, "holding", "holdings")}</em>
								</header>
								{grouped[cat].map((asset) => {
									const currentPrice = prices[asset.ticker] ?? 0;
									const hasPrice = currentPrice > 0;
									const marketValue = currentPrice * asset.quantity;
									const costBasis = asset.avg_price_cents * asset.quantity;
									const profit = marketValue - costBasis;
									const isPositive = profit >= 0;

									return (
										<article
											key={asset.ticker}
											className={`as-holding ${hasPrice ? (isPositive ? "is-up" : "is-down") : "is-unpriced"}`}
										>
											<div className="as-holding-top">
												<h3>
													<i />
													{asset.ticker}
												</h3>
												<strong>{hasPrice ? centsToBrl(marketValue) : "—"}</strong>
											</div>
											<div className="as-holding-mid">
												<span className="as-name">{asset.name}</span>
												<span className="as-profit">
													{hasPrice ? (
														<>
															{isPositive ? "+" : ""}
															{centsToBrl(profit)} ({profitPct(costBasis, marketValue)}%)
														</>
													) : (
														"no live price"
													)}
												</span>
											</div>
											<div className="as-stats">
												<span>
													{asset.quantity} <em>at</em> {centsToBrl(asset.avg_price_cents)} <em>average</em>
												</span>
												<span>
													<em>now</em> {hasPrice ? centsToBrl(currentPrice) : "—"}
												</span>
											</div>
											{(asset.sub_category || asset.sector) && (
												<p className="as-sector">{asset.sub_category || asset.sector}</p>
											)}
										</article>
									);
								})}
							</section>
						))}
					</div>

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
									aria-label={`${key === CASH_KEY ? "Cash" : key} target %`}
									onBlur={(e) => saveTarget(key, e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter") (e.target as HTMLInputElement).blur();
									}}
								/>
							);

							return (
								<section className="iv-panel as-realloc">
									<header className="as-realloc-head">
										<h2 className="iv-heading">Reallocation</h2>
										<span className={`iv-badge ${Math.abs(targetTotal - 100) < 0.05 ? "is-ok" : "is-under"}`}>
											Target {targetTotal.toFixed(1)}%
										</span>
									</header>
									<table className="iv-table">
										<thead>
											<tr>
												<th>Ticker</th>
												<th className="num">Qty</th>
												<th className="num">Avg</th>
												<th className="num">Price</th>
												<th className="mid">Target %</th>
												<th className="num">Actual %</th>
												<th className="num">Ideal value</th>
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
												const actualPct = planTotal > 0 ? (marketValue / planTotal) * 100 : 0;
												const idealValue = (targetPct / 100) * planTotal;
												const diff = idealValue - marketValue;
												const deltaPct = marketValue > 0 ? (diff / marketValue) * 100 : 0;
												// shares to buy (+) or sell (-) to land on the target
												const deltaQty =
													currentPrice > 0 ? Math.round(idealValue / currentPrice) - asset.quantity : null;

												return (
													<tr key={asset.ticker}>
														<td className="iv-label">{asset.ticker}</td>
														<td className="num">{asset.quantity}</td>
														<td className="num is-quiet">{centsToBrl(asset.avg_price_cents)}</td>
														<td className="num">{currentPrice > 0 ? centsToBrl(currentPrice) : "—"}</td>
														<td className="mid">{targetInput(asset.ticker, targetPct)}</td>
														<td className="num">{actualPct.toFixed(1)}%</td>
														<td className="num is-strong">{centsToBrl(idealValue)}</td>
														<td className={`num ${tone(diff)}`}>
															{diff >= 0 ? "+" : ""}
															{centsToBrl(diff)}
														</td>
														<td className={`num ${tone(deltaPct)}`}>
															{deltaPct >= 0 ? "+" : ""}
															{deltaPct.toFixed(1)}%
														</td>
														{deltaQty === null ? (
															<td className="num is-quiet">—</td>
														) : deltaQty === 0 ? (
															<td className="num as-ok">in place</td>
														) : (
															<td className={`num as-move ${tone(deltaQty)}`}>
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
													const actualPct = planTotal > 0 ? (cashInAccounts / planTotal) * 100 : 0;
													const idealValue = (targetPct / 100) * planTotal;
													const diff = idealValue - cashInAccounts;
													const deltaPct = (diff / cashInAccounts) * 100;

													return (
														<tr key={CASH_KEY} className="is-cash">
															<td className="iv-label">
																Cash <em>{centsToBrl(cashInAccounts)}</em>
															</td>
															<td className="num is-quiet">—</td>
															<td className="num is-quiet">—</td>
															<td className="num is-quiet">—</td>
															<td className="mid">{targetInput(CASH_KEY, targetPct)}</td>
															<td className="num">{actualPct.toFixed(1)}%</td>
															<td className="num is-strong">{centsToBrl(idealValue)}</td>
															<td className={`num ${tone(diff)}`}>
																{diff >= 0 ? "+" : ""}
																{centsToBrl(diff)}
															</td>
															<td className={`num ${tone(deltaPct)}`}>
																{deltaPct >= 0 ? "+" : ""}
																{deltaPct.toFixed(1)}%
															</td>
															<td className="num is-quiet">—</td>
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

			{/* ── trades view: the log, a month at a time ── */}
			{view === "trades" && (
				<section className="iv-panel tl-ledger">
					<header className="tl-head">
						<h2 className="iv-heading">The trade log</h2>
						<span className="tl-count">{copy.trades.filtered(trades.length)}</span>
					</header>
					<table className="iv-table tl-table">
						<thead>
							<tr>
								<th className="tl-day">Day</th>
								<th>Ticker</th>
								<th className="num">Qty</th>
								<th className="num">Price</th>
								<th className="num">Total</th>
								<th className="num">Fees</th>
								<th className="num">IRRF</th>
								<th className="mid">Broker</th>
								<th className="iv-tools" />
							</tr>
						</thead>
						{tradeMonths.map((g) => (
							<tbody key={g.month}>
								<tr className="tl-month">
									<td colSpan={9}>
										<span>{formatMonthLong(g.month)}</span>
										<em>
											{plural(g.trades.length, "trade", "trades")}
											{g.bought > 0 && (
												<>
													{" · bought "}
													<b className="is-positive">{centsToBrl(g.bought)}</b>
												</>
											)}
											{g.sold > 0 && (
												<>
													{" · sold "}
													<b className="is-negative">{centsToBrl(g.sold)}</b>
												</>
											)}
										</em>
									</td>
								</tr>
								{g.trades.map((t) => (
									<tr key={t.id} className={t.quantity > 0 ? "is-buy" : "is-sell"}>
										<td className="tl-day">{t.date.slice(8)}</td>
										<td className="iv-label">
											<i />
											{t.ticker}
										</td>
										<td className="num tl-qty">{t.quantity > 0 ? `+${t.quantity}` : `−${-t.quantity}`}</td>
										<td className="num">{centsToBrl(t.price_cents)}</td>
										<td className="num is-strong">{centsToBrl(t.total_cents)}</td>
										<td className="num is-quiet">{t.fees_cents > 0 ? centsToBrl(t.fees_cents) : "—"}</td>
										<td className="num is-quiet">{t.irrf_cents > 0 ? centsToBrl(t.irrf_cents) : "—"}</td>
										<td className="mid is-quiet">{t.broker}</td>
										<td className="iv-tools">
											<button
												type="button"
												onClick={() => handleDeleteTrade(t.id)}
												aria-label={`Delete trade ${t.ticker}`}
											>
												<X size={14} />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						))}
						{trades.length === 0 && (
							<tbody>
								<tr>
									<td colSpan={9} className="is-empty">
										{loaded ? "No trades yet. Import a brokerage note to begin the log." : "Reading the trade log…"}
									</td>
								</tr>
							</tbody>
						)}
					</table>
				</section>
			)}

			{/* ── papers view: the register of tickers ── */}
			{view === "papers" && (
				<div className="pp-content">
					<header className="pp-head">
						<label className="pp-find">
							<Search size={18} />
							<input
								type="search"
								className="pp-search"
								placeholder="Search a ticker or name"
								value={paperQuery}
								onChange={(e) => setPaperQuery(e.target.value)}
								autoFocus
							/>
						</label>
						<span className="pp-count">{loaded ? copy.papers.count(papers.length) : "counting…"}</span>
						<button type="button" className="iv-btn" onClick={() => setShowAddPaper(true)}>
							+ Add paper
						</button>
					</header>

					<section className="iv-panel pp-register">
						<table className="iv-table">
							<thead>
								<tr>
									<th>Ticker</th>
									<th>Name</th>
									<th>Category</th>
									<th>Sector</th>
									<th>Sub category</th>
									<th className="iv-tools" />
								</tr>
							</thead>
							<tbody>
								{shownPapers.map((p) => (
									<tr key={p.ticker}>
										<td className="iv-label">{p.ticker}</td>
										<td className="pp-name">{p.name}</td>
										<td className="pp-category">{p.category}</td>
										<td className="pp-edit">
											<input
												type="text"
												defaultValue={p.sector}
												aria-label={`${p.ticker} sector`}
												onBlur={(e) => updatePaper(p.ticker, { sector: e.target.value })}
											/>
										</td>
										<td className="pp-edit">
											<input
												type="text"
												defaultValue={p.sub_category}
												aria-label={`${p.ticker} sub category`}
												onBlur={(e) =>
													updatePaper(p.ticker, {
														sub_category: e.target.value,
													})
												}
											/>
										</td>
										<td className="iv-tools">
											<button
												type="button"
												onClick={() => handleDeletePaper(p.ticker)}
												aria-label={`Delete ${p.ticker}`}
											>
												<X size={14} />
											</button>
										</td>
									</tr>
								))}
								{shownPapers.length === 0 && (
									<tr>
										<td colSpan={6} className="is-empty">
											{paperQ
												? `No paper matches "${paperQuery.trim()}".`
												: "Search a ticker or name to see its paper."}
										</td>
									</tr>
								)}
								{foundPapers.length > shownPapers.length && (
									<tr>
										<td colSpan={6} className="is-empty">
											Showing {shownPapers.length} of {foundPapers.length}: type more to narrow it down.
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</section>
				</div>
			)}

			{/* ── earnings view: a year of months, and the one chosen ── */}
			{view === "earnings" &&
				(() => {
					const filteredEarnings = earnings.filter((e) => e.date.slice(0, 7) === earningsMonth);
					const earningsTotal = filteredEarnings.reduce((s, e) => s + e.total_cents, 0);
					const year = earningsMonth.slice(0, 4);
					const yearMonths = MONTH_SHORT.map((label, i) => {
						const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
						const sum = earnings.filter((e) => e.date.startsWith(ym)).reduce((s, e) => s + e.total_cents, 0);
						return { ym, label, sum };
					});
					const yearTotal = yearMonths.reduce((s, m) => s + m.sum, 0);
					return (
						<div className="ea-content">
							<header className="ea-head">
								<div className="ea-month">
									<button
										type="button"
										onClick={() => setEarningsMonth(prevMonth(earningsMonth))}
										aria-label="Previous month"
									>
										<ChevronLeft size={20} />
									</button>
									<h2>{formatMonthLong(earningsMonth)}</h2>
									<button
										type="button"
										onClick={() => setEarningsMonth(nextEarningsMonth(earningsMonth))}
										aria-label="Next month"
									>
										<ChevronRight size={20} />
									</button>
								</div>
								<span className="ea-total">
									{copy.earningsTotal} <strong>{centsToBrl(earningsTotal)}</strong>
								</span>
								<button type="button" className="iv-btn is-primary" onClick={() => setShowAddEarning(true)}>
									+ Add earning
								</button>
							</header>

							<nav className="ea-year" aria-label={`Earnings in ${year}`}>
								{yearMonths.map((m) => (
									<button
										key={m.ym}
										type="button"
										className={`ea-ym${m.ym === earningsMonth ? " is-active" : ""}${m.sum > 0 ? " has-some" : ""}`}
										onClick={() => setEarningsMonth(m.ym)}
									>
										<span>{m.label}</span>
										<em>{m.sum > 0 ? centsToBrl(m.sum) : "—"}</em>
									</button>
								))}
								<span className="ea-year-total">
									{year} <strong>{centsToBrl(yearTotal)}</strong>
								</span>
							</nav>

							<section className="iv-panel ea-ledger">
								<table className="iv-table">
									<thead>
										<tr>
											<th>Date</th>
											<th>Ticker</th>
											<th className="mid">Type</th>
											<th className="num">Qty</th>
											<th className="num">Per share</th>
											<th className="num">Total</th>
											<th className="mid">Broker</th>
											<th className="iv-tools" />
										</tr>
									</thead>
									<tbody>
										{filteredEarnings.map((e) => (
											<tr key={e.id}>
												<td className="is-quiet">{formatDate(e.date)}</td>
												<td className="iv-label">{e.ticker}</td>
												<td className="mid">
													<i className={`ea-type ${e.type.toLowerCase().replace(" ", "-")}`}>{e.type}</i>
												</td>
												<td className="num">{e.quantity}</td>
												<td className="num is-quiet">{centsToBrl(e.price_cents)}</td>
												<td className="num is-positive">{centsToBrl(e.total_cents)}</td>
												<td className="mid is-quiet">{e.broker}</td>
												<td className="iv-tools">
													<button
														type="button"
														onClick={() => handleDeleteEarning(e)}
														aria-label={`Delete earning ${e.ticker}`}
													>
														<X size={14} />
													</button>
												</td>
											</tr>
										))}
										{filteredEarnings.length === 0 && (
											<tr>
												<td colSpan={8} className="is-empty">
													{loaded ? `No earnings in ${formatMonthLong(earningsMonth)}.` : "Reading the earnings…"}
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
