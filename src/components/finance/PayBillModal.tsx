import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createTransfer } from "../../services/db/finance";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { Account } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface PayBillModalProps {
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const PayBillModal: React.FC<PayBillModalProps> = ({
	accounts,
	onSave,
	onClose,
}) => {
	const creditAccounts = accounts.filter(
		(a) => a.type === "credit" && a.balance_cents < 0,
	);
	const bankAccounts = accounts.filter((a) => a.type !== "credit");

	const [creditId, setCreditId] = useState<number>(creditAccounts[0]?.id ?? 0);
	const [fromId, setFromId] = useState<number>(bankAccounts[0]?.id ?? 0);
	const [valueInput, setValueInput] = useState("");
	const [date, setDate] = useState(toDateStr());

	const selectedCredit = accounts.find((a) => a.id === creditId);
	const owed = selectedCredit ? Math.abs(selectedCredit.balance_cents) : 0;

	if (creditAccounts.length === 0) {
		return (
			<div className="dy-modal-backdrop" onClick={onClose}>
				<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
					<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
						<X size={14} />
					</button>
					<h2 className="dy-modal-title is-credit">Pay bill</h2>
					<p className="dy-no-bills">No credit accounts with balance due.</p>
				</div>
			</div>
		);
	}

	const handleSave = async () => {
		const cents = brlInputToCents(valueInput);
		if (!cents || !fromId || !creditId) return;
		// Transfer from bank to credit account (reduces the negative balance)
		await createTransfer({
			date,
			from_account_id: fromId,
			to_account_id: creditId,
			value_cents: cents,
			obs: "Credit card payment",
		});
		onSave();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title is-credit">Pay a credit card</h2>

				<label>
					<span>Credit card</span>
					<select
						value={creditId}
						onChange={(e) => setCreditId(Number(e.target.value))}
					>
						{creditAccounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name} — {centsToBrl(Math.abs(a.balance_cents))} due
							</option>
						))}
					</select>
				</label>

				{selectedCredit && (
					<div className="dy-bill-info">
						<span>
							Balance due:{" "}
							<strong className="is-owed">{centsToBrl(owed)}</strong>
						</span>
					</div>
				)}

				<label>
					<span>Pay from</span>
					<select
						value={fromId}
						onChange={(e) => setFromId(Number(e.target.value))}
					>
						{bankAccounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name}
							</option>
						))}
					</select>
				</label>

				<label>
					<span>Value (R$)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={valueInput}
						onChange={(e) => setValueInput(e.target.value)}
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

				<div className="dy-bill-shortcuts">
					<button
						type="button"
						onClick={() => setValueInput((owed / 100).toFixed(2))}
					>
						Pay Full
					</button>
					<button
						type="button"
						onClick={() => setValueInput((owed / 2 / 100).toFixed(2))}
					>
						Pay Half
					</button>
				</div>

				<button
					type="button"
					className="dy-modal-save is-credit"
					onClick={handleSave}
				>
					Pay
				</button>
			</div>
		</div>
	);
};

export default PayBillModal;
