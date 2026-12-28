import { invoke } from "@tauri-apps/api/core";
import { X } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
	getActiveAccounts,
	getTransactionsInRange,
	getTransfersInRange,
} from "../../services/db/finance";
import {
	getAllAssets,
	getAllCrypto,
	getAllFixedIncome,
	upsertMonthlyFlow,
} from "../../services/db/investments";
import { brlInputToCents } from "../../services/formats";
import { fetchPrices, getBrapiToken } from "../../services/investmentsHelper";
import {
	fmtBrl,
	monthRange,
	prevMonth,
	toYYYYMM,
} from "../../services/monthlyCashFlowHelper";
import { portfolioTotals } from "../../services/portfolio";

interface AddMonthModalProps {
	onSave: () => void;
	onClose: () => void;
}

const AddMonthModal: React.FC<AddMonthModalProps> = ({ onSave, onClose }) => {
	const now = new Date();
	const lastMonth = prevMonth(toYYYYMM(now));
	const [date, setDate] = useState(lastMonth);
	const [loading, setLoading] = useState(false);
	const [fetching, setFetching] = useState(false);

	// Auto-filled from DB
	const [receivedCents, setReceivedCents] = useState(0);
	const [investedCents, setInvestedCents] = useState(0);
	const [investmentsCents, setInvestmentsCents] = useState(0);

	// From API (editable)
	const [ibov, setIbov] = useState("");
	const [ifix, setIfix] = useState("");
	const [cdi, setCdi] = useState("");
	const [ipca, setIpca] = useState("");

	// today's prices, fetched once per opening rather than on every month change
	const prices = useRef<Record<string, number> | null>(null);

	// Auto-fetch DB data when date changes
	useEffect(() => {
		const load = async () => {
			const [start, end] = monthRange(date);
			const [txs, tfs, accs, assets, fixedIncome, crypto] = await Promise.all([
				getTransactionsInRange(start, end),
				getTransfersInRange(start, end),
				getActiveAccounts(),
				getAllAssets(),
				getAllFixedIncome(),
				getAllCrypto(),
			]);

			const investmentAccountIds = new Set(
				accs.filter((a) => a.type === "investment").map((a) => a.id),
			);

			const received = txs
				.filter((t) => t.type === "income")
				.reduce((s, t) => s + t.value_cents, 0);

			const invested = tfs
				.filter((t) => investmentAccountIds.has(t.to_account_id))
				.reduce((s, t) => s + t.value_cents, 0);

			// the app's one portfolio value: live prices, plus the broker cash
			prices.current ??= await fetchPrices(assets.map((a) => a.ticker));
			const portfolioValue = portfolioTotals(
				assets,
				fixedIncome,
				crypto,
				accs,
				prices.current,
			).total;

			setReceivedCents(received);
			setInvestedCents(invested);
			setInvestmentsCents(portfolioValue);
		};
		load();
	}, [date]);

	const handleFetchMarket = async () => {
		setFetching(true);
		try {
			const token = getBrapiToken();
			const data = await invoke<{
				ibov: number;
				ifix: number;
				cdi: number;
				ipca: number;
			}>("fetch_monthly_market_data", { token });
			if (data.ibov > 0) setIbov(data.ibov.toFixed(2));
			if (data.ifix > 0) setIfix(data.ifix.toFixed(2));
			if (data.cdi > 0) setCdi(data.cdi.toFixed(3));
			if (data.ipca > 0) setIpca(data.ipca.toFixed(2));
		} catch (e) {
			console.error("Failed to fetch market data:", e);
		}
		setFetching(false);
	};

	const handleSave = async () => {
		setLoading(true);
		await upsertMonthlyFlow({
			date,
			received_cents: receivedCents,
			invested_cents: investedCents,
			investments_cents: investmentsCents,
			ibov: Number.parseFloat(ibov) || 0,
			ifix: Number.parseFloat(ifix) || 0,
			cdi: Number.parseFloat(cdi) || 0,
			ipca: Number.parseFloat(ipca) || 0,
			profitability: 0, // computed on frontend
		});
		onSave();
		onClose();
		setLoading(false);
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal is-wide" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Add Month</h2>

				<label>
					<span>Month</span>
					<input
						type="month"
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				</label>

				<div className="cf-section-title">Auto-filled from your data</div>
				<div className="cf-auto-row">
					<div className="cf-auto-item">
						<span>Received</span>
						<strong>{fmtBrl(receivedCents)}</strong>
					</div>
					<div className="cf-auto-item">
						<span>Invested</span>
						<strong>{fmtBrl(investedCents)}</strong>
					</div>
					<div className="cf-auto-item">
						<span>Portfolio</span>
						<strong>{fmtBrl(investmentsCents)}</strong>
					</div>
				</div>
				<p className="cf-modal-desc">
					Values are auto-filled from your data. Override if needed.
				</p>
				<label>
					<span>Invested (R$) — override if needed</span>
					<input
						type="number"
						step="0.01"
						value={(investedCents / 100).toFixed(2)}
						onChange={(e) =>
							setInvestedCents(brlInputToCents(e.target.value))
						}
					/>
				</label>
				<label>
					<span>Portfolio Value (R$) — override if needed</span>
					<input
						type="number"
						step="0.01"
						value={(investmentsCents / 100).toFixed(2)}
						onChange={(e) =>
							setInvestmentsCents(brlInputToCents(e.target.value))
						}
					/>
				</label>

				<div className="cf-section-title">
					Market indicators
					<button
						type="button"
						className="cf-fetch-btn"
						onClick={handleFetchMarket}
						disabled={fetching}
					>
						{fetching ? "Fetching..." : "Fetch from API"}
					</button>
				</div>

				<div className="cf-modal-row">
					<label>
						<span>IBOV Close</span>
						<input
							type="number"
							step="0.01"
							value={ibov}
							onChange={(e) => setIbov(e.target.value)}
							placeholder="189578.80"
						/>
					</label>
					<label>
						<span>IFIX Close</span>
						<input
							type="number"
							step="0.01"
							value={ifix}
							onChange={(e) => setIfix(e.target.value)}
							placeholder="3500.00"
						/>
					</label>
				</div>
				<div className="cf-modal-row">
					<label>
						<span>CDI (monthly %)</span>
						<input
							type="number"
							step="0.001"
							value={cdi}
							onChange={(e) => setCdi(e.target.value)}
							placeholder="0.879"
						/>
					</label>
					<label>
						<span>IPCA (monthly %)</span>
						<input
							type="number"
							step="0.01"
							value={ipca}
							onChange={(e) => setIpca(e.target.value)}
							placeholder="0.44"
						/>
					</label>
				</div>

				<button
					type="button"
					className="dy-modal-save"
					onClick={handleSave}
					disabled={loading}
				>
					{loading ? "Saving..." : "Save Month"}
				</button>
			</div>
		</div>
	);
};

export default AddMonthModal;
