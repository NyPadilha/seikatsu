import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { adjustAccountBalance } from "../../services/db/finance";
import {
	deleteFixedIncome,
	updateFixedIncome,
} from "../../services/db/investments";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { Account, FixedIncomeAsset } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface SellModalProps {
	asset: FixedIncomeAsset;
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const SellModal: React.FC<SellModalProps> = ({
	asset,
	accounts,
	onSave,
	onClose,
}) => {
	const netPerUnit = Math.round(asset.net_cents / asset.quantity);
	const appliedPerUnit = Math.round(asset.applied_cents / asset.quantity);

	const [sellQty, setSellQty] = useState(asset.quantity);
	const [receivedInput, setReceivedInput] = useState(
		(asset.net_cents / 100).toFixed(2), // default = full net total
	);
	const [date, setDate] = useState(toDateStr());
	const account = accounts.find((a) => a.name === asset.broker);

	// Update received suggestion when qty changes
	const handleQtyChange = (q: number) => {
		const clamped = Math.max(1, Math.min(q, asset.quantity));
		setSellQty(clamped);
		// suggest proportional amount based on qty
		setReceivedInput(((netPerUnit * clamped) / 100).toFixed(2));
	};

	const handleSell = async () => {
		const received = brlInputToCents(receivedInput);
		if (!received || sellQty < 1) return;

		if (account) {
			await adjustAccountBalance(account.id, received);
		}

		if (sellQty >= asset.quantity) {
			// Sell all — delete the asset
			await deleteFixedIncome(asset.id);
		} else {
			// Partial sell — reduce quantity and values proportionally
			const remaining = asset.quantity - sellQty;
			const ratio = remaining / asset.quantity;
			await updateFixedIncome(asset.id, {
				quantity: remaining,
				applied_cents: Math.round(asset.applied_cents * ratio),
				gross_cents: Math.round(asset.gross_cents * ratio),
				net_cents: Math.round(asset.net_cents * ratio),
			});
		}

		onSave();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Redeem / Sell Early</h2>
				<p className="hd-sub">{asset.name}</p>

				<div className="hd-info">
					<div className="hd-info-row">
						<span>Total quantity</span>
						<strong>{asset.quantity}</strong>
					</div>
					<div className="hd-info-row">
						<span>Applied per unit</span>
						<strong>{centsToBrl(appliedPerUnit)}</strong>
					</div>
					<div className="hd-info-row">
						<span>Net per unit</span>
						<strong>{centsToBrl(netPerUnit)}</strong>
					</div>
				</div>

				<label>
					<span>Quantity to sell</span>
					<input
						type="number"
						min={1}
						max={asset.quantity}
						value={sellQty}
						onChange={(e) =>
							handleQtyChange(Number.parseInt(e.target.value, 10) || 1)
						}
					/>
				</label>

				<label>
					<span>Amount Received (R$)</span>
					<input
						type="number"
						step="0.01"
						value={receivedInput}
						onChange={(e) => setReceivedInput(e.target.value)}
						autoFocus
					/>
				</label>

				<label>
					<span>Date</span>
					<input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				</label>

				{account && (
					<p className="hd-note">
						Will add to: <strong>{account.name}</strong>
					</p>
				)}

				{sellQty < asset.quantity && (
					<p className="hd-note">
						Selling {sellQty} of {asset.quantity} — {asset.quantity - sellQty}{" "}
						will remain
					</p>
				)}

				<button
					type="button"
					className="dy-modal-save is-transfer"
					onClick={handleSell}
				>
					{sellQty >= asset.quantity
						? "Confirm Full Redemption"
						: `Sell ${sellQty} unit${sellQty > 1 ? "s" : ""}`}
				</button>
			</div>
		</div>
	);
};

export default SellModal;
