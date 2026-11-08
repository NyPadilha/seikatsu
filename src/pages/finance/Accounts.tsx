import { Archive, ArchiveRestore, Pencil, Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import AccountModal from "../../components/finance/AccountModal";
import {
	archiveAccount,
	deleteAccount,
	getAllAccounts,
	unarchiveAccount,
} from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { Account, AccountType } from "../../types/IFinance";

const typeLabel: Record<AccountType, string> = {
	bank: "Bank",
	cash: "Cash",
	credit: "Credit",
	investment: "Investment",
	wallet: "Wallet",
};

const Accounts: React.FC = () => {
	const theme = useTheme();
	const copy = themeCopy(theme).accounts;
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [modalOpen, setModalOpen] = useState(false);
	const [editingAccount, setEditingAccount] = useState<Account | undefined>();
	const [showArchived, setShowArchived] = useState(false);

	const fetch = async () => {
		const all = await getAllAccounts();
		setAccounts(all);
	};

	useEffect(() => {
		fetch();
	}, []);

	const active = accounts.filter((a) => a.archived === 0);
	const archived = accounts.filter((a) => a.archived === 1);

	const openCreate = () => {
		setEditingAccount(undefined);
		setModalOpen(true);
	};
	const openEdit = (a: Account) => {
		setEditingAccount(a);
		setModalOpen(true);
	};

	const handleArchive = async (id: number) => {
		await archiveAccount(id);
		fetch();
	};
	const handleUnarchive = async (id: number) => {
		await unarchiveAccount(id);
		fetch();
	};
	const handleDelete = async (id: number) => {
		await deleteAccount(id);
		fetch();
	};

	const totalBalance = active.reduce((sum, a) => sum + a.balance_cents, 0);

	const card = (account: Account, isArchived: boolean) => (
		<div
			key={account.id}
			className={`ac-card is-${account.type}${isArchived ? " is-archived" : ""}`}
		>
			<div className="ac-card-top">
				<span className="ac-type">{typeLabel[account.type]}</span>
				<div className="ac-tools">
					{isArchived ? (
						<>
							<button
								type="button"
								onClick={() => handleUnarchive(account.id)}
								aria-label="Restore"
							>
								<ArchiveRestore size={13} />
							</button>
							<button
								type="button"
								className="is-danger"
								onClick={() => handleDelete(account.id)}
								aria-label="Delete"
							>
								<X size={13} />
							</button>
						</>
					) : (
						<>
							<button
								type="button"
								onClick={() => openEdit(account)}
								aria-label="Edit"
							>
								<Pencil size={13} />
							</button>
							<button
								type="button"
								onClick={() => handleArchive(account.id)}
								aria-label="Archive"
							>
								<Archive size={13} />
							</button>
						</>
					)}
				</div>
			</div>
			<h2 className="ac-name">{account.name}</h2>
			<div className="ac-foot">
				<span>{copy.flavor[account.type]}</span>
				<strong className={account.balance_cents < 0 ? "is-negative" : ""}>
					{centsToBrl(account.balance_cents)}
				</strong>
			</div>
		</div>
	);

	return (
		<main id="accounts-v2">
			<div className="ac-head">
				<div className="ac-title">
					<img src={themeAsset(theme, "logo")} alt="" />
					<h1>Accounts</h1>
					<span className="ac-total">
						Total Balance: <strong>{centsToBrl(totalBalance)}</strong>
					</span>
				</div>
				<div className="ac-actions">
					<button
						type="button"
						className="ac-btn"
						onClick={() => setShowArchived(!showArchived)}
					>
						<Archive size={12} />
						{showArchived ? "Hide" : "Show"} Archived ({archived.length})
					</button>
					<button type="button" className="ac-btn is-primary" onClick={openCreate}>
						<Plus size={12} />
						Create Account
					</button>
				</div>
			</div>

			<div className="ac-grid">{active.map((a) => card(a, false))}</div>

			{showArchived && archived.length > 0 && (
				<>
					<h2 className="ac-archived-title">Archived</h2>
					<div className="ac-grid">{archived.map((a) => card(a, true))}</div>
				</>
			)}

			{modalOpen && (
				<AccountModal
					account={editingAccount}
					onClose={() => setModalOpen(false)}
					onSave={fetch}
				/>
			)}
		</main>
	);
};

export default Accounts;
