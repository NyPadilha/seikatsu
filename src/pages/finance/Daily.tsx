import {
	ArrowLeftRight,
	ArrowRight,
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	CreditCard,
	Landmark,
	Minus,
	Pencil,
	Plus,
	Repeat,
	Tags,
	X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import CategoriesModal from "../../components/finance/CategoriesModal";
import PayBillModal from "../../components/finance/PayBillModal";
import RecurringModal from "../../components/finance/RecurringModal";
import RecurringPending from "../../components/finance/RecurringPending";
import TransactionModal from "../../components/finance/TransactionModal";
import TransferModal from "../../components/finance/TransferModal";
import {
	deleteTransaction,
	deleteTransfer,
	getActiveAccounts,
	getAllCategories,
	getBudgetGroupsWithCategories,
	getRecurringLogForMonth,
	getRecurringRules,
	getTransactionsInRange,
	getTransfersInRange,
	setTransactionFixed,
} from "../../services/db/finance";
import { budgetBase, budgetByGroup } from "../../services/budget";
import { centsToBrl } from "../../services/formats";
import {
	monthRange,
	prevMonth,
	toYYYYMM,
} from "../../services/monthlyCashFlowHelper";
import { COPY } from "../../services/copy";
import { groupCategories } from "../../services/categories";
import type {
	Account,
	BudgetGroupWithCategories,
	Category,
	DailyEntry,
	RecurringRuleWithDetails,
	TransactionWithDetails,
	TransferWithDetails,
} from "../../types/IFinance";
import { formatMonthLong } from "../../services/dates";

const nextMonth = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	const d = new Date(y, m, 1);
	return toYYYYMM(d);
};

// categories carry no color of their own, so each name gets a stable one
const DOT_COLORS = [
	"#34d399",
	"#f472b6",
	"#fb923c",
	"#60a5fa",
	"#a78bfa",
	"#22d3ee",
	"#f87171",
	"#a3e635",
];

const dotFor = (name: string) => {
	let hash = 0;
	for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
	return DOT_COLORS[hash % DOT_COLORS.length];
};

type Modal =
	| "income"
	| "expense"
	| "transfer"
	| "paybill"
	| "categories"
	| "recurring"
	| null;

const Daily: React.FC = () => {
	const copy = COPY.daily;
	const now = new Date();
	const [month, setMonth] = useState(toYYYYMM(now));
	const [transactions, setTransactions] = useState<TransactionWithDetails[]>(
		[],
	);
	const [transfers, setTransfers] = useState<TransferWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [groups, setGroups] = useState<BudgetGroupWithCategories[]>([]);
	const [editTx, setEditTx] = useState<TransactionWithDetails | null>(null);
	const [editTf, setEditTf] = useState<TransferWithDetails | null>(null);

	const [filterAccount, setFilterAccount] = useState<number | null>(null);
	const [filterCategory, setFilterCategory] = useState<number | null>(null);
	const [filterType, setFilterType] = useState<
		"income" | "expense" | "transfer" | null
	>(null);

	const [modal, setModal] = useState<Modal>(null);
	const [rules, setRules] = useState<RecurringRuleWithDetails[]>([]);
	const [loggedRules, setLoggedRules] = useState<Set<number>>(new Set());

	const fetchData = async () => {
		const [start, end] = monthRange(month);
		const [txs, tfs, accs, cats, recRules, recLog, grps] = await Promise.all([
			getTransactionsInRange(start, end),
			getTransfersInRange(start, end),
			getActiveAccounts(),
			getAllCategories(),
			getRecurringRules(),
			getRecurringLogForMonth(month),
			getBudgetGroupsWithCategories(),
		]);
		setGroups(grps);
		setTransactions(txs);
		setTransfers(tfs);
		setAccounts(accs);
		setCategories(cats);
		setRules(recRules);
		setLoggedRules(new Set(recLog.map((l) => l.rule_id)));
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

		return [...txEntries, ...tfEntries].sort((a, b) =>
			b.data.date.localeCompare(a.data.date),
		);
	}, [transactions, transfers, filterAccount, filterCategory, filterType]);

	// summary
	const totalIncome = transactions
		.filter((t) => t.type === "income")
		.reduce((s, t) => s + t.value_cents, 0);
	const totalExpense = transactions
		.filter((t) => t.type === "expense")
		.reduce((s, t) => s + t.value_cents, 0);
	const balance = totalIncome - totalExpense;

	// what each budget group has left this month, the Budget tab's numbers
	const budget = useMemo(
		() =>
			budgetByGroup(
				groups,
				transactions,
				transfers,
				accounts,
				budgetBase(transactions),
			),
		[groups, transactions, transfers, accounts],
	);

	const handleDeleteTransaction = async (id: number) => {
		await deleteTransaction(id);
		fetchData();
	};

	const handleDeleteTransfer = async (id: number) => {
		await deleteTransfer(id);
		fetchData();
	};

	const close = () => setModal(null);

	return (
		<main id="daily-v2">
			{modal === "income" && (
				<TransactionModal
					type="income"
					accounts={accounts}
					categories={categories}
					onSave={fetchData}
					onClose={close}
				/>
			)}
			{modal === "expense" && (
				<TransactionModal
					type="expense"
					accounts={accounts}
					categories={categories}
					onSave={fetchData}
					onClose={close}
				/>
			)}
			{editTx && (
				<TransactionModal
					type={editTx.type}
					accounts={accounts}
					categories={categories}
					editing={editTx}
					onSave={fetchData}
					onClose={() => setEditTx(null)}
				/>
			)}
			{editTf && (
				<TransferModal
					accounts={accounts}
					editing={editTf}
					onSave={fetchData}
					onClose={() => setEditTf(null)}
				/>
			)}
			{modal === "transfer" && (
				<TransferModal accounts={accounts} onSave={fetchData} onClose={close} />
			)}
			{modal === "paybill" && (
				<PayBillModal accounts={accounts} onSave={fetchData} onClose={close} />
			)}
			{modal === "categories" && (
				<CategoriesModal onChange={fetchData} onClose={close} />
			)}
			{modal === "recurring" && (
				<RecurringModal
					categories={categories}
					accounts={accounts}
					onChange={fetchData}
					onClose={close}
				/>
			)}

			{/* ── month, summary, actions ── */}
			<section className="dy-card dy-top">
				<div className="dy-month">
					<button
						type="button"
						onClick={() => setMonth(prevMonth(month))}
						aria-label="Previous month"
					>
						<ChevronLeft size={14} />
					</button>
					<span>
						<CalendarDays size={14} />
						{formatMonthLong(month)}
					</span>
					<button
						type="button"
						onClick={() => setMonth(nextMonth(month))}
						aria-label="Next month"
					>
						<ChevronRight size={14} />
					</button>
				</div>

				<div className="dy-summary">
					<div>
						<span>{copy.income}</span>
						<strong className="is-income">{centsToBrl(totalIncome)}</strong>
					</div>
					<div>
						<span>{copy.expense}</span>
						<strong className="is-expense">{centsToBrl(totalExpense)}</strong>
					</div>
					<div>
						<span>{copy.balance}</span>
						<strong className={balance >= 0 ? "is-income" : "is-expense"}>
							{centsToBrl(balance)}
						</strong>
					</div>
				</div>

				<div className="dy-actions">
					<button type="button" onClick={() => setModal("recurring")}>
						<Repeat size={12} />
						Recurring
					</button>
					<button type="button" onClick={() => setModal("categories")}>
						<Tags size={12} />
						Categories
					</button>
					<button
						type="button"
						className="is-income"
						onClick={() => setModal("income")}
					>
						<Plus size={13} />
						Income
					</button>
					<button
						type="button"
						className="is-expense"
						onClick={() => setModal("expense")}
					>
						<Minus size={13} />
						Expense
					</button>
					<button
						type="button"
						className="is-transfer"
						onClick={() => setModal("transfer")}
					>
						<ArrowLeftRight size={13} />
						Transfer
					</button>
					<button
						type="button"
						className="is-paybill"
						onClick={() => setModal("paybill")}
					>
						<CreditCard size={13} />
						Pay Bill
					</button>
				</div>
			</section>

			{/* ── balances: every account holding money, updated as you log ── */}
			{accounts.some((a) => a.balance_cents !== 0) && (
				<div className="dy-balances">
					{accounts
						.filter((a) => a.balance_cents !== 0)
						.map((a) => (
							<div key={a.id}>
								<span>{a.name}</span>
								<strong className={a.balance_cents < 0 ? "is-expense" : ""}>
									{centsToBrl(a.balance_cents)}
								</strong>
							</div>
						))}
				</div>
			)}

			{/* ── budget: what each group has left this month ── */}
			{budget.length > 0 && (
				<div className="dy-balances dy-budget">
					{budget.map((g) => {
						const left = g.planned - g.spent;
						return (
							<div
								key={g.id}
								title={`${centsToBrl(g.spent)} of ${centsToBrl(g.planned)}`}
							>
								<i style={{ backgroundColor: g.color }} />
								<span>{g.name}</span>
								<strong className={left < 0 ? "is-expense" : ""}>
									{left < 0
										? `${centsToBrl(-left)} over`
										: `${centsToBrl(left)} ${g.name === "Investments" ? "to invest" : "left"}`}
								</strong>
							</div>
						);
					})}
				</div>
			)}

			{/* ── recurring still unconfirmed this month ── */}
			<RecurringPending
				month={month}
				rules={rules}
				logged={loggedRules}
				onChange={fetchData}
			/>

			{/* ── filters ── */}
			<section className="dy-card dy-filters">
				<div className="dy-selects">
					<label>
						<span>Account:</span>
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
					</label>
					<label>
						<span>Category:</span>
						<select
							value={filterCategory ?? ""}
							onChange={(e) =>
								setFilterCategory(e.target.value ? Number(e.target.value) : null)
							}
						>
							<option value="">All Categories</option>
							{groupCategories(categories).map(([group, list]) => (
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
				</div>

				<div className="dy-types">
					<button
						type="button"
						className={!filterType ? "is-active" : ""}
						onClick={() => setFilterType(null)}
					>
						All
					</button>
					{(["income", "expense", "transfer"] as const).map((t) => (
						<button
							key={t}
							type="button"
							className={filterType === t ? "is-active" : ""}
							onClick={() => setFilterType(filterType === t ? null : t)}
						>
							{t}
						</button>
					))}
				</div>
			</section>

			{/* ── ledger ── */}
			<section className="dy-card dy-ledger">
				<div className="dy-row is-head">
					<span>Date</span>
					<span className="is-right">Value</span>
					<span>Category</span>
					<span>Description</span>
					<span className="is-right">Account / Route</span>
					<span />
				</div>

				{entries.length === 0 && (
					<div className="dy-empty">No transactions for this period.</div>
				)}

				{entries.map((entry) => {
					if (entry.kind === "transaction") {
						const t = entry.data;
						return (
							<div key={`tx-${t.id}`} className="dy-row">
								<span className="dy-date">
									{t.date.slice(8)}/{t.date.slice(5, 7)}
								</span>
								<span className={`dy-value is-${t.type}`}>
									{t.type === "expense" ? "-" : "+"}
									{centsToBrl(t.value_cents)}
								</span>
								<span className="dy-category">
									<i style={{ backgroundColor: dotFor(t.category_name) }} />
									{t.category_name}
									<button
									type="button"
										className={`dy-fixed${t.fixed ? " is-on" : ""}`}
										title={
											t.fixed
												? "Fixed cost - click to mark as variable"
												: "Variable - click to mark as a fixed cost"
										}
										onClick={async () => {
											await setTransactionFixed(t.id, t.fixed ? 0 : 1);
											fetchData();
										}}
									>
										{t.fixed ? "FIX" : "VAR"}
									</button>
								</span>
								<span className="dy-obs">{t.obs ?? ""}</span>
								<span className="dy-account">
									<Landmark size={12} />
									{t.account_name}
								</span>
								<span className="dy-tools">
									<button
										type="button"
										className="dy-edit"
										onClick={() => setEditTx(t)}
										aria-label="Edit transaction"
									>
										<Pencil size={12} />
									</button>
									<button
										type="button"
										className="dy-delete"
										onClick={() => handleDeleteTransaction(t.id)}
										aria-label="Delete transaction"
									>
										<X size={12} />
									</button>
								</span>
							</div>
						);
					}

					const tf = entry.data;
					return (
						<div key={`tf-${tf.id}`} className="dy-row">
							<span className="dy-date">
								{tf.date.slice(8)}/{tf.date.slice(5, 7)}
							</span>
							<span className="dy-value is-transfer">
								<ArrowLeftRight size={12} />
								{centsToBrl(tf.value_cents)}
							</span>
							<span className="dy-category">
								<i style={{ backgroundColor: "#ededed" }} />
								Transfer
							</span>
							<span className="dy-obs">{tf.obs ?? ""}</span>
							<span className="dy-account">
								{tf.from_account_name}
								<ArrowRight size={12} />
								<em>{tf.to_account_name}</em>
							</span>
							<span className="dy-tools">
								<button
									type="button"
									className="dy-edit"
									onClick={() => setEditTf(tf)}
									aria-label="Edit transfer"
								>
									<Pencil size={12} />
								</button>
								<button
									type="button"
									className="dy-delete"
									onClick={() => handleDeleteTransfer(tf.id)}
									aria-label="Delete transfer"
								>
									<X size={12} />
								</button>
							</span>
						</div>
					);
				})}

				<div className="dy-foot">
					<span>
						{entries.length} transaction{entries.length === 1 ? "" : "s"}{" "}
						recorded for {formatMonthLong(month)}
					</span>
				</div>
			</section>
		</main>
	);
};

export default Daily;
