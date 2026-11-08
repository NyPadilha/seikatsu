import {
	RefreshCw,
	Scale,
	Settings,
	ShoppingCart,
	SlidersHorizontal,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { centsToBrl } from "../../services/formats";
import { fetchPrices, getBrapiToken } from "../../services/investmentsHelper";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";

const LS_KEY = "first-allocation-state";

interface TickerEntry {
	id: string;
	value: string;
}

interface AllocState {
	totalAmount: string;
	tickers: TickerEntry[];
}

let _nextId = 0;
const newId = () => `t${++_nextId}`;

const defaultState = (): AllocState => ({
	totalAmount: "",
	tickers: [{ id: newId(), value: "" }],
});

const loadState = (): AllocState => {
	try {
		const raw = JSON.parse(localStorage.getItem(LS_KEY) ?? "null");
		if (!raw) return defaultState();
		// migrate old format (plain string array)
		if (Array.isArray(raw.tickers) && typeof raw.tickers[0] === "string") {
			return {
				...raw,
				tickers: (raw.tickers as string[]).map((v) => ({
					id: newId(),
					value: v,
				})),
			};
		}
		return raw as AllocState;
	} catch {
		return defaultState();
	}
};

interface RowResult {
	ticker: string;
	priceCents: number | null;
	quantity: number;
	costCents: number;
}

const FirstAllocation: React.FC = () => {
	const theme = useTheme();
	const copy = themeCopy(theme).firstAllocation;
	const [state, setState] = useState<AllocState>(loadState);
	const [numAssets, setNumAssets] = useState<number>(() => {
		const s = loadState();
		return s.tickers.length || 1;
	});
	const [prices, setPrices] = useState<Record<string, number>>({});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const tickerRefs = useRef<(HTMLInputElement | null)[]>([]);

	// persist to localStorage on every change
	useEffect(() => {
		localStorage.setItem(LS_KEY, JSON.stringify(state));
	}, [state]);

	const totalAmountCents = Math.round(
		Number(state.totalAmount.replace(",", ".")) * 100,
	);
	const validTotal = totalAmountCents > 0;

	// Sync tickers array length when numAssets changes
	const handleNumAssetsChange = (n: number) => {
		const clamped = Math.max(1, Math.min(100, n));
		setNumAssets(clamped);
		setState((prev) => {
			const tickers = [...prev.tickers];
			while (tickers.length < clamped) tickers.push({ id: newId(), value: "" });
			return { ...prev, tickers: tickers.slice(0, clamped) };
		});
	};

	const handleTickerChange = (idx: number, val: string) => {
		setState((prev) => {
			const tickers = [...prev.tickers];
			tickers[idx] = { ...tickers[idx], value: val.toUpperCase().trim() };
			return { ...prev, tickers };
		});
	};

	const handleFetch = async () => {
		const filled = state.tickers.filter((t) => t.value.length > 0);
		if (filled.length === 0) return;
		if (!getBrapiToken()) {
			setError("No BRAPI token set. Add it in the Assets page.");
			return;
		}
		setError(null);
		setLoading(true);
		const pm = await fetchPrices(filled.map((t) => t.value));
		setPrices(pm);
		setLoading(false);
	};

	// ── derived results ──
	const filledTickers = state.tickers.filter((t) => t.value.length > 0);
	const valuePerAssetCents =
		filledTickers.length > 0
			? Math.floor(totalAmountCents / filledTickers.length)
			: 0;

	const rows: RowResult[] = filledTickers.map((entry) => {
		const ticker = entry.value;
		const priceCents = prices[ticker] ?? null;
		if (!priceCents || priceCents === 0) {
			return { ticker, priceCents, quantity: 0, costCents: 0 };
		}
		const quantity = Math.floor(valuePerAssetCents / priceCents);
		return {
			ticker,
			priceCents,
			quantity,
			costCents: quantity * priceCents,
		};
	});

	const totalAllocated = rows.reduce((s, r) => s + r.costCents, 0);
	const hasResults = rows.some((r) => r.priceCents !== null);

	return (
		<main id="first-allocation-v2">
			<div className="fa-content">
				{/* ── nav ── */}
				<div className="fa-top">
					<span className="fa-tag">
						<Scale size={12} />
						{copy.tag}
					</span>
				</div>

				<div className="fa-row">
					{/* ── Settings card ── */}
					<section className="fa-card fa-settings">
						<div className="fa-head">
							<h2>
								<Settings size={13} />
								Settings
							</h2>
							<span>{copy.params}</span>
						</div>

						<label className="fa-field" htmlFor="fa-total">
							<span>Total to invest</span>
							<div className="fa-money">
								<em>R$</em>
								<input
									id="fa-total"
									type="number"
									step="0.01"
									placeholder="5000.00"
									value={state.totalAmount}
									onChange={(e) =>
										setState((prev) => ({
											...prev,
											totalAmount: e.target.value,
										}))
									}
								/>
							</div>
						</label>

						<label className="fa-field" htmlFor="fa-num">
							<span>Number of stocks</span>
							<input
								id="fa-num"
								type="number"
								min={1}
								max={100}
								value={numAssets}
								onChange={(e) => handleNumAssetsChange(Number(e.target.value))}
							/>
						</label>

						<div className="fa-per">
							<span>Value / Stock Target:</span>
							<strong>
								{validTotal && valuePerAssetCents > 0
									? centsToBrl(valuePerAssetCents)
									: "—"}
							</strong>
						</div>

						<button
							type="button"
							className="fa-fetch"
							onClick={handleFetch}
							disabled={loading || filledTickers.length === 0}
						>
							<RefreshCw size={13} className={loading ? "is-spinning" : ""} />
							{loading ? "Fetching prices…" : "Get Prices & Optimize"}
						</button>

						{error && <div className="fa-error">{error}</div>}
					</section>

					{/* ── Tickers card ── */}
					<section className="fa-card fa-tickers">
						<div className="fa-head">
							<h2>
								<SlidersHorizontal size={13} />
								Stocks Target Selection
							</h2>
							<span>Active Tickers</span>
						</div>
						<p className="fa-sub">{copy.tickersSub}</p>

						<div className="fa-ticker-list">
							{state.tickers.map((entry, i) => (
								<label key={entry.id} className="fa-ticker">
									<em>{i + 1}</em>
									<input
										ref={(el) => {
											tickerRefs.current[i] = el;
										}}
										type="text"
										placeholder="VALE3"
										maxLength={8}
										value={entry.value}
										onChange={(e) => handleTickerChange(i, e.target.value)}
										onKeyDown={(e) => {
											if (e.key === "Enter" && i < state.tickers.length - 1) {
												tickerRefs.current[i + 1]?.focus();
											}
										}}
									/>
								</label>
							))}
						</div>
					</section>
				</div>

				{/* ── Results card ── */}
				{hasResults && (
					<section className="fa-card fa-plan">
						<div className="fa-plan-head">
							<div>
								<h2>Allocation Execution Plan</h2>
								<p>{copy.planSub}</p>
							</div>
							<span className="fa-ready">
								<ShoppingCart size={13} />
								Order Plan Ready
							</span>
						</div>

						<table className="fa-table">
							<thead>
								<tr>
									<th>#</th>
									<th>Stock Ticker</th>
									<th>Current Price</th>
									<th>Qty to Buy</th>
									<th>Cost Outlay</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((row, i) => (
									<tr
										key={row.ticker}
										className={row.priceCents === null ? "is-no-price" : ""}
									>
										<td className="is-idx">{i + 1}</td>
										<td className="is-ticker">{row.ticker}</td>
										<td className="is-price">
											{row.priceCents !== null
												? centsToBrl(row.priceCents)
												: "—"}
										</td>
										<td className="is-qty">
											{row.priceCents !== null ? row.quantity : "—"}
										</td>
										<td className="is-cost">
											{row.priceCents !== null ? centsToBrl(row.costCents) : "—"}
										</td>
									</tr>
								))}
							</tbody>
						</table>

						<div className="fa-total">
							<span>Total Allocated:</span>
							<strong>{centsToBrl(totalAllocated)}</strong>
						</div>
						{validTotal && (
							<div className="fa-leftover">
								<span>{copy.leftover}</span>
								<strong>{centsToBrl(totalAmountCents - totalAllocated)}</strong>
							</div>
						)}
					</section>
				)}
			</div>
		</main>
	);
};

export default FirstAllocation;
