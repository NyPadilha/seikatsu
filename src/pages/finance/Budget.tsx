import { CircleDot, Orbit } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import AllocationPie, {
	type PieDatum,
} from "../../components/finance/AllocationPie";
import BudgetEditor from "../../components/finance/BudgetEditor";
import YearlyChart from "../../components/finance/YearlyChart";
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
import { COPY } from "../../services/copy";
import { getMonthlyIncome, setMonthlyIncome } from "../../services/settings";
import type {
	Account,
	BudgetGroupWithCategories,
	Category,
	MonthlyChartData,
	TransactionWithDetails,
	TransferWithDetails,
} from "../../types/IFinance";

const Budget: React.FC = () => {
	const copy = COPY.finance;
	const now = new Date();
	const [groups, setGroups] = useState<BudgetGroupWithCategories[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [transactions, setTransactions] = useState<TransactionWithDetails[]>(
		[],
	);
	const [transfers, setTransfers] = useState<TransferWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [yearlyData, setYearlyData] = useState<MonthlyChartData[]>([]);
	const [defaultSalary, setDefaultSalary] = useState(getMonthlyIncome());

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

	// ── income this month ──
	const monthIncome = useMemo(
		() =>
			transactions
				.filter((t) => t.type === "income")
				.reduce((s, t) => s + t.value_cents, 0),
		[transactions],
	);
	const salaryBase = monthIncome > 0 ? monthIncome : defaultSalary;

	// ── ideal pie data ──
	const idealPieData: PieDatum[] = useMemo(
		() =>
			groups.map((g) => ({
				name: g.name,
				value: Math.round((g.percentage / 100) * salaryBase),
				color: g.color,
			})),
		[groups, salaryBase],
	);

	// ── actual pie data ──
	const actualPieData: PieDatum[] = useMemo(() => {
		const investmentAccountIds = new Set(
			accounts.filter((a) => a.type === "investment").map((a) => a.id),
		);

		// sum transfers TO investment accounts this month
		const investedThisMonth = transfers
			.filter((t) => investmentAccountIds.has(t.to_account_id))
			.reduce((s, t) => s + t.value_cents, 0);

		const groupSpend = groups.map((g) => {
			if (g.name === "Investments") {
				// use transfers to investment accounts instead of transactions
				return { name: g.name, value: investedThisMonth, color: g.color };
			}
			const spent = transactions
				.filter(
					(t) => t.type === "expense" && g.category_ids.includes(t.category_id),
				)
				.reduce((s, t) => s + t.value_cents, 0);
			return { name: g.name, value: spent, color: g.color };
		});
		const totalSpent = groupSpend.reduce((s, g) => s + g.value, 0);
		const unspent = Math.max(salaryBase - totalSpent, 0);
		return [
			...groupSpend.filter((g) => g.value > 0),
			...(unspent > 0
				? [{ name: "Unspent", value: unspent, color: "#6b7280" }]
				: []),
		];
	}, [groups, transactions, transfers, accounts, salaryBase]);

	// ── income input ──
	const handleSalaryChange = (val: string) => {
		const cents = Math.round(Number(val.replace(",", ".")) * 100);
		if (!Number.isNaN(cents)) {
			setDefaultSalary(cents);
			setMonthlyIncome(cents);
		}
	};


	return (
		<main id="finance-v2">
			<div className="fn-content">
				{/* ── monthly income ── */}
				<section className="fn-card fn-nav">
				<div className="fn-nav-salary">
						<label>
							<span>Monthly income</span>
							<div className="fn-money">
								<em>R$</em>
								<input
									type="number"
									step="0.01"
									defaultValue={(defaultSalary / 100).toFixed(2)}
									onBlur={(e) => handleSalaryChange(e.target.value)}
									placeholder="3000.00"
								/>
							</div>
						</label>
						{monthIncome > 0 && (
							<span className="fn-note">
								<i />
								<em>{copy.incomeNote}</em>
								<strong>{centsToBrl(monthIncome)}</strong>
							</span>
						)}
					</div>
				</section>

				{/* ── charts row ── */}
				<div className="fn-row">
					<AllocationPie
						icon={Orbit}
						title={copy.ideal.title}
						data={idealPieData}
					/>
					<AllocationPie
						icon={CircleDot}
						title={copy.actual.title}
						data={actualPieData}
					/>
					<BudgetEditor
						groups={groups}
						allCategories={categories}
						salaryBase={salaryBase}
						onChange={fetchAll}
					/>
				</div>

				{/* ── yearly chart ── */}
				<YearlyChart year={now.getFullYear()} data={yearlyData} />
			</div>
		</main>
	);
};

export default Budget;
