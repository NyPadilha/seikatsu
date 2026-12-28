import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { brlInputToCents, centsToBrl } from "../../services/formats";
import type { Account, MyDebt, MyDebtWithDetails } from "../../types/IFinance";
import { DEBT_ORIGINS } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface DebtModalProps {
	debt?: MyDebtWithDetails;
	accounts: Account[];
	onSave: (debt: Omit<MyDebt, "id">) => Promise<void>;
	onClose: () => void;
}

const DebtModal: React.FC<DebtModalProps> = ({
	debt,
	accounts,
	onSave,
	onClose,
}) => {
	const [origin, setOrigin] = useState(debt?.origin ?? DEBT_ORIGINS[0]);
	const [creditorId, setCreditorId] = useState<number | "">(
		debt?.creditor_account_id ?? "",
	);
	const [valueInput, setValueInput] = useState(
		debt ? (debt.value_cents / 100).toFixed(2) : "",
	);
	const [cet, setCet] = useState(debt?.cet.toFixed(2) ?? "");
	const [monthlyInput, setMonthlyInput] = useState(
		debt ? (debt.monthly_payment_cents / 100).toFixed(2) : "",
	);
	const [outstanding, setOutstanding] = useState(
		debt?.outstanding_payments.toString() ?? "",
	);
	const [startDate, setStartDate] = useState(debt?.start_date ?? toDateStr());
	const [notes, setNotes] = useState(debt?.notes ?? "");

	const handleSave = async () => {
		const value_cents = brlInputToCents(valueInput);
		const monthly_payment_cents = brlInputToCents(monthlyInput);
		const cetNum = Number.parseFloat(cet.replace(",", ".")) || 0;
		const outstandingNum = Number.parseInt(outstanding, 10) || 0;
		if (!value_cents || !origin || !startDate) return;

		await onSave({
			origin,
			creditor_account_id: creditorId !== "" ? Number(creditorId) : null,
			value_cents,
			cet: cetNum,
			monthly_payment_cents,
			outstanding_payments: outstandingNum,
			start_date: startDate,
			notes: notes || null,
		});
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div
				className="dy-modal"
				onClick={(e) => e.stopPropagation()}
			>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title is-expense">{debt ? "Edit debt" : "Add debt"}</h2>

				<label>
					<span>Origin</span>
					<select value={origin} onChange={(e) => setOrigin(e.target.value)}>
						{DEBT_ORIGINS.map((o) => (
							<option key={o} value={o}>
								{o}
							</option>
						))}
					</select>
				</label>

				<label>
					<span>Creditor</span>
					<select
						value={creditorId}
						onChange={(e) =>
							setCreditorId(e.target.value === "" ? "" : Number(e.target.value))
						}
					>
						<option value="">— None —</option>
						{accounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name}
							</option>
						))}
					</select>
				</label>

				<label>
					<span>Updated value (R$)</span>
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
					<span>CET (%)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={cet}
						onChange={(e) => setCet(e.target.value)}
					/>
				</label>

				<label>
					<span>Monthly payment (R$)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={monthlyInput}
						onChange={(e) => setMonthlyInput(e.target.value)}
					/>
				</label>

				<label>
					<span>Payments left</span>
					<input
						type="number"
						step="1"
						min="0"
						placeholder="0"
						value={outstanding}
						onChange={(e) => setOutstanding(e.target.value)}
					/>
				</label>

				<label>
					<span>Start date</span>
					<input
						type="date"
						value={startDate}
						onChange={(e) => setStartDate(e.target.value)}
					/>
				</label>

				<label>
					<span>Notes</span>
					<input
						type="text"
						placeholder="Optional"
						value={notes}
						onChange={(e) => setNotes(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleSave()}
					/>
				</label>

				{valueInput && monthlyInput && outstanding && (
					<div className="dy-bill-info">
						<span>
							Total remaining:{" "}
							<strong>
								{centsToBrl(
									brlInputToCents(monthlyInput) *
										(Number.parseInt(outstanding, 10) || 0),
								)}
							</strong>
						</span>
					</div>
				)}

				<button
					type="button"
					className="dy-modal-save is-expense"
					onClick={handleSave}
				>
					{debt ? "Save changes" : "Add debt"}
				</button>
			</div>
		</div>
	);
};

export default DebtModal;
