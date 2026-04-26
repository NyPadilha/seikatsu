import {
	ArrowLeftRight,
	ChevronLeft,
	ChevronRight,
	CreditCard,
	Minus,
	Plus,
	X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import PayBillModal from "../../components/finance/PayBillModal";
import TransactionModal from "../../components/finance/TransactionModal";
import TransferModal from "../../components/finance/TransferModal";
import {
	deleteTransaction,
	deleteTransfer,
	getActiveAccounts,
	getAllCategories,
	getOpenCreditBills,
	getTransactionsInRange,
	getTransfersInRange,
} from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import type {
	Account,
	Category,
	CreditBill,
	DailyEntry,
	TransactionWithDetails,
	TransferWithDetails,
} from "../../types/IFinance";

const toYYYYMM = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const monthRange = (ym: string): [string, string] => {
	const [y, m] = ym.split("-").map(Number);
	const start = `${ym}-01`;
	const end = `${ym}-${new Date(y, m, 0).getDate().toString().padStart(2, "0")}`;
	return [start, end];
};

const prevMonth = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	const d = new Date(y, m - 2, 1);
	return toYYYYMM(d);
};

const nextMonth = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	const d = new Date(y, m, 1);
	return toYYYYMM(d);
};

const formatMonth = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
	});
};

const Daily: React.FC = () => {
	const now = new Date();
	const [month, setMonth] = useState(toYYYYMM(now));
	const [transactions, setTransactions] = useState<TransactionWithDetails[]>(
		[],
	);
	const [transfers, setTransfers] = useState<TransferWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [openBills, setOpenBills] = useState<CreditBill[]>([]);

	const [filterAccount, setFilterAccount] = useState<number | null>(null);
	const [filterCategory, setFilterCategory] = useState<number | null>(null);
	const [filterType, setFilterType] = useState<
		"income" | "expense" | "transfer" | null
	>(null);

	const [modal, setModal] = useState<
		"income" | "expense" | "transfer" | "paybill" | null
	>(null);

	const fetchData = async () => {
		const [start, end] = monthRange(month);
		const [txs, tfs, accs, cats, bills] = await Promise.all([
			getTransactionsInRange(start, end),
			getTransfersInRange(start, end),
			getActiveAccounts(),
			getAllCategories(),
			getOpenCreditBills(),
		]);
		setTransactions(txs);
		setTransfers(tfs);
		setAccounts(accs);
		setCategories(cats);
		setOpenBills(bills);
	};

	useEffect(() => {
		fetchData();
	}, [month]);

	// merge and sort
	const entries = useMemo<DailyEntry[]>(() => {
		const txEntries: DailyEntry[] = transactions
			.filter((t) => {
				if (filterAccount && t.account_id !== filterAccount) return false;
				if (filterCategory && t.category_id !== filterCategory) return false;
				if (filterType && filterType !== "transfer" && t.type !== filterType)
					return false;
				if (filterType === "transfer") return false;
				return true;
			})
			.map((t) => ({ kind: "transaction", data: t }));

		const tfEntries: DailyEntry[] = transfers
			.filter((t) => {
				if (filterType && filterType !== "transfer") return false;
				if (
					filterAccount &&
					t.from_account_id !== filterAccount &&
					t.to_account_id !== filterAccount
				)
					return false;
				return true;
			})
			.map((t) => ({ kind: "transfer", data: t }));

		return [...txEntries, ...tfEntries].sort((a, b) => {
			const da = a.kind === "transaction" ? a.data.date : a.data.date;
			const db2 = b.kind === "transaction" ? b.data.date : b.data.date;
			return db2.localeCompare(da);
		});
	}, [transactions, transfers, filterAccount, filterCategory, filterType]);

	// summary
	const totalIncome = transactions
		.filter((t) => t.type === "income")
		.reduce((s, t) => s + t.value_cents, 0);
	const totalExpense = transactions
		.filter((t) => t.type === "expense")
		.reduce((s, t) => s + t.value_cents, 0);

	const handleDeleteTransaction = async (id: number) => {
		await deleteTransaction(id);
		fetchData();
	};

	const handleDeleteTransfer = async (id: number) => {
		await deleteTransfer(id);
		fetchData();
	};

	return (
		<main id="daily">
			{modal === "income" && (
				<TransactionModal
					type="income"
					accounts={accounts}
					categories={categories}
					onSave={fetchData}
					onClose={() => setModal(null)}
				/>
			)}
			{modal === "expense" && (
				<TransactionModal
					type="expense"
					accounts={accounts}
					categories={categories}
					onSave={fetchData}
					onClose={() => setModal(null)}
				/>
			)}
			{modal === "transfer" && (
				<TransferModal
					accounts={accounts}
					onSave={fetchData}
					onClose={() => setModal(null)}
				/>
			)}
			{modal === "paybill" && (
				<PayBillModal
					bills={openBills}
					accounts={accounts}
					onSave={fetchData}
					onClose={() => setModal(null)}
				/>
			)}

			<div className="daily-header">
				<div className="month-nav">
					<button type="button" onClick={() => setMonth(prevMonth(month))}>
						<ChevronLeft size={16} />
					</button>
					<span>{formatMonth(month)}</span>
					<button type="button" onClick={() => setMonth(nextMonth(month))}>
						<ChevronRight size={16} />
					</button>
				</div>

				<div className="daily-actions">
					<button
						type="button"
						className="btn-income"
						onClick={() => setModal("income")}
					>
						<Plus size={14} /> Income
					</button>
					<button
						type="button"
						className="btn-expense"
						onClick={() => setModal("expense")}
					>
						<Minus size={14} /> Expense
					</button>
					<button
						type="button"
						className="btn-transfer"
						onClick={() => setModal("transfer")}
					>
						<ArrowLeftRight size={14} /> Transfer
					</button>
					<button
						type="button"
						className="btn-paybill"
						onClick={() => setModal("paybill")}
					>
						<CreditCard size={14} /> Pay Bill
					</button>
				</div>
			</div>

			<div className="daily-summary">
				<div className="summary-item income">
					<span>Income</span>
					<strong>{centsToBrl(totalIncome)}</strong>
				</div>
				<div className="summary-divider" />
				<div className="summary-item expense">
					<span>Expenses</span>
					<strong>{centsToBrl(totalExpense)}</strong>
				</div>
				<div className="summary-divider" />
				<div
					className={`summary-item balance ${totalIncome - totalExpense >= 0 ? "positive" : "negative"}`}
				>
					<span>Balance</span>
					<strong>{centsToBrl(totalIncome - totalExpense)}</strong>
				</div>
			</div>

			<div className="daily-filters">
				<select
					value={filterAccount ?? ""}
					onChange={(e) =>
						setFilterAccount(e.target.value ? Number(e.target.value) : null)
					}
				>
					<option value="">All Accounts</option>
					{accounts.map((a) => (
						<option key={a.id} value={a.id}>
							{a.name}
						</option>
					))}
				</select>
				<select
					value={filterCategory ?? ""}
					onChange={(e) =>
						setFilterCategory(e.target.value ? Number(e.target.value) : null)
					}
				>
					<option value="">All Categories</option>
					{categories.map((c) => (
						<option key={c.id} value={c.id}>
							{c.name}
						</option>
					))}
				</select>
				<div className="type-filters">
					{(["income", "expense", "transfer"] as const).map((t) => (
						<button
							key={t}
							type="button"
							className={filterType === t ? "active" : ""}
							onClick={() => setFilterType(filterType === t ? null : t)}
						>
							{t}
						</button>
					))}
				</div>
				{(filterAccount || filterCategory || filterType) && (
					<button
						type="button"
						className="clear-filters"
						onClick={() => {
							setFilterAccount(null);
							setFilterCategory(null);
							setFilterType(null);
						}}
					>
						Clear
					</button>
				)}
			</div>

			<div className="daily-list">
				{entries.length === 0 && (
					<div className="empty-state">No transactions for this period.</div>
				)}
				{entries.map((entry) => {
					if (entry.kind === "transaction") {
						const t = entry.data;
						return (
							<div key={`tx-${t.id}`} className={`daily-row ${t.type}`}>
								<span className="row-date">
									{t.date.slice(8)}/{t.date.slice(5, 7)}
								</span>
								<span className={`row-value ${t.type}`}>
									{t.type === "expense" ? "−" : "+"}
									{centsToBrl(t.value_cents)}
								</span>
								<span className="row-category">{t.category_name}</span>
								<span className="row-obs">{t.obs ?? ""}</span>
								<span className="row-account">{t.account_name}</span>
								<button
									type="button"
									className="row-delete"
									onClick={() => handleDeleteTransaction(t.id)}
								>
									<X size={12} />
								</button>
							</div>
						);
					}

					const tf = entry.data;
					return (
						<div key={`tf-${tf.id}`} className="daily-row transfer">
							<span className="row-date">
								{tf.date.slice(8)}/{tf.date.slice(5, 7)}
							</span>
							<span className="row-value transfer">
								<ArrowLeftRight size={11} /> {centsToBrl(tf.value_cents)}
							</span>
							<span className="row-category">Transfer</span>
							<span className="row-obs">{tf.obs ?? ""}</span>
							<span className="row-account">
								{tf.from_account_name} → {tf.to_account_name}
							</span>
							<button
								type="button"
								className="row-delete"
								onClick={() => handleDeleteTransfer(tf.id)}
							>
								<X size={12} />
							</button>
						</div>
					);
				})}
			</div>
		</main>
	);
};

export default Daily;
