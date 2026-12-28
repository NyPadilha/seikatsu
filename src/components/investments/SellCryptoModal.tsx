import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { adjustAccountBalance } from "../../services/db/finance";
import { deleteCrypto, updateCrypto } from "../../services/db/investments";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import { formatQty } from "../../services/investmentsHelper";
import type { Account, CryptoAsset } from "../../types/IFinance";

interface SellCryptoModalProps {
	asset: CryptoAsset;
	currentPriceCents: number;
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const SellCryptoModal: React.FC<SellCryptoModalProps> = ({
	asset,
	currentPriceCents,
	accounts,
	onSave,
	onClose,
}) => {
	const [sellQtyInput, setSellQtyInput] = useState(String(asset.quantity));
	const [receivedInput, setReceivedInput] = useState("");
	const [accountId, setAccountId] = useState<number>(
		accounts.find((a) => a.name === asset.exchange)?.id ?? accounts[0]?.id ?? 0,
	);

	const sellQty = Number.parseFloat(sellQtyInput) || 0;
	const received = brlInputToCents(receivedInput);

	// Auto-suggest received based on current price
	const handleQtyChange = (val: string) => {
		setSellQtyInput(val);
		const q = Number.parseFloat(val) || 0;
		if (currentPriceCents > 0 && q > 0) {
			setReceivedInput(((currentPriceCents * q) / 100).toFixed(2));
		}
	};

	const handleSell = async () => {
		if (sellQty <= 0 || !received) return;
		const account = accounts.find((a) => a.id === accountId);
		if (account) {
			await adjustAccountBalance(account.id, received);
		}

		const remaining = asset.quantity - sellQty;
		if (remaining <= 0.000001) {
			// Sell all
			await deleteCrypto(asset.id);
		} else {
			// Partial sell — reduce quantity and total_paid proportionally
			const ratio = remaining / asset.quantity;
			await updateCrypto(asset.id, {
				quantity: remaining,
				total_paid_cents: Math.round(asset.total_paid_cents * ratio),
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
				<h2 className="dy-modal-title">Sell {asset.symbol}</h2>
				<p className="hd-sub">
					{asset.coin} · {asset.exchange}
				</p>

				<div className="hd-info">
					<div className="hd-info-row">
						<span>Total quantity</span>
						<strong>{formatQty(asset.quantity)}</strong>
					</div>
					<div className="hd-info-row">
						<span>Avg price paid</span>
						<strong>{centsToBrl(asset.avg_price_cents)}</strong>
					</div>
					{currentPriceCents > 0 && (
						<div className="hd-info-row">
							<span>Current price</span>
							<strong>{centsToBrl(currentPriceCents)}</strong>
						</div>
					)}
				</div>

				<label>
					<span>Quantity to sell</span>
					<input
						type="number"
						step="any"
						value={sellQtyInput}
						onChange={(e) => handleQtyChange(e.target.value)}
						autoFocus
					/>
				</label>

				<label>
					<span>Amount Received (R$)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={receivedInput}
						onChange={(e) => setReceivedInput(e.target.value)}
					/>
				</label>

				<label>
					<span>Add to Account</span>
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

				{sellQty < asset.quantity && sellQty > 0 && (
					<p className="hd-note">
						Selling {formatQty(sellQty)} — {formatQty(asset.quantity - sellQty)}{" "}
						will remain
					</p>
				)}

				<button
					type="button"
					className="dy-modal-save is-transfer"
					onClick={handleSell}
					disabled={sellQty <= 0 || !received}
				>
					{sellQty >= asset.quantity
						? "Sell All"
						: `Sell ${formatQty(sellQty)}`}
				</button>
			</div>
		</div>
	);
};

export default SellCryptoModal;
