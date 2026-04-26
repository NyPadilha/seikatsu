import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { payCreditBill } from "../../services/db/finance";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { Account, CreditBill } from "../../types/IFinance";

const today = () => new Date().toISOString().split("T")[0];

interface PayBillModalProps {
	bills: CreditBill[];
	accounts: Account[];
	onSave: () => void;
	onClose: () => void;
}

const PayBillModal: React.FC<PayBillModalProps> = ({
	bills,
	accounts,
	onSave,
	onClose,
}) => {
	const [billId, setBillId] = useState<number>(bills[0]?.id ?? 0);
	const [fromId, setFromId] = useState<number>(
		accounts.find((a) => a.type !== "credit")?.id ?? accounts[0]?.id ?? 0,
	);
	const [valueInput, setValueInput] = useState("");
	const [date, setDate] = useState(today());

	const selectedBill = bills.find((b) => b.id === billId);
	const remaining = selectedBill
		? selectedBill.total_cents - selectedBill.paid_cents
		: 0;

	const handleSave = async () => {
		const cents = brlInputToCents(valueInput);
		if (!cents || !billId || !fromId) return;
		await payCreditBill(billId, fromId, cents, date);
		onSave();
		onClose();
	};

	if (bills.length === 0) {
		return (
			<div className="daily-modal-backdrop" onClick={onClose}>
				<div className="daily-modal" onClick={(e) => e.stopPropagation()}>
					<button type="button" className="modal-close" onClick={onClose}>
						<X size={14} />
					</button>
					<h2 className="title-credit">Pay Bill</h2>
					<p className="no-bills">No open bills found.</p>
				</div>
			</div>
		);
	}

	return (
		<div className="daily-modal-backdrop" onClick={onClose}>
			<div className="daily-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2 className="title-credit">Pay Credit Bill</h2>
				<label>
					<span>Bill</span>
					<select
						value={billId}
						onChange={(e) => setBillId(Number(e.target.value))}
					>
						{bills.map((b) => (
							<option key={b.id} value={b.id}>
								Due {b.due_date} — {centsToBrl(b.total_cents - b.paid_cents)}{" "}
								remaining
							</option>
						))}
					</select>
				</label>
				{selectedBill && (
					<div className="bill-info">
						<span>Total: {centsToBrl(selectedBill.total_cents)}</span>
						<span>Paid: {centsToBrl(selectedBill.paid_cents)}</span>
						<span className="remaining">
							Remaining: {centsToBrl(remaining)}
						</span>
					</div>
				)}
				<label>
					<span>Pay From</span>
					<select
						value={fromId}
						onChange={(e) => setFromId(Number(e.target.value))}
					>
						{accounts
							.filter((a) => a.type !== "credit")
							.map((a) => (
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
				<div className="bill-shortcuts">
					<button
						type="button"
						onClick={() => setValueInput((remaining / 100).toFixed(2))}
					>
						Pay Full
					</button>
					<button
						type="button"
						onClick={() => setValueInput((remaining / 2 / 100).toFixed(2))}
					>
						Pay Half
					</button>
				</div>
				<button
					type="button"
					className="modal-save credit"
					onClick={handleSave}
				>
					Pay Bill
				</button>
			</div>
		</div>
	);
};

export default PayBillModal;
