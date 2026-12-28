import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	createAccount,
	setAccountBalance,
	updateAccount,
} from "../../services/db/finance";
import { brlInputToCents } from "../../services/formats";
import type { Account, AccountType } from "../../types/IFinance";

const ACCOUNT_TYPES: AccountType[] = [
	"bank",
	"cash",
	"credit",
	"investment",
	"wallet",
];

interface AccountModalProps {
	account?: Account;
	onClose: () => void;
	onSave: () => void;
}

const AccountModal: React.FC<AccountModalProps> = ({
	account,
	onClose,
	onSave,
}) => {
	const [name, setName] = useState(account?.name ?? "");
	const [type, setType] = useState<AccountType>(account?.type ?? "bank");
	const [balanceInput, setBalanceInput] = useState(
		account ? (account.balance_cents / 100).toFixed(2) : "0.00",
	);

	const handleSave = async () => {
		if (!name.trim()) return;
		const cents = brlInputToCents(balanceInput);
		if (account) {
			await updateAccount(account.id, { name, type });
			await setAccountBalance(account.id, cents);
		} else {
			await createAccount({ name, type }, cents);
		}
		onSave();
		onClose();
	};

	return (
		<div className="ac-modal-backdrop" onClick={onClose}>
			<div className="ac-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="ac-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2>{account ? "Edit account" : "New account"}</h2>
				<label>
					<span>Name</span>
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Account name"
					/>
				</label>
				<label>
					<span>Type</span>
					<select
						value={type}
						onChange={(e) => setType(e.target.value as AccountType)}
					>
						{ACCOUNT_TYPES.map((t) => (
							<option key={t} value={t}>
								{t.charAt(0).toUpperCase() + t.slice(1)}
							</option>
						))}
					</select>
				</label>
				<label>
					<span>Balance (R$)</span>
					<input
						type="number"
						step="0.01"
						value={balanceInput}
						onChange={(e) => setBalanceInput(e.target.value)}
					/>
				</label>
				<button type="button" className="ac-modal-save" onClick={handleSave}>
					{account ? "Save changes" : "Add account"}
				</button>
			</div>
		</div>
	);
};

export default AccountModal;
