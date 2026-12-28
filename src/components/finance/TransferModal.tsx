import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createTransfer, updateTransfer } from "../../services/db/finance";
import { brlInputToCents } from "../../services/formats";
import type { Account, NewTransfer, Transfer } from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface TransferModalProps {
	accounts: Account[];
	// a logged transfer to change, instead of making a new one
	editing?: Transfer;
	onSave: () => void;
	onClose: () => void;
}

const TransferModal: React.FC<TransferModalProps> = ({
	accounts,
	editing,
	onSave,
	onClose,
}) => {
	const [date, setDate] = useState(editing?.date ?? toDateStr());
	const [fromId, setFromId] = useState<number>(
		editing?.from_account_id ?? accounts[0]?.id ?? 0,
	);
	const [toId, setToId] = useState<number>(
		editing?.to_account_id ?? accounts[1]?.id ?? accounts[0]?.id ?? 0,
	);
	const [valueInput, setValueInput] = useState(
		editing ? (editing.value_cents / 100).toFixed(2) : "",
	);
	const [obs, setObs] = useState(editing?.obs ?? "");

	const handleSave = async () => {
		const cents = brlInputToCents(valueInput);
		if (!cents || fromId === toId) return;
		const tf: NewTransfer = {
			date,
			from_account_id: fromId,
			to_account_id: toId,
			value_cents: cents,
			obs: obs || null,
		};
		if (editing) await updateTransfer(editing.id, tf);
		else await createTransfer(tf);
		onSave();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title is-transfer">
					{editing ? "Edit transfer" : "Transfer"}
				</h2>
				<label>
					<span>Date</span>
					<input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				</label>
				<label>
					<span>From</span>
					<select
						value={fromId}
						onChange={(e) => setFromId(Number(e.target.value))}
					>
						{accounts.map((a) => (
							<option key={a.id} value={a.id}>
								{a.name}
							</option>
						))}
					</select>
				</label>
				<label>
					<span>To</span>
					<select
						value={toId}
						onChange={(e) => setToId(Number(e.target.value))}
					>
						{accounts.map((a) => (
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
					<span>Observation</span>
					<input
						type="text"
						placeholder="Optional"
						value={obs}
						onChange={(e) => setObs(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleSave()}
					/>
				</label>
				<button
					type="button"
					className="dy-modal-save is-transfer"
					onClick={handleSave}
					>
						{editing ? "Save changes" : "Transfer"}
					</button>
			</div>
		</div>
	);
};

export default TransferModal;
