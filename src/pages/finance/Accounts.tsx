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
import type { Account, AccountType } from "../../types/IFinance";

const typeLabel: Record<AccountType, string> = {
	bank: "Bank",
	cash: "Cash",
	credit: "Credit",
	investment: "Investment",
	wallet: "Wallet",
};

const Accounts: React.FC = () => {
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

	const totalBalance = active.reduce((sum, a) => {
		if (a.type === "credit") return sum - a.balance_cents;
		return sum + a.balance_cents;
	}, 0);

	return (
		<main id="accounts">
			<div className="accounts-header">
				<div className="accounts-title">
					<h1>Accounts</h1>
					<span className="net-worth">{centsToBrl(totalBalance)}</span>
				</div>
				<div className="accounts-actions">
					<button
						type="button"
						className="toggle-archived"
						onClick={() => setShowArchived(!showArchived)}
					>
						{showArchived ? "Hide Archived" : "Show Archived"}
					</button>
					<button type="button" className="create-btn" onClick={openCreate}>
						<Plus size={16} />
						Create
					</button>
				</div>
			</div>

			<div className="accounts-grid">
				{active.map((account) => (
					<div key={account.id} className={`account-card type-${account.type}`}>
						<div className="card-top">
							<span className="account-type">{typeLabel[account.type]}</span>
							<div className="card-actions">
								<button type="button" onClick={() => openEdit(account)}>
									<Pencil size={13} />
								</button>
								<button type="button" onClick={() => handleArchive(account.id)}>
									<Archive size={13} />
								</button>
							</div>
						</div>
						<div className="card-name">{account.name}</div>
						<div
							className={`card-balance ${account.balance_cents < 0 ? "negative" : ""}`}
						>
							{centsToBrl(account.balance_cents)}
						</div>
					</div>
				))}
			</div>

			{showArchived && archived.length > 0 && (
				<>
					<h2 className="archived-title">Archived</h2>
					<div className="accounts-grid archived">
						{archived.map((account) => (
							<div key={account.id} className="account-card archived-card">
								<div className="card-top">
									<span className="account-type">
										{typeLabel[account.type]}
									</span>
									<div className="card-actions">
										<button
											type="button"
											onClick={() => handleUnarchive(account.id)}
										>
											<ArchiveRestore size={13} />
										</button>
										<button
											type="button"
											className="delete-btn"
											onClick={() => handleDelete(account.id)}
										>
											<X size={13} />
										</button>
									</div>
								</div>
								<div className="card-name">{account.name}</div>
								<div className="card-balance">
									{centsToBrl(account.balance_cents)}
								</div>
							</div>
						))}
					</div>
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
