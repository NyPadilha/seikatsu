import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	createTransaction,
	updateTransaction,
} from "../../services/db/finance";
import { groupCategories } from "../../services/categories";
import { brlInputToCents } from "../../services/formats";
import type {
	Account,
	Category,
	NewTransaction,
	Transaction,
} from "../../types/IFinance";
import { toDateStr } from "../../services/dates";

interface TransactionModalProps {
	type: "income" | "expense";
	accounts: Account[];
	categories: Category[];
	// a logged entry to change, instead of adding a new one
	editing?: Transaction;
	onSave: () => void;
	onClose: () => void;
}

const TransactionModal: React.FC<TransactionModalProps> = ({
	type,
	accounts,
	categories,
	editing,
	onSave,
	onClose,
}) => {
	const [date, setDate] = useState(editing?.date ?? toDateStr());
	const [valueInput, setValueInput] = useState(
		editing ? (editing.value_cents / 100).toFixed(2) : "",
	);
	const [categoryId, setCategoryId] = useState<number>(
		editing?.category_id ?? categories.find((c) => c.type === type)?.id ?? 0,
	);
	const [accountId, setAccountId] = useState<number>(
		editing?.account_id ?? accounts[0]?.id ?? 0,
	);
	const [obs, setObs] = useState(editing?.obs ?? "");
	const [fixed, setFixed] = useState(editing?.fixed === 1);

	const filtered = categories.filter((c) => c.type === type);

	const handleSave = async () => {
		const cents = brlInputToCents(valueInput);
		if (!cents || !categoryId || !accountId) return;
		const tx: NewTransaction = {
			date,
			value_cents: cents,
			type,
			category_id: categoryId,
			obs: obs || null,
			account_id: accountId,
			fixed: fixed ? 1 : 0,
		};
		if (editing) await updateTransaction(editing.id, tx);
		else await createTransaction(tx);
		onSave();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className={`dy-modal-title is-${type}`}>
					{editing ? "Edit" : "Add"} {type === "income" ? "income" : "expense"}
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
					<span>Category</span>
					<select
						value={categoryId}
						onChange={(e) => setCategoryId(Number(e.target.value))}
					>
						{groupCategories(filtered).map(([group, list]) => (
							<optgroup key={group} label={group}>
								{list.map((c) => (
									<option key={c.id} value={c.id}>
										{c.name}
									</option>
								))}
							</optgroup>
						))}
					</select>
				</label>
				<label>
					<span>Account</span>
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
				<label className="dy-check">
					<input
						type="checkbox"
						checked={fixed}
						onChange={(e) => setFixed(e.target.checked)}
					/>
					<span>Fixed (recurring every month)</span>
				</label>
				<button
					type="button"
					className={`dy-modal-save is-${type}`}
					onClick={handleSave}
				>
					{editing
						? "Save changes"
						: `Add ${type === "income" ? "income" : "expense"}`}
				</button>
			</div>
		</div>
	);
};

export default TransactionModal;
