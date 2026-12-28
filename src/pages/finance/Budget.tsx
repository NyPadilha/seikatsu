import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { pickedTone } from "../../components/art/palette";
import AllocationPie, { type PieDatum } from "../../components/finance/AllocationPie";
import BudgetEditor from "../../components/finance/BudgetEditor";
import YearlyChart from "../../components/finance/YearlyChart";
import { useTheme } from "../../hooks/useTheme";
import { type GroupBudget, budgetByGroup } from "../../services/budget";
import {
	getActiveAccounts,
	getAllCategories,
	getBudgetGroupsWithCategories,
	getTransactionsInRange,
	getTransfersInRange,
	getYearlyChartData,
} from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import { monthRange, toYYYYMM } from "../../services/monthlyCashFlowHelper";
import { getMonthlyIncome, setMonthlyIncome } from "../../services/settings";
import type {
	Account,
	BudgetGroupWithCategories,
	Category,
	MonthlyChartData,
	TransactionWithDetails,
	TransferWithDetails,
} from "../../types/IFinance";

const asMoney = (cents: number) =>
	(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "2.000,00" or "2000.50" or "2000": whichever way the number was typed
const parseMoney = (text: string): number | null => {
	const t = text.trim();
	if (!t) return null;
	const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
	return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};

const reais = (cents: number) => `R$ ${Math.round(cents / 100).toLocaleString("pt-BR")}`;

// what a group has left of its share; investing past the plan is no fault
const leftOf = (g: GroupBudget) => {
	const left = g.planned - g.spent;
	if (left >= 0) return { text: `${centsToBrl(left)} left`, cls: "is-left" };
	return g.name === "Investments"
		? { text: `${centsToBrl(-left)} beyond`, cls: "is-beyond" }
		: { text: `${centsToBrl(-left)} over`, cls: "is-expense" };
};

const Budget: React.FC = () => {
	const theme = useTheme();
	const now = new Date();
	const monthName = now.toLocaleDateString("en-US", { month: "long" });
	const [groups, setGroups] = useState<BudgetGroupWithCategories[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
	const [transfers, setTransfers] = useState<TransferWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [yearlyData, setYearlyData] = useState<MonthlyChartData[]>([]);
	const [defaultSalary, setDefaultSalary] = useState(getMonthlyIncome());
	const [salaryText, setSalaryText] = useState(asMoney(getMonthlyIncome()));

	const fetchAll = async () => {
		const [start, end] = monthRange(toYYYYMM(now));
		const [g, cats, txs, yearly, tfs, accs] = await Promise.all([
			getBudgetGroupsWithCategories(),
			getAllCategories(),
			getTransactionsInRange(start, end),
			getYearlyChartData(now.getFullYear()),
			getTransfersInRange(start, end),
			getActiveAccounts(),
		]);
		setGroups(g);
		setCategories(cats);
		setTransactions(txs);
		setYearlyData(yearly);
		setTransfers(tfs);
		setAccounts(accs);
	};

	useEffect(() => {
		fetchAll();
	}, []);

	// the month's real income wins over the planned figure once there is any
	const monthIncome = useMemo(
		() => transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.value_cents, 0),
		[transactions],
	);
	const salaryBase = monthIncome > 0 ? monthIncome : defaultSalary;

	const budget = useMemo(
		() => budgetByGroup(groups, transactions, transfers, accounts, salaryBase),
		[groups, transactions, transfers, accounts, salaryBase],
	);

	const plannedPct = groups.reduce((s, g) => s + g.percentage, 0);
	const spent = budget.reduce((s, g) => s + g.spent, 0);
	const unspent = salaryBase - spent;
	const blankWord = theme === "scriptorium" ? "left blank" : "still free";

	const planPie: PieDatum[] = [
		...budget.map((g) => ({ name: g.name, value: g.planned, tone: pickedTone(theme, g.color) })),
		...(plannedPct < 100
			? [{ name: "Unplanned", value: Math.round((salaryBase * (100 - plannedPct)) / 100), tone: "", blank: true }]
			: []),
	];
	const monthPie: PieDatum[] = [
		...budget.filter((g) => g.spent > 0).map((g) => ({ name: g.name, value: g.spent, tone: pickedTone(theme, g.color) })),
		...(unspent > 0 ? [{ name: blankWord, value: unspent, tone: "", blank: true }] : []),
	];

	const saveSalary = () => {
		const cents = parseMoney(salaryText);
		if (cents === null) {
			setSalaryText(asMoney(defaultSalary));
			return;
		}
		setDefaultSalary(cents);
		setMonthlyIncome(cents);
		setSalaryText(asMoney(cents));
	};

	return (
		<main id="finance-v2">
			<div className="fn-side">
				<section className="fn-panel fn-income">
					<h3 className="fn-heading">Monthly income</h3>
					<label className="fn-money">
						<em>R$</em>
						<input
							type="text"
							inputMode="decimal"
							value={salaryText}
							onChange={(e) => setSalaryText(e.target.value)}
							onBlur={saveSalary}
							onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
							aria-label="Monthly income"
						/>
					</label>
					<p className="fn-note">
						{monthIncome > 0 ? (
							<>
								{monthName}'s real income is used instead: <strong>{centsToBrl(monthIncome)}</strong>
							</>
						) : (
							<>Nothing earned in {monthName} yet, so the plan uses this.</>
						)}
					</p>
				</section>

				<BudgetEditor groups={groups} allCategories={categories} salaryBase={salaryBase} onChange={fetchAll} />
			</div>

			<div className="fn-main">
				<section className="fn-panel fn-month">
					<AllocationPie title="Plan" data={planPie} hub={reais(salaryBase)} hubNote="planned" />
					<AllocationPie
						title="This month"
						data={monthPie}
						hub={reais(Math.abs(unspent))}
						hubNote={unspent < 0 ? "spent past it" : blankWord}
					/>
					<div className="fn-table">
						<h3 className="fn-heading">{monthName}</h3>
						<div className="fn-tr is-head">
							<span>Group</span>
							<span>Plan</span>
							<span>This month</span>
							<span>Left</span>
						</div>
						{budget.map((g) => {
							const left = leftOf(g);
							return (
								<div
									key={g.id}
									className="fn-tr"
									style={{ "--tint": pickedTone(theme, g.color, true) } as React.CSSProperties}
								>
									<span className="fn-tr-name">
										<i />
										{g.name}
									</span>
									<span className="fn-tr-plan">{centsToBrl(g.planned)}</span>
									<span>{centsToBrl(g.spent)}</span>
									<span className={`fn-tr-left ${left.cls}`}>{left.text}</span>
								</div>
							);
						})}
						<div className="fn-tr is-free">
							<span className="fn-tr-name">
								<i />
								{unspent < 0 ? "Spent past income" : blankWord[0].toUpperCase() + blankWord.slice(1)}
							</span>
							<span />
							<span className={unspent < 0 ? "is-expense" : undefined}>{centsToBrl(Math.abs(unspent))}</span>
							<span />
						</div>
					</div>
				</section>

				<YearlyChart year={now.getFullYear()} data={yearlyData} />
			</div>
		</main>
	);
};

export default Budget;
