import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { adjustAccountBalance } from "../../services/db/finance";
import { createEarning } from "../../services/db/investments";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { Account, EarningType } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

const EARNING_TYPES: EarningType[] = [
	"Dividends",
	"JSCP",
	"REIT Income",
	"Amortization",
];

interface AddEarningModalProps {
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const AddEarningModal: React.FC<AddEarningModalProps> = ({
	accounts,
	onSave,
	onClose,
}) => {
	const [date, setDate] = useState(toDateStr());
	const [ticker, setTicker] = useState("");
	const [type, setType] = useState<EarningType>("Dividends");
	const [quantity, setQuantity] = useState("");
	const [totalInput, setTotalInput] = useState("");
	const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 0);
	const [loading, setLoading] = useState(false);

	const total_cents = brlInputToCents(totalInput);
	const qty = Number.parseInt(quantity, 10) || 0;
	const price_cents =
		qty > 0 && total_cents > 0 ? Math.round(total_cents / qty) : 0;

	const handleSave = async () => {
		if (!ticker.trim() || !total_cents || qty < 1) return;
		const account = accounts.find((a) => a.id === accountId);
		if (!account) return;

		setLoading(true);
		await createEarning({
			date,
			ticker: ticker.toUpperCase().trim(),
			type,
			price_cents,
			quantity: qty,
			total_cents,
			broker: account.name,
		});

		// Add total to investment account
		await adjustAccountBalance(account.id, total_cents);

		onSave();
		onClose();
		setLoading(false);
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Add Earning</h2>

				<div className="as-row">
					<label>
						<span>Date</span>
						<input
							type="date"
							value={date}
							onChange={(e) => setDate(e.target.value)}
						/>
					</label>
					<label>
						<span>Ticker</span>
						<input
							type="text"
							value={ticker}
							onChange={(e) => setTicker(e.target.value)}
							placeholder="VALE3"
							autoFocus
						/>
					</label>
				</div>

				<div className="as-row">
					<label>
						<span>Type</span>
						<select
							value={type}
							onChange={(e) => setType(e.target.value as EarningType)}
						>
							{EARNING_TYPES.map((t) => (
								<option key={t} value={t}>
									{t}
								</option>
							))}
						</select>
					</label>
					<label>
						<span>Quantity</span>
						<input
							type="number"
							min={1}
							step={1}
							placeholder="100"
							value={quantity}
							onChange={(e) => setQuantity(e.target.value)}
						/>
					</label>
				</div>

				<label>
					<span>Total Received (R$)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={totalInput}
						onChange={(e) => setTotalInput(e.target.value)}
					/>
				</label>

				{price_cents > 0 && (
					<p className="as-note">
						Per share: <strong>{centsToBrl(price_cents)}</strong>
					</p>
				)}

				<label>
					<span>Broker Account</span>
					<select
						value={accountId}
						onChange={(e) => setAccountId(Number(e.target.value))}
					>
						{accounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name}
							</option>
						))}
					</select>
				</label>

				<button
					type="button"
					className="dy-modal-save"
					onClick={handleSave}
					disabled={loading || !ticker.trim() || !total_cents || qty < 1}
				>
					{loading ? "Saving..." : "Add Earning"}
				</button>
			</div>
		</div>
	);
};

export default AddEarningModal;
