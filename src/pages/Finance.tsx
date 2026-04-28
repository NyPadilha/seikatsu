/** biome-ignore-all lint/suspicious/noExplicitAny: <explanation> */
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
	Area,
	AreaChart,
	CartesianGrid,
	Cell,
	Legend,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import BudgetEditor from "../components/finance/BudgetEditor";
import {
	getActiveAccounts,
	getAllCategories,
	getBudgetGroupsWithCategories,
	getTransactionsInRange,
	getTransfersInRange,
	getYearlyChartData,
} from "../services/db/finance";
import { centsToBrl } from "../services/formats";
import type {
	Account,
	BudgetGroupWithCategories,
	Category,
	MonthlyChartData,
	TransactionWithDetails,
	TransferWithDetails,
} from "../types/IFinance";

const toYYYYMM = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const monthRange = (ym: string): [string, string] => {
	const [y, m] = ym.split("-").map(Number);
	const start = `${ym}-01`;
	const end = `${ym}-${new Date(y, m, 0).getDate().toString().padStart(2, "0")}`;
	return [start, end];
};

const DEFAULT_SALARY_KEY = "finance-default-salary";
const DEFAULT_SALARY = 300000;

const RADIAN = Math.PI / 180;
const renderCustomLabel = ({
	cx,
	cy,
	midAngle,
	innerRadius,
	outerRadius,
	percent,
}: any) => {
	if (percent < 0.04) return null;
	const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
	const x = cx + radius * Math.cos(-midAngle * RADIAN);
	const y = cy + radius * Math.sin(-midAngle * RADIAN);
	return (
		<text
			x={x}
			y={y}
			fill="white"
			textAnchor="middle"
			dominantBaseline="central"
			fontSize={11}
			fontWeight={700}
		>
			{`${(percent * 100).toFixed(0)}%`}
		</text>
	);
};

const formatBrlShort = (v: number) => {
	if (v >= 100000) return `R$${(v / 100000).toFixed(0)}k`;
	return `R$${(v / 100).toFixed(0)}`;
};

const Finance: React.FC = () => {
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
	const idealPieData = useMemo(
		() =>
			groups.map((g) => ({
				name: g.name,
				value: Math.round((g.percentage / 100) * salaryBase),
				color: g.color,
			})),
		[groups, salaryBase],
	);

	// ── actual pie data ──
	const actualPieData = useMemo(() => {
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
				? [{ name: "Unspent", value: unspent, color: "#444444" }]
				: []),
		];
	}, [groups, transactions, transfers, accounts, salaryBase]);

	// ── salary input ──
	const handleSalaryChange = (val: string) => {
		const cents = Math.round(Number(val.replace(",", ".")) * 100);
		if (!Number.isNaN(cents)) {
			setDefaultSalary(cents);
			localStorage.setItem(DEFAULT_SALARY_KEY, String(cents));
		}
	};

	return (
		<main id="finance">
			<div className="fin-nav">
				<Link to="/daily" className="btn">
					Daily
				</Link>
				<Link to="/accounts" className="btn">
					Accounts
				</Link>
				<Link to="/categories" className="btn">
					Categories
				</Link>
				<Link to="/financial-assets" className="btn">
					Financial Assets
				</Link>
				<Link to="/investments" className="btn">
					Investments
				</Link>
				{usdBrl ? (
					<span className="usd-rate">US$ 1 = R$ {usdBrl}</span>
				) : (
					<span className="usd-rate unavailable">Rate unavailable</span>
				)}
			</div>
			{/* ── salary base ── */}
			<div className="salary-row">
				<span>Base salary / income</span>
				<input
					type="number"
					step="0.01"
					defaultValue={(defaultSalary / 100).toFixed(2)}
					onBlur={(e) => handleSalaryChange(e.target.value)}
					placeholder="3000.00"
				/>
				{monthIncome > 0 && (
					<span className="salary-note">
						Using this month's income: {centsToBrl(monthIncome)}
					</span>
				)}
			</div>

			{/* ── charts row ── */}
			<div className="fin-charts-row">
				{/* ideal pie */}
				<div className="fin-card pie-card">
					<h3>Ideal Allocation</h3>
					<ResponsiveContainer width="100%" height={300}>
						<PieChart>
							<Pie
								data={idealPieData}
								cx="50%"
								cy="50%"
								outerRadius={125}
								dataKey="value"
								labelLine={false}
								label={renderCustomLabel}
							>
								{idealPieData.map((entry, index) => (
									// biome-ignore lint: Cell deprecated but fill prop on data doesn't work without it
									<Cell key={`cell-${index}`} fill={entry.color} />
								))}
							</Pie>
							<Tooltip formatter={(v) => centsToBrl(v as number)} />
							<Legend
								iconType="circle"
								iconSize={8}
								formatter={(value) => (
									<span style={{ fontSize: 11, color: "#B2B2B2" }}>
										{value}
									</span>
								)}
							/>
						</PieChart>
					</ResponsiveContainer>
				</div>

				{/* actual pie */}
				<div className="fin-card pie-card">
					<h3>This Month</h3>
					<ResponsiveContainer width="100%" height={300}>
						<PieChart>
							<Pie
								data={actualPieData}
								cx="50%"
								cy="50%"
								outerRadius={125}
								dataKey="value"
								labelLine={false}
								label={renderCustomLabel}
							>
								{actualPieData.map((entry, index) => (
									// biome-ignore lint: Cell deprecated but fill prop on data doesn't work without it
									<Cell key={`cell-${index}`} fill={entry.color} />
								))}
							</Pie>
							<Tooltip formatter={(v) => centsToBrl(v as number)} />
							<Legend
								iconType="circle"
								iconSize={8}
								formatter={(value) => (
									<span style={{ fontSize: 11, color: "#B2B2B2" }}>
										{value}
									</span>
								)}
							/>
						</PieChart>
					</ResponsiveContainer>
				</div>

				{/* budget editor */}
				<div className="fin-card editor-card">
					<BudgetEditor
						groups={groups}
						allCategories={categories}
						onChange={fetchAll}
					/>
				</div>
			</div>

			{/* ── yearly chart ── */}
			<div className="fin-card yearly-card">
				<h3>Income vs Expenses {now.getFullYear()}</h3>
				<ResponsiveContainer width="100%" height={240}>
					<AreaChart
						data={yearlyData}
						margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
					>
						<defs>
							<linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
								<stop offset="5%" stopColor="#008043" stopOpacity={0.5} />
								<stop offset="95%" stopColor="#008043" stopOpacity={0} />
							</linearGradient>
							<linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
								<stop offset="5%" stopColor="#C00F0C" stopOpacity={0.5} />
								<stop offset="95%" stopColor="#C00F0C" stopOpacity={0} />
							</linearGradient>
						</defs>
						<CartesianGrid strokeDasharray="3 3" stroke="#333" />
						<XAxis
							dataKey="month"
							tick={{ fill: "#B2B2B2", fontSize: 11 }}
							axisLine={false}
							tickLine={false}
						/>
						<YAxis
							tickFormatter={formatBrlShort}
							tick={{ fill: "#B2B2B2", fontSize: 10 }}
							axisLine={false}
							tickLine={false}
							width={50}
						/>
						<Tooltip
							formatter={(v, name) => [centsToBrl(v as number), name]}
							contentStyle={{
								background: "#1E1E1E",
								border: "1px solid #444",
								borderRadius: 6,
								fontSize: 12,
							}}
							labelStyle={{ color: "#B2B2B2" }}
						/>
						<Legend
							iconType="circle"
							iconSize={8}
							formatter={(value) => (
								<span style={{ fontSize: 11, color: "#B2B2B2" }}>{value}</span>
							)}
						/>
						<Area
							type="monotone"
							dataKey="income"
							name="Income"
							stroke="#008043"
							fill="url(#incomeGrad)"
							strokeWidth={2}
							dot={false}
						/>
						<Area
							type="monotone"
							dataKey="expense"
							name="Expenses"
							stroke="#C00F0C"
							fill="url(#expenseGrad)"
							strokeWidth={2}
							dot={false}
						/>
					</AreaChart>
				</ResponsiveContainer>
			</div>
		</main>
	);
};

export default Finance;
