import { Feather, Pencil, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { pickedTone } from "../../components/art/palette";
import CategoriesModal from "../../components/finance/CategoriesModal";
import PayBillModal from "../../components/finance/PayBillModal";
import RecurringModal from "../../components/finance/RecurringModal";
import RecurringPending from "../../components/finance/RecurringPending";
import TransactionModal from "../../components/finance/TransactionModal";
import TransferModal from "../../components/finance/TransferModal";
import { useTheme } from "../../hooks/useTheme";
import { budgetBase, budgetByGroup } from "../../services/budget";
import { groupCategories } from "../../services/categories";
import { COPY } from "../../services/copy";
import { formatMonthLong } from "../../services/dates";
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
import { centsToBrl } from "../../services/formats";
import { monthRange, prevMonth, toYYYYMM } from "../../services/monthlyCashFlowHelper";
import type {
	Account,
	BudgetGroupWithCategories,
	Category,
	DailyEntry,
	RecurringRuleWithDetails,
	TransactionWithDetails,
	TransferWithDetails,
} from "../../types/IFinance";

const nextMonth = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return toYYYYMM(new Date(y, m, 1));
};

const isoDay = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// "Thursday 24", or "Today · Sunday 27"
const dayName = (iso: string, today: string) => {
	const d = new Date(`${iso}T12:00:00`);
	const name = `${d.toLocaleDateString("en-US", { weekday: "long" })} ${d.getDate()}`;
	return iso === today ? `Today · ${name}` : name;
};

const SMALL = "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
// the ledger's foot counts in words, as a clerk would: "sixteen entries"
const inWords = (n: number) =>
	n < 20 ? SMALL[n] : n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${SMALL[n % 10]}` : ""}` : String(n);

type Modal = "income" | "expense" | "transfer" | "paybill" | "categories" | "recurring" | null;

interface Day {
	date: string;
	entries: DailyEntry[];
	net: number;
	money: boolean; // anything in or out, not only moves between accounts
}

const Daily: React.FC = () => {
	const copy = COPY.daily;
	const theme = useTheme();
	const today = isoDay(new Date());
	const [month, setMonth] = useState(toYYYYMM(new Date()));
	const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
	const [transfers, setTransfers] = useState<TransferWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [groups, setGroups] = useState<BudgetGroupWithCategories[]>([]);
	const [editTx, setEditTx] = useState<TransactionWithDetails | null>(null);
	const [editTf, setEditTf] = useState<TransferWithDetails | null>(null);

	const [filterAccount, setFilterAccount] = useState<number | null>(null);
	const [filterCategory, setFilterCategory] = useState<number | null>(null);
	const [filterType, setFilterType] = useState<"income" | "expense" | "transfer" | null>(null);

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

	// merge and sort, newest first
	const entries = useMemo<DailyEntry[]>(() => {
		const txEntries: DailyEntry[] = transactions
			.filter((t) => {
				if (filterAccount && t.account_id !== filterAccount) return false;
				if (filterCategory && t.category_id !== filterCategory) return false;
				if (filterType === "transfer") return false;
				if (filterType && t.type !== filterType) return false;
				return true;
			})
			.map((t) => ({ kind: "transaction", data: t }));

		const tfEntries: DailyEntry[] = transfers
			.filter((t) => {
				if (filterType && filterType !== "transfer") return false;
				if (filterCategory) return false;
				if (filterAccount && t.from_account_id !== filterAccount && t.to_account_id !== filterAccount) return false;
				return true;
			})
			.map((t) => ({ kind: "transfer", data: t }));

		return [...txEntries, ...tfEntries].sort((a, b) => b.data.date.localeCompare(a.data.date));
	}, [transactions, transfers, filterAccount, filterCategory, filterType]);

	// the ledger is kept by day, each day with what it left in or took out
	const days = useMemo(() => {
		const out: Day[] = [];
		for (const e of entries) {
			let day = out[out.length - 1];
			if (!day || day.date !== e.data.date) {
				day = { date: e.data.date, entries: [], net: 0, money: false };
				out.push(day);
			}
			day.entries.push(e);
			if (e.kind === "transaction") {
				day.net += e.data.type === "income" ? e.data.value_cents : -e.data.value_cents;
				day.money = true;
			}
		}
		return out;
	}, [entries]);

	// summary
	const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.value_cents, 0);
	const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.value_cents, 0);
	const balance = totalIncome - totalExpense;

	// what each budget group has left this month, the Budget tab's numbers
	const budget = useMemo(
		() => budgetByGroup(groups, transactions, transfers, accounts, budgetBase(transactions)),
		[groups, transactions, transfers, accounts],
	);

	// a category wears its budget group's colour; income its own
	const groupTint = useMemo(() => {
		const map = new Map<number, string>();
		for (const g of groups) for (const id of g.category_ids) map.set(id, pickedTone(theme, g.color, true));
		return map;
	}, [groups, theme]);
	const dotFor = (t: TransactionWithDetails) =>
		t.type === "income" ? "var(--in)" : (groupTint.get(t.category_id) ?? "var(--neutral)");

	const held = accounts.filter((a) => a.balance_cents !== 0);
	const monthName = new Date(`${month}-15T12:00:00`).toLocaleDateString("en-US", { month: "long" });
	const EditIcon = theme === "scriptorium" ? Feather : Pencil;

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
				<TransactionModal type="income" accounts={accounts} categories={categories} onSave={fetchData} onClose={close} />
			)}
			{modal === "expense" && (
				<TransactionModal type="expense" accounts={accounts} categories={categories} onSave={fetchData} onClose={close} />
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
				<TransferModal accounts={accounts} editing={editTf} onSave={fetchData} onClose={() => setEditTf(null)} />
			)}
			{modal === "transfer" && <TransferModal accounts={accounts} onSave={fetchData} onClose={close} />}
			{modal === "paybill" && <PayBillModal accounts={accounts} onSave={fetchData} onClose={close} />}
			{modal === "categories" && <CategoriesModal onChange={fetchData} onClose={close} />}
			{modal === "recurring" && (
				<RecurringModal categories={categories} accounts={accounts} onChange={fetchData} onClose={close} />
			)}

			{/* ── the month at the side: its sums, the ways to log, what's held, what's left ── */}
			<div className="dy-side">
				<section className="dy-panel dy-sums">
					<div className="dy-month">
						<button type="button" onClick={() => setMonth(prevMonth(month))} aria-label="Previous month">
							‹
						</button>
						<span>{formatMonthLong(month)}</span>
						<button type="button" onClick={() => setMonth(nextMonth(month))} aria-label="Next month">
							›
						</button>
					</div>
					<div className="dy-fig">
						<span>{copy.income}</span>
						<strong className="is-income">{centsToBrl(totalIncome)}</strong>
					</div>
					<div className="dy-fig">
						<span>{copy.expense}</span>
						<strong className="is-expense">{centsToBrl(totalExpense)}</strong>
					</div>
					<div className="dy-fig">
						<span>{copy.balance}</span>
						<strong className={balance < 0 ? "is-expense" : undefined}>
							{balance < 0 ? "−" : ""}
							{centsToBrl(Math.abs(balance))}
						</strong>
					</div>
				</section>

				<section className="dy-panel dy-acts">
					<div className="dy-act-grid">
						<button type="button" className="dy-act is-income" onClick={() => setModal("income")}>
							+ Income
						</button>
						<button type="button" className="dy-act is-expense" onClick={() => setModal("expense")}>
							− Expense
						</button>
						<button type="button" className="dy-act is-transfer" onClick={() => setModal("transfer")}>
							⇄ Transfer
						</button>
						<button type="button" className="dy-act is-bill" onClick={() => setModal("paybill")}>
							▭ Pay bill
						</button>
					</div>
					<div className="dy-quiet">
						<button type="button" onClick={() => setModal("recurring")}>
							↻ Recurring
						</button>
						<button type="button" onClick={() => setModal("categories")}>
							❖ Categories
						</button>
					</div>
				</section>

				{held.length > 0 && (
					<section className="dy-panel dy-held">
						<h3 className="dy-heading">Accounts</h3>
						{held.map((a) => (
							<div key={a.id} className="dy-held-row">
								<span>{a.name}</span>
								<strong className={a.balance_cents < 0 ? "is-expense" : undefined}>
									{a.balance_cents < 0 ? "−" : ""}
									{centsToBrl(Math.abs(a.balance_cents))}
								</strong>
							</div>
						))}
					</section>
				)}

				{budget.length > 0 && (
					<section className="dy-panel dy-budget">
						<h3 className="dy-heading">Budget</h3>
						<div className="dy-bars">
							{budget.map((g) => {
								const left = g.planned - g.spent;
								const invest = g.name === "Investments";
								const fill = g.planned > 0 ? Math.min(100, (g.spent / g.planned) * 100) : g.spent > 0 ? 100 : 0;
								const state = left >= 0 ? "" : invest ? " is-beyond" : " is-over";
								return (
									<div
										key={g.id}
										className={`dy-bar${state}`}
										title={`${centsToBrl(g.spent)} of ${centsToBrl(g.planned)}`}
										style={
											{
												"--glass": pickedTone(theme, g.color),
												"--tint": pickedTone(theme, g.color, true),
												"--fill": `${fill}%`,
											} as React.CSSProperties
										}
									>
										<p>
											<span className="dy-bar-name">{g.name}</span>
											<span className="dy-bar-note">
												{left >= 0
													? `${centsToBrl(left)} ${invest ? "to invest" : "left"}`
													: `${centsToBrl(-left)} ${invest ? "beyond the plan" : "over"}`}
											</span>
										</p>
										<div className="dy-came">
											<i />
										</div>
									</div>
								);
							})}
						</div>
					</section>
				)}
			</div>

			{/* ── the ledger, and how to sift it ── */}
			<div className="dy-main">
				<section className="dy-panel dy-filters">
					<div className="dy-selects">
						<label>
							<span>Account</span>
							<select
								value={filterAccount ?? ""}
								onChange={(e) => setFilterAccount(e.target.value ? Number(e.target.value) : null)}
							>
								<option value="">All accounts</option>
								{accounts.map((a) => (
									<option key={a.id} value={a.id}>
										{a.name}
									</option>
								))}
							</select>
						</label>
						<label>
							<span>Category</span>
							<select
								value={filterCategory ?? ""}
								onChange={(e) => setFilterCategory(e.target.value ? Number(e.target.value) : null)}
							>
								<option value="">All categories</option>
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
						<button type="button" className={!filterType ? "is-active" : ""} onClick={() => setFilterType(null)}>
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

				{/* ── recurring still unconfirmed this month ── */}
				<RecurringPending month={month} rules={rules} logged={loggedRules} onChange={fetchData} />

				<section className="dy-panel dy-ledger">
					<div className="dy-row is-head">
						<span className="is-right">Value</span>
						<span>Category</span>
						<span>Description</span>
						<span className="is-right">Account</span>
						<span />
					</div>

					<div className="dy-ledger-body">
						{days.length === 0 && <p className="dy-empty">Nothing recorded in {monthName}.</p>}

						{days.map((day) => (
							<div key={day.date} className="dy-day">
								<h4 className={`dy-day-head${day.date === today ? " is-today" : ""}`}>
									<span className="dy-day-name">{dayName(day.date, today)}</span>
									{day.money && (
										<span className={`dy-day-net ${day.net < 0 ? "is-expense" : "is-income"}`}>
											{day.net < 0 ? "−" : "+"}
											{centsToBrl(Math.abs(day.net))}
										</span>
									)}
								</h4>

								{day.entries.map((entry) => {
									if (entry.kind === "transaction") {
										const t = entry.data;
										return (
											<div key={`tx-${t.id}`} className="dy-row">
												<span className={`dy-value is-${t.type}`}>
													{t.type === "expense" ? "−" : "+"}
													{centsToBrl(t.value_cents)}
												</span>
												<span className="dy-category">
													<i style={{ "--dot": dotFor(t) } as React.CSSProperties} />
													<span className="dy-category-name">{t.category_name}</span>
													<button
														type="button"
														className={`dy-fixed${t.fixed ? " is-on" : ""}`}
														title={t.fixed ? "A fixed cost: click to mark it variable" : "Variable: click to mark it a fixed cost"}
														onClick={async () => {
															await setTransactionFixed(t.id, t.fixed ? 0 : 1);
															fetchData();
														}}
													>
														{t.fixed ? "FIX" : "VAR"}
													</button>
												</span>
												<span className="dy-obs">{t.obs ?? ""}</span>
												<span className="dy-account">{t.account_name}</span>
												<span className="dy-tools">
													<button type="button" onClick={() => setEditTx(t)} aria-label="Edit entry">
														<EditIcon size={14} />
													</button>
													<button
														type="button"
														className="is-delete"
														onClick={() => handleDeleteTransaction(t.id)}
														aria-label="Delete entry"
													>
														<X size={14} />
													</button>
												</span>
											</div>
										);
									}

									const tf = entry.data;
									return (
										<div key={`tf-${tf.id}`} className="dy-row">
											<span className="dy-value is-transfer">⇄ {centsToBrl(tf.value_cents)}</span>
											<span className="dy-category">
												<i style={{ "--dot": "var(--neutral)" } as React.CSSProperties} />
												<span className="dy-category-name">Transfer</span>
											</span>
											<span className="dy-obs">{tf.obs ?? ""}</span>
											<span className="dy-account">
												{tf.from_account_name} → <em>{tf.to_account_name}</em>
											</span>
											<span className="dy-tools">
												<button type="button" onClick={() => setEditTf(tf)} aria-label="Edit transfer">
													<EditIcon size={14} />
												</button>
												<button
													type="button"
													className="is-delete"
													onClick={() => handleDeleteTransfer(tf.id)}
													aria-label="Delete transfer"
												>
													<X size={14} />
												</button>
											</span>
										</div>
									);
								})}
							</div>
						))}

						{entries.length > 0 && (
							<p className="dy-foot">
								{inWords(entries.length)} {entries.length === 1 ? "entry" : "entries"} in {monthName}
							</p>
						)}
					</div>
				</section>
			</div>
		</main>
	);
};

export default Daily;
