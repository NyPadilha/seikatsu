import { ChevronLeft, ChevronRight, Table2 } from "lucide-react";
import type React from "react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { groupCategories } from "../../services/categories";
import {
	getAllCategories,
	getCategoryBudgets,
	getYearCategoryTotals,
	setCategoryBudget,
} from "../../services/db/finance";
import { brlInputToCents } from "../../services/formats";
import type { Category, CategoryMonthTotal } from "../../types/IFinance";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// whole reais keep the 12-month table readable; cents only matter in Daily
const fmt = (cents: number): string =>
	cents === 0 ? "–" : Math.round(cents / 100).toLocaleString("pt-BR");

const CashFlow: React.FC = () => {
	const now = new Date();
	const [year, setYear] = useState(now.getFullYear());
	const [totals, setTotals] = useState<CategoryMonthTotal[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [budgets, setBudgets] = useState<Record<number, number>>({});

	const load = async (y: number) => {
		const [t, cats, b] = await Promise.all([
			getYearCategoryTotals(y),
			getAllCategories(),
			getCategoryBudgets(),
		]);
		setTotals(t);
		setCategories(cats);
		setBudgets(b);
	};

	useEffect(() => {
		load(year);
	}, [year]);

	const currentMonth = year === now.getFullYear() ? now.getMonth() + 1 : null;
	// a past year averages over 12 months, the current one over the months so far
	const elapsed = year < now.getFullYear() ? 12 : (currentMonth ?? 12);

	// cells[categoryId][month 1-12] = cents
	const cells = useMemo(() => {
		const map: Record<number, number[]> = {};
		for (const t of totals) {
			if (!map[t.category_id]) map[t.category_id] = Array(13).fill(0);
			map[t.category_id][t.month] += t.total_cents;
		}
		return map;
	}, [totals]);

	const rowsFor = (type: "income" | "expense") =>
		categories.filter(
			(c) =>
				c.type === type &&
				((budgets[c.id] ?? 0) > 0 || cells[c.id]?.some((v) => v > 0)),
		);

	const incomeRows = useMemo(() => rowsFor("income"), [categories, budgets, cells]);
	const expenseRows = useMemo(() => rowsFor("expense"), [categories, budgets, cells]);

	const monthSum = (rows: Category[], month: number) =>
		rows.reduce((s, c) => s + (cells[c.id]?.[month] ?? 0), 0);

	// fixed vs variable, expenses only
	const fixedSplit = useMemo(() => {
		const fixed = Array(13).fill(0);
		const variable = Array(13).fill(0);
		const expenseIds = new Set(
			categories.filter((c) => c.type === "expense").map((c) => c.id),
		);
		for (const t of totals) {
			if (!expenseIds.has(t.category_id)) continue;
			(t.fixed ? fixed : variable)[t.month] += t.total_cents;
		}
		return { fixed, variable };
	}, [totals, categories]);

	const saveBudget = async (categoryId: number, raw: string) => {
		const cents = raw.trim() === "" ? 0 : brlInputToCents(raw) || 0;
		await setCategoryBudget(categoryId, cents);
		setBudgets((prev) => ({ ...prev, [categoryId]: cents }));
	};

	const budgetInput = (c: Category) => (
		<input
			type="number"
			step="1"
			min="0"
			placeholder="–"
			defaultValue={budgets[c.id] ? Math.round(budgets[c.id] / 100) : ""}
			onBlur={(e) => saveBudget(c.id, e.target.value)}
			onKeyDown={(e) => {
				if (e.key === "Enter") (e.target as HTMLInputElement).blur();
			}}
		/>
	);

	const categoryRow = (c: Category) => {
		const row = cells[c.id] ?? Array(13).fill(0);
		const total = row.reduce((a, v) => a + v, 0);
		const budget = budgets[c.id] ?? 0;
		return (
			<tr key={c.id}>
				<td className="cf2-name">{c.name}</td>
				{MONTHS.map((m, i) => {
					const v = row[i + 1];
					const over = c.type === "expense" && budget > 0 && v > budget;
					return (
						<td
							key={m}
							className={`num${over ? " is-over" : ""}${i + 1 === currentMonth ? " is-now" : ""}`}
						>
							{fmt(v)}
						</td>
					);
				})}
				<td className="num is-strong">{fmt(total)}</td>
				<td className="num">{fmt(Math.round(total / elapsed))}</td>
				<td className="num is-input">{budgetInput(c)}</td>
			</tr>
		);
	};

	const summaryRow = (
		label: string,
		valueAt: (month: number) => number,
		cls = "",
		budgetSum = 0,
	) => {
		const total = MONTHS.reduce((s, _, i) => s + valueAt(i + 1), 0);
		return (
			<tr className={`cf2-sum ${cls}`}>
				<td className="cf2-name">{label}</td>
				{MONTHS.map((m, i) => (
					<td key={m} className={`num${i + 1 === currentMonth ? " is-now" : ""}`}>
						{fmt(valueAt(i + 1))}
					</td>
				))}
				<td className="num is-strong">{fmt(total)}</td>
				<td className="num">{fmt(Math.round(total / elapsed))}</td>
				<td className="num">{fmt(budgetSum)}</td>
			</tr>
		);
	};

	// a section per plano-de-contas group, subtotal first, like the sheet
	const typeBlock = (type: "income" | "expense", rows: Category[]) =>
		groupCategories(rows).map(([group, list]) => (
			<Fragment key={`${type}-${group}`}>
				{summaryRow(
					group,
					(m) => monthSum(list, m),
					"is-group",
					list.reduce((s, c) => s + (budgets[c.id] ?? 0), 0),
				)}
				{list.map(categoryRow)}
			</Fragment>
		));

	return (
		<main id="cashflow-v2">
			<div className="cf2-head">
				<h1>
					<Table2 size={16} />
					Cash Flow
				</h1>
				<div className="cf2-year">
					<button type="button" onClick={() => setYear(year - 1)} aria-label="Previous year">
						<ChevronLeft size={14} />
					</button>
					<strong>{year}</strong>
					<button type="button" onClick={() => setYear(year + 1)} aria-label="Next year">
						<ChevronRight size={14} />
					</button>
				</div>
			</div>

			{incomeRows.length === 0 && expenseRows.length === 0 ? (
				<div className="cf2-empty">No transactions recorded for {year}.</div>
			) : (
				<div className="cf2-scroll">
					<table className="cf2-table">
						<thead>
							<tr>
								<th className="cf2-name">Category</th>
								{MONTHS.map((m, i) => (
									<th key={m} className={`num${i + 1 === currentMonth ? " is-now" : ""}`}>
										{m}
									</th>
								))}
								<th className="num">Total</th>
								<th className="num">Avg/mo</th>
								<th className="num">Budget/mo</th>
							</tr>
						</thead>
						<tbody>
							<tr className="cf2-section is-income">
								<td colSpan={16}>Income</td>
							</tr>
							{typeBlock("income", incomeRows)}
							{summaryRow("Total Income", (m) => monthSum(incomeRows, m), "is-income")}

							<tr className="cf2-section is-expense">
								<td colSpan={16}>Expenses</td>
							</tr>
							{typeBlock("expense", expenseRows)}
							{summaryRow("Total Expenses", (m) => monthSum(expenseRows, m), "is-expense")}

							{summaryRow(
								"Balance",
								(m) => monthSum(incomeRows, m) - monthSum(expenseRows, m),
								"is-balance",
							)}
							{summaryRow("Fixed Expenses", (m) => fixedSplit.fixed[m])}
							{summaryRow("Variable Expenses", (m) => fixedSplit.variable[m])}
							<tr className="cf2-sum is-rate">
								<td className="cf2-name">Savings Rate</td>
								{MONTHS.map((m, i) => {
									const inc = monthSum(incomeRows, i + 1);
									const rate =
										inc > 0
											? Math.round(
													((inc - monthSum(expenseRows, i + 1)) / inc) * 100,
												)
											: null;
									return (
										<td
											key={m}
											className={`num${rate !== null && rate < 0 ? " is-over" : ""}${i + 1 === currentMonth ? " is-now" : ""}`}
										>
											{rate === null ? "–" : `${rate}%`}
										</td>
									);
								})}
								{(() => {
									const inc = MONTHS.reduce(
										(s, _, i) => s + monthSum(incomeRows, i + 1),
										0,
									);
									const exp = MONTHS.reduce(
										(s, _, i) => s + monthSum(expenseRows, i + 1),
										0,
									);
									const rate =
										inc > 0 ? Math.round(((inc - exp) / inc) * 100) : null;
									return (
										<td className="num is-strong" colSpan={3}>
											{rate === null ? "–" : `${rate}% of income saved`}
										</td>
									);
								})()}
							</tr>
						</tbody>
					</table>
				</div>
			)}

			<p className="cf2-note">
				Spent per category per month, in R$. A red cell went past that
				category's monthly budget. Mark transactions as fixed or variable on
				the Daily tab.
			</p>
		</main>
	);
};

export default CashFlow;
