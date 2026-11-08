import { CircleDot, Coins, DollarSign, Orbit, TrendingUp } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AllocationPie, {
	type PieDatum,
} from "../components/finance/AllocationPie";
import BudgetEditor from "../components/finance/BudgetEditor";
import YearlyChart from "../components/finance/YearlyChart";
import {
	getActiveAccounts,
	getAllCategories,
	getBudgetGroupsWithCategories,
	getTransactionsInRange,
	getTransfersInRange,
	getYearlyChartData,
} from "../services/db/finance";
import { centsToBrl } from "../services/formats";
import { monthRange, toYYYYMM } from "../services/monthlyCashFlowHelper";
import { useTheme } from "../services/theme";
import { themeCopy } from "../services/themeCopy";
import type {
	Account,
	BudgetGroupWithCategories,
	Category,
	MonthlyChartData,
	TransactionWithDetails,
	TransferWithDetails,
} from "../types/IFinance";

const DEFAULT_SALARY_KEY = "finance-default-salary";
const DEFAULT_SALARY = 300000;

const Finance: React.FC = () => {
	const theme = useTheme();
	const copy = themeCopy(theme).finance;
	const now = new Date();
	const [usdBrl, setUsdBrl] = useState<string | null>(null);
	const [groups, setGroups] = useState<BudgetGroupWithCategories[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [transactions, setTransactions] = useState<TransactionWithDetails[]>(
		[],
	);
	const [transfers, setTransfers] = useState<TransferWithDetails[]>([]);
	const [accounts, setAccounts] = useState<Account[]>([]);
	const [yearlyData, setYearlyData] = useState<MonthlyChartData[]>([]);
	const [defaultSalary, setDefaultSalary] = useState<number>(
		Number(localStorage.getItem(DEFAULT_SALARY_KEY) ?? DEFAULT_SALARY),
	);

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
		// fetch USD/BRL
		fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL")
			.then((r) => r.json())
			.then((d) => {
				const rate = Number(d.USDBRL?.bid ?? 0);
				if (rate > 0) setUsdBrl(rate.toFixed(2).replace(".", ","));
			})
			.catch(() => setUsdBrl(null));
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

	// ── salary input ──
	const handleSalaryChange = (val: string) => {
		const cents = Math.round(Number(val.replace(",", ".")) * 100);
		if (!Number.isNaN(cents)) {
			setDefaultSalary(cents);
			try {
				localStorage.setItem(DEFAULT_SALARY_KEY, String(cents));
			} catch {
				// kept for this session only
			}
		}
	};

	const monthName = now.toLocaleString("en-US", { month: "long" });

	return (
		<main id="finance-v2">
			<div className="fn-content">
				{/* ── navigation + salary base ── */}
				<section className="fn-card fn-nav">
					<div className="fn-nav-links">
						<Link to="/personal-finance">
							<Coins size={12} />
							Personal Finance
						</Link>
						<Link to="/investments">
							<TrendingUp size={12} />
							Investments
						</Link>
					</div>

					<div className="fn-nav-salary">
						<label>
							<span>Base salary / income</span>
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
						<span className={`fn-rate${usdBrl ? "" : " is-off"}`}>
							<DollarSign size={12} />
							USD / BRL:{" "}
							<strong>{usdBrl ? `R$ ${usdBrl}` : "unavailable"}</strong>
							{usdBrl && <em>({copy.rateNote})</em>}
						</span>
					</div>
				</section>

				{/* ── charts row ── */}
				<div className="fn-row">
					<AllocationPie
						icon={Orbit}
						title={copy.ideal.title}
						tag={copy.ideal.tag}
						sub={copy.ideal.sub}
						data={idealPieData}
					/>
					<AllocationPie
						icon={CircleDot}
						title={copy.actual.title}
						tag={copy.actual.tag}
						sub={copy.actual.sub(monthName)}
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

export default Finance;
