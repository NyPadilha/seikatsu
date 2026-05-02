import { RefreshCw } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { centsToBrl } from "../../services/formats";
import { fetchPrices, getBrapiToken } from "../../services/investmentsHelper";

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
		<main id="first-allocation">
			<div className="fa1-top">
				{/* ── Settings card ── */}
				<div className="fa1-card fa1-settings-card">
					<p className="fa1-card-title">Settings</p>

					<div className="fa1-field">
						<label htmlFor="fa1-total">Total to invest</label>
						<div className="fa1-input-wrap">
							<span>R$</span>
							<input
								id="fa1-total"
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
					</div>

					<div className="fa1-field">
						<label htmlFor="fa1-num">Number of stocks</label>
						<input
							id="fa1-num"
							type="number"
							min={1}
							max={100}
							value={numAssets}
							onChange={(e) => handleNumAssetsChange(Number(e.target.value))}
						/>
					</div>

					{validTotal && valuePerAssetCents > 0 && (
						<div className="fa1-value-per">
							<span>Value / Stock</span>
							<strong>{centsToBrl(valuePerAssetCents)}</strong>
						</div>
					)}

					<button
						type="button"
						className="fa1-fetch-btn"
						onClick={handleFetch}
						disabled={loading || filledTickers.length === 0}
					>
						<RefreshCw size={13} className={loading ? "fa1-spin" : ""} />
						{loading ? "Fetching prices…" : "Get Prices"}
					</button>

					{error && <div className="fa1-error">{error}</div>}
				</div>

				{/* ── Tickers card ── */}
				<div className="fa1-card fa1-tickers-card">
					<p className="fa1-card-title">Stocks</p>
					<div className="fa1-tickers">
						{state.tickers.map((entry, i) => (
							<div key={entry.id} className="fa1-ticker-item">
								<span className="fa1-ticker-num">{i + 1}</span>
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
							</div>
						))}
					</div>
				</div>
			</div>

			{/* ── Results card ── */}
			{hasResults && (
				<div className="fa1-card fa1-results-card">
					<p className="fa1-card-title">Allocation</p>
					<table className="fa1-table">
						<thead>
							<tr>
								<th>#</th>
								<th>Stock</th>
								<th>Current Price</th>
								<th>Qty to Buy</th>
								<th>Cost</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((row, i) => (
								<tr
									key={row.ticker}
									className={row.priceCents === null ? "fa1-no-price" : ""}
								>
									<td className="fa1-idx">{i + 1}</td>
									<td className="fa1-ticker-cell">{row.ticker}</td>
									<td>
										{row.priceCents !== null ? centsToBrl(row.priceCents) : "—"}
									</td>
									<td className="fa1-qty">
										{row.priceCents !== null ? row.quantity : "—"}
									</td>
									<td className="fa1-cost">
										{row.priceCents !== null ? centsToBrl(row.costCents) : "—"}
									</td>
								</tr>
							))}
						</tbody>
						<tfoot>
							<tr className="fa1-total-row">
								<td colSpan={3} />
								<td>Total allocated</td>
								<td className="fa1-cost">{centsToBrl(totalAllocated)}</td>
							</tr>
							{validTotal && (
								<tr className="fa1-leftover-row">
									<td colSpan={3} />
									<td>Leftover</td>
									<td className="fa1-cost">
										{centsToBrl(totalAmountCents - totalAllocated)}
									</td>
								</tr>
							)}
						</tfoot>
					</table>
				</div>
			)}
		</main>
	);
};

export default FirstAllocation;
