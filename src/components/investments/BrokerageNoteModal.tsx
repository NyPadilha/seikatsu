import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { adjustAccountBalance } from "../../services/db/finance";
import { createTrade } from "../../services/db/investments";
import { centsToBrl } from "../../services/formats";
import { matchAssetToTicker } from "../../services/investmentsHelper";
import type {
	Account,
	Paper,
	PendingTrade,
	ScrapedTrade,
} from "../../types/IFinance";

interface ScrapedBrokerageNote {
	trades: ScrapedTrade[];
}

interface BrokerageNoteModalProps {
	papers: Paper[];
	onImport: () => void;
	onClose: () => void;
	accounts: Account[];
}

const BrokerageNoteModal: React.FC<BrokerageNoteModalProps> = ({
	papers,
	accounts,
	onImport,
	onClose,
}) => {
	const [password, setPassword] = useState("");
	const [broker, setBroker] = useState(accounts[0]?.name ?? "");
	const [loading, setLoading] = useState(false);
	const [pending, setPending] = useState<PendingTrade[]>([]);
	const [error, setError] = useState<string | null>(null);

	const handleChooseFile = async () => {
		const path = await open({
			filters: [{ name: "PDF", extensions: ["pdf"] }],
		});
		if (!path) return;
		setLoading(true);
		setError(null);
		try {
			const result = await invoke<ScrapedBrokerageNote>(
				"brokerage_note_reader",
				{
					path,
					password,
				},
			);
			const resolved: PendingTrade[] = result.trades.map((t) => {
				const ticker = matchAssetToTicker(t.asset, papers);
				return { ...t, ticker: ticker ?? t.asset, matched: ticker !== null };
			});
			setPending(resolved);
		} catch (e) {
			setError(String(e));
		} finally {
			setLoading(false);
		}
	};

	const handleConfirm = async () => {
		const account = accounts.find((a) => a.name === broker);
		let netCents = 0;

		for (const t of pending) {
			if (!t.ticker.trim()) continue;

			await createTrade({
				ticker: t.ticker.toUpperCase().trim(),
				date: t.date,
				quantity: t.quantity,
				price_cents: t.price_cents,
				total_cents: t.total_cents,
				fees_cents: t.fees_cents,
				irrf_cents: t.irrf_cents,
				broker,
			});

			if (t.quantity > 0) {
				netCents -= t.total_cents + t.fees_cents;
			} else {
				netCents += t.total_cents - t.fees_cents;
			}
		}

		if (account) {
			await adjustAccountBalance(account.id, netCents);
		}

		onImport();
		onClose();
	};

	const updateTicker = (idx: number, val: string) => {
		setPending((prev) =>
			prev.map((t, i) => (i === idx ? { ...t, ticker: val } : t)),
		);
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div
				className="dy-modal is-xwide"
				onClick={(e) => e.stopPropagation()}
			>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Upload Brokerage Note</h2>

				{pending.length === 0 ? (
					<>
						<label>
							<span>Broker Account</span>
							<select
								value={broker}
								onChange={(e) => setBroker(e.target.value)}
							>
								{accounts.map((a) => (
									<option key={a.id} value={a.name}>
										{a.name}
									</option>
								))}
							</select>
						</label>
						<label>
							<span>Password (leave empty if not encrypted)</span>
							<input
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								placeholder="Optional"
							/>
						</label>
						{error && <p className="as-error">{error}</p>}
						<button
							type="button"
							className="dy-modal-save"
							onClick={handleChooseFile}
							disabled={loading}
						>
							{loading ? "Reading..." : "Choose PDF & Read"}
						</button>
					</>
				) : (
					<>
						<p className="as-note">
							{pending.length} trade(s) found. Review tickers before importing:
						</p>
						<div className="as-pending">
							{pending.map((t, i) => (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: a note can list the same trade twice
									key={`${t.date}-${t.asset}-${t.price_cents}-${t.quantity}-${i}`}
									className={`as-pending-row ${t.matched ? "is-ok" : "is-warn"}`}
								>
									<span className="is-date">{t.date}</span>
									<span className="is-asset">{t.asset}</span>
									<span className="is-qty">
										{t.quantity > 0 ? `+${t.quantity}` : t.quantity}
									</span>
									<span className="is-price">
										{centsToBrl(t.price_cents)}
									</span>
									<input
										type="text"
										value={t.ticker}
										onChange={(e) => updateTicker(i, e.target.value)}
										className={t.matched ? "is-ok" : "is-warn"}
										placeholder="Ticker"
									/>
								</div>
							))}
						</div>
						<div className="as-footer">
							<button
								type="button"
								className="as-ghost"
								onClick={() => setPending([])}
							>
								Back
							</button>
							<button
								type="button"
								className="dy-modal-save"
								onClick={handleConfirm}
							>
								Import {pending.length} Trades
							</button>
						</div>
					</>
				)}
			</div>
		</div>
	);
};

export default BrokerageNoteModal;
