import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { brlInputToCents } from "../../services/formats";
import type { Account, OwedToMe } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface OwedToMeModalProps {
	accounts: Account[];
	onSave: (
		data: Omit<OwedToMe, "id" | "is_paid" | "paid_date" | "to_account_id">,
	) => Promise<void>;
	onClose: () => void;
}

const OwedToMeModal: React.FC<OwedToMeModalProps> = ({
	accounts,
	onSave,
	onClose,
}) => {
	const [personName, setPersonName] = useState("");
	const [valueInput, setValueInput] = useState("");
	const [description, setDescription] = useState("");
	const [fromAccountId, setFromAccountId] = useState<number>(
		accounts[0]?.id ?? 0,
	);
	const [createdDate, setCreatedDate] = useState(toDateStr());

	const handleSave = async () => {
		const value_cents = brlInputToCents(valueInput);
		if (!personName.trim() || !value_cents || !fromAccountId) return;
		await onSave({
			person_name: personName.trim(),
			value_cents,
			description: description.trim() || null,
			from_account_id: fromAccountId,
			created_date: createdDate,
		});
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title is-income">Owed to me</h2>

				<label>
					<span>Person</span>
					<input
						type="text"
						placeholder="Who owes you?"
						value={personName}
						onChange={(e) => setPersonName(e.target.value)}
						autoFocus
					/>
				</label>

				<label>
					<span>Value (R$)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={valueInput}
						onChange={(e) => setValueInput(e.target.value)}
					/>
				</label>

				<label>
					<span>Description</span>
					<input
						type="text"
						placeholder="What for?"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
					/>
				</label>

				<label>
					<span>Paid from</span>
					<select
						value={fromAccountId}
						onChange={(e) => setFromAccountId(Number(e.target.value))}
					>
						{accounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name}
							</option>
						))}
					</select>
				</label>

				<label>
					<span>Date</span>
					<input
						type="date"
						value={createdDate}
						onChange={(e) => setCreatedDate(e.target.value)}
					/>
				</label>

				<button
					type="button"
					className="dy-modal-save is-income"
					onClick={handleSave}
				>
					Add
				</button>
			</div>
		</div>
	);
};

export default OwedToMeModal;
