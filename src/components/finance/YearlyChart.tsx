/** biome-ignore-all lint/suspicious/noExplicitAny: recharts label props are untyped */
import { TrendingUp, Wallet } from "lucide-react";
import type React from "react";
import {
	Area,
	AreaChart,
	CartesianGrid,
	ReferenceDot,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { centsToBrl } from "../../services/formats";
import { COPY } from "../../services/copy";
import type { MonthlyChartData } from "../../types/IFinance";

const formatBrlShort = (v: number) => {
	if (v >= 100000) return `R$${(v / 100000).toFixed(0)}k`;
	return `R$${(v / 100).toFixed(0)}`;
};

const short = (cents: number) =>
	`R$ ${Math.round(cents / 100).toLocaleString("pt-BR")}`;

// small pill that names a point of the curve ("R$ 3.500 (Peak)")
const tag =
	(text: string, color: string) =>
	({ viewBox }: any) => {
		const width = text.length * 5.2 + 12;
		return (
			<g>
				<rect
					x={viewBox.x - width / 2}
					y={viewBox.y - 28}
					width={width}
					height={14}
					rx={3}
					fill={`${color}33`}
					stroke={color}
					strokeWidth={0.8}
				/>
				<text
					x={viewBox.x}
					y={viewBox.y - 18.5}
					textAnchor="middle"
					fill={color}
					fontSize={8.5}
					fontWeight={700}
				>
					{text}
				</text>
			</g>
		);
	};

interface YearlyChartProps {
	year: number;
	data: MonthlyChartData[];
}

const YearlyChart: React.FC<YearlyChartProps> = ({ year, data }) => {
	const copy = COPY.finance.yearly;
	const income = "#14ae5c";
	const expense = "#ec221f";
	const axis = "#b2b2b2";
	const grid =
		"rgba(178, 178, 178, 0.12)";

	const inflow = data.reduce((s, d) => s + d.income, 0);
	const outflow = data.reduce((s, d) => s + d.expense, 0);
	const net = inflow - outflow;

	const peak = data.reduce<MonthlyChartData | null>(
		(best, d) => (d.expense > (best?.expense ?? 0) ? d : best),
		null,
	);
	const now = data[new Date().getMonth()];

	return (
		<section className="fn-card fn-yearly">
			<div className="fn-head">
				<div className="fn-title is-large">
					<TrendingUp size={16} />
					<h2>
						{copy.title} {year}
					</h2>
				</div>
				<div className="fn-totals">
					<span className="is-in">Total Inflow: <strong>{centsToBrl(inflow)}</strong></span>
					<span className="is-out">Total Outflow: <strong>{centsToBrl(outflow)}</strong></span>
					<span className="is-net">
						<Wallet size={12} />
						{copy.net}: <strong>{net >= 0 ? "+" : "-"}{centsToBrl(Math.abs(net))}</strong>
					</span>
				</div>
			</div>

			<ResponsiveContainer width="100%" height={240}>
				<AreaChart
					data={data}
					margin={{ top: 30, right: 20, left: 10, bottom: 0 }}
				>
					<defs>
						<linearGradient id="fnIncomeGrad" x1="0" y1="0" x2="0" y2="1">
							<stop offset="5%" stopColor={income} stopOpacity={0.4} />
							<stop offset="95%" stopColor={income} stopOpacity={0} />
						</linearGradient>
						<linearGradient id="fnExpenseGrad" x1="0" y1="0" x2="0" y2="1">
							<stop offset="5%" stopColor={expense} stopOpacity={0.4} />
							<stop offset="95%" stopColor={expense} stopOpacity={0} />
						</linearGradient>
					</defs>
					<CartesianGrid stroke={grid} vertical={false} />
					<XAxis
						dataKey="month"
						tick={{ fill: axis, fontSize: 10 }}
						axisLine={false}
						tickLine={false}
					/>
					<YAxis
						tickFormatter={formatBrlShort}
						tick={{ fill: axis, fontSize: 10 }}
						axisLine={false}
						tickLine={false}
						width={50}
					/>
					<Tooltip
						formatter={(v, name) => [centsToBrl(v as number), name]}
						contentStyle={{
							background: "#1e1e1e",
							border: `1px solid ${"#444444"}`,
							borderRadius: 4,
							fontSize: 12,
						}}
						labelStyle={{ color: axis }}
					/>
					<Area
						type="monotone"
						dataKey="income"
						name="Income"
						stroke={income}
						fill="url(#fnIncomeGrad)"
						strokeWidth={1.5}
						dot={false}
					/>
					<Area
						type="monotone"
						dataKey="expense"
						name="Expenses"
						stroke={expense}
						fill="url(#fnExpenseGrad)"
						strokeWidth={1.5}
						dot={false}
					/>
					{peak && (
						<ReferenceDot
							x={peak.month}
							y={peak.expense}
							r={3.5}
							fill="#fff"
							stroke={expense}
							label={tag(`${short(peak.expense)} (Peak)`, expense)}
						/>
					)}
					{now && now.income > 0 && (
						<ReferenceDot
							x={now.month}
							y={now.income}
							r={3.5}
							fill="#fff"
							stroke={income}
							label={tag(`${short(now.income)} (Now)`, income)}
						/>
					)}
				</AreaChart>
			</ResponsiveContainer>

			<div className="fn-legend is-center">
				<span>
					<i style={{ backgroundColor: expense }} />
					Expenses (Despesas)
				</span>
				<span>
					<i style={{ backgroundColor: income }} />
					Income (Receitas)
				</span>
			</div>
		</section>
	);
};

export default YearlyChart;
