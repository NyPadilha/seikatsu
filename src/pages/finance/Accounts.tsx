import { Archive, ArchiveRestore, Pencil, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { GLASS, PIGMENT_TEXT, type SectionKey } from "../../components/art/palette";
import AccountModal from "../../components/finance/AccountModal";
import AllocationPie from "../../components/finance/AllocationPie";
import { reais } from "../../components/investments/tones";
import { useTheme } from "../../hooks/useTheme";
import {
	archiveAccount,
	deleteAccount,
	getAllAccounts,
	unarchiveAccount,
} from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import type { Account, AccountType } from "../../types/IFinance";

// the kinds, in the order the ledger keeps them, each in a section's glass
const KINDS: { type: AccountType; label: string; glass: SectionKey }[] = [
	{ type: "bank", label: "Banks", glass: "watchlist" },
	{ type: "investment", label: "Investments", glass: "investments" },
	{ type: "cash", label: "Cash", glass: "finance" },
	{ type: "wallet", label: "Wallets", glass: "training" },
	{ type: "credit", label: "Credit", glass: "goals" },
];

const KIND_LABEL = Object.fromEntries(KINDS.map((k) => [k.type, k.label])) as Record<AccountType, string>;

const Accounts: React.FC = () => {
	const theme = useTheme();
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [loaded, setLoaded] = useState(false);
	const [modalOpen, setModalOpen] = useState(false);
	const [editingAccount, setEditingAccount] = useState<Account | undefined>();
	const [showArchived, setShowArchived] = useState(false);
	const [lit, setLit] = useState<number | null>(null);

	const fetch = async () => {
		setAccounts(await getAllAccounts());
		setLoaded(true);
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

	// each kind with its accounts and what they hold together
	const groups = KINDS.map((k) => {
		const list = active.filter((a) => a.type === k.type);
		const tone =
			theme === "scriptorium"
				? { pane: PIGMENT_TEXT[k.glass], mark: PIGMENT_TEXT[k.glass] }
				: { pane: GLASS[k.glass][0], mark: GLASS[k.glass][1] };
		return { ...k, ...tone, list, total: list.reduce((s, a) => s + a.balance_cents, 0) };
	}).filter((g) => g.list.length > 0);

	// the wheel shows where money is kept: what a card owes takes no pane
	const parts = groups.filter((g) => g.total > 0);
	const kept = parts.reduce((s, g) => s + g.total, 0);
	const owing = groups.some((g) => g.total < 0);
	const share = (cents: number) => {
		if (cents <= 0 || kept <= 0) return "—";
		const p = (cents / kept) * 100;
		return p < 1 ? "<1%" : `${Math.round(p)}%`;
	};

	const tools = (account: Account) => (
		<span className="ac-tools">
			<button type="button" onClick={() => openEdit(account)} aria-label={`Edit ${account.name}`}>
				<Pencil size={13} />
			</button>
			<button type="button" onClick={() => handleArchive(account.id)} aria-label={`Archive ${account.name}`}>
				<Archive size={13} />
			</button>
		</span>
	);

	return (
		<main id="accounts-v2">
			<div className="ac-head">
				<h1 className="ac-heading">Accounts</h1>
				<div className="ac-actions">
					{archived.length > 0 && (
						<button type="button" className="ac-btn" onClick={() => setShowArchived(!showArchived)}>
							{showArchived ? "Hide" : "Show"} archived ({archived.length})
						</button>
					)}
					<button type="button" className="ac-btn is-primary" onClick={openCreate}>
						New account
					</button>
				</div>
			</div>

			{!loaded ? (
				<p className="ac-empty">Reading the accounts…</p>
			) : active.length === 0 ? (
				<p className="ac-empty">No accounts yet. Add the first with “New account”.</p>
			) : (
				<section className="ac-treasury">
					{parts.length > 0 ? (
						<AllocationPie
							title="Where it is kept"
							note="by kind of account"
							data={parts.map((g) => ({ name: g.label, value: g.total, tone: g.pane }))}
							hub={reais(kept)}
							hubNote={owing ? "before the cards" : "in all"}
							lit={lit}
							onLight={setLit}
						/>
					) : (
						<p className="ac-pie-empty">Nothing is kept in any account yet.</p>
					)}

					<div className="ac-ledger">
						{groups.map((g) => {
							const k = parts.indexOf(g);
							return (
								<div
									key={g.type}
									className={`ac-group${k >= 0 && lit === k ? " is-lit" : ""}`}
									style={{ "--tone": g.mark } as React.CSSProperties}
									onMouseEnter={() => setLit(k >= 0 ? k : null)}
									onMouseLeave={() => setLit(null)}
								>
									<h2 className="ac-group-head">
										<i />
										<span>{g.label}</span>
										<b className="ac-leader" />
										<em>{share(g.total)}</em>
										<strong className={g.total < 0 ? "is-negative" : ""}>{centsToBrl(g.total)}</strong>
									</h2>
									<ul>
										{g.list.map((a) => (
											<li
												key={a.id}
												className={`ac-row${a.balance_cents === 0 ? " is-zero" : ""}`}
											>
												<span className="ac-name">{a.name}</span>
												{tools(a)}
												<b className="ac-leader" />
												{g.list.length > 1 && <em>{share(a.balance_cents)}</em>}
												<strong className={a.balance_cents < 0 ? "is-negative" : ""}>
													{centsToBrl(a.balance_cents)}
												</strong>
											</li>
										))}
									</ul>
								</div>
							);
						})}

						<div className="ac-sum">
							<span>Total balance</span>
							<b className="ac-leader" />
							<strong className={totalBalance < 0 ? "is-negative" : ""}>{centsToBrl(totalBalance)}</strong>
						</div>
					</div>
				</section>
			)}

			{showArchived && archived.length > 0 && (
				<section className="ac-archive">
					<h2 className="ac-heading">Archived</h2>
					<ul>
						{archived.map((a) => (
							<li key={a.id} className="ac-row">
								<span className="ac-name">{a.name}</span>
								<span className="ac-kind">{KIND_LABEL[a.type]}</span>
								<span className="ac-tools">
									<button type="button" onClick={() => handleUnarchive(a.id)} aria-label={`Restore ${a.name}`}>
										<ArchiveRestore size={13} />
									</button>
									<button
										type="button"
										className="is-danger"
										onClick={() => handleDelete(a.id)}
										aria-label={`Delete ${a.name}`}
									>
										<X size={13} />
									</button>
								</span>
								<b className="ac-leader" />
								<strong className={a.balance_cents < 0 ? "is-negative" : ""}>{centsToBrl(a.balance_cents)}</strong>
							</li>
						))}
					</ul>
				</section>
			)}

			{modalOpen && (
				<AccountModal account={editingAccount} onClose={() => setModalOpen(false)} onSave={fetch} />
			)}
		</main>
	);
};

export default Accounts;
