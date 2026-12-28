import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { adjustAccountBalance } from "../../services/db/finance";
import { createCrypto } from "../../services/db/investments";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { Account } from "../../types/IFinance";

interface AddCryptoModalProps {
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const AddCryptoModal: React.FC<AddCryptoModalProps> = ({
	accounts,
	onSave,
	onClose,
}) => {
	const [coin, setCoin] = useState("");
	const [symbol, setSymbol] = useState("");
	const [coingeckoId, setCoingeckoId] = useState("");
	const [quantity, setQuantity] = useState("");
	const [avgPriceInput, setAvgPriceInput] = useState("");
	const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 0);
	const [loading, setLoading] = useState(false);

	const qty = Number.parseFloat(quantity) || 0;
	const avgPrice = brlInputToCents(avgPriceInput);
	const totalPaid = avgPrice > 0 && qty > 0 ? Math.round(avgPrice * qty) : 0;

	const handleSave = async () => {
		if (
			!coin.trim() ||
			!symbol.trim() ||
			!coingeckoId.trim() ||
			qty <= 0 ||
			!avgPrice
		)
			return;
		const account = accounts.find((a) => a.id === accountId);
		if (!account) return;
		setLoading(true);
		await createCrypto({
			coin: coin.trim(),
			symbol: symbol.toUpperCase().trim(),
			coingecko_id: coingeckoId.toLowerCase().trim(),
			quantity: qty,
			avg_price_cents: avgPrice,
			total_paid_cents: totalPaid,
			exchange: account?.name ?? "",
		});
		await adjustAccountBalance(account.id, -totalPaid);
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
				<h2 className="dy-modal-title">Add Crypto</h2>

				<div className="hd-row">
					<label>
						<span>Coin Name</span>
						<input
							type="text"
							value={coin}
							onChange={(e) => setCoin(e.target.value)}
							placeholder="Bitcoin"
							autoFocus
						/>
					</label>
					<label>
						<span>Symbol</span>
						<input
							type="text"
							value={symbol}
							onChange={(e) => setSymbol(e.target.value)}
							placeholder="BTC"
						/>
					</label>
				</div>

				<label>
					<span>CoinGecko ID</span>
					<input
						type="text"
						value={coingeckoId}
						onChange={(e) => setCoingeckoId(e.target.value)}
						placeholder="bitcoin (find at coingecko.com)"
					/>
				</label>

				<div className="hd-row">
					<label>
						<span>Quantity</span>
						<input
							type="number"
							step="any"
							placeholder="0.001"
							value={quantity}
							onChange={(e) => setQuantity(e.target.value)}
						/>
					</label>
					<label>
						<span>Avg Price (R$)</span>
						<input
							type="number"
							step="0.01"
							placeholder="0.00"
							value={avgPriceInput}
							onChange={(e) => setAvgPriceInput(e.target.value)}
						/>
					</label>
				</div>

				{totalPaid > 0 && (
					<p className="hd-note">
						Total paid: <strong>{centsToBrl(totalPaid)}</strong>
					</p>
				)}

				<label>
					<span>Exchange Account</span>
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
					className="dy-modal-save is-income"
					onClick={handleSave}
					disabled={
						loading ||
						!coin.trim() ||
						!symbol.trim() ||
						!coingeckoId.trim() ||
						qty <= 0 ||
						!avgPrice
					}
				>
					{loading ? "Saving..." : "Add"}
				</button>
			</div>
		</div>
	);
};

export default AddCryptoModal;
