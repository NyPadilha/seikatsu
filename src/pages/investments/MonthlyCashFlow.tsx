/** biome-ignore-all lint/suspicious/noExplicitAny: <explanation> */
import { Plus, Settings, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
	Area,
	AreaChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import AddMonthModal from "../../components/investments/AddMonthModal";
import InitialModal from "../../components/investments/InitialModal";
import {
	deleteMonthlyFlow,
	getAllMonthlyFlow,
} from "../../services/db/investments";
import { fmtPct, fmtPctSigned } from "../../services/formats";
import {
	computeRows,
	fmtBrl,
	fmtBrlShort,
	getInitial,
	type InitialValues,
	monthLabel,
} from "../../services/monthlyCashFlowHelper";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { MonthlyFlow } from "../../types/IFinance";

const CHART_COLORS = {
	orthodox: {
		acc: "#8b92a8",
		cdi: "#a855f7",
		ibov: "#38bdf8",
		ifix: "#ec4899",
		liquid: "#10b981",
		wallet: "#e0b83c",
		axis: "#7d7160",
		grid: "rgba(154, 141, 121, 0.12)",
		tooltip: "#1c1813",
		tooltipLine: "#3e3427",
	},
	psychedelic: {
		acc: "#8b92a8",
		cdi: "#c084fc",
		ibov: "#38bdf8",
		ifix: "#f43f5e",
		liquid: "#10b981",
		wallet: "#f4c542",
		axis: "#8279b0",
		grid: "rgba(158, 149, 190, 0.1)",
		tooltip: "#130f26",
		tooltipLine: "#2f2757",
	},
} as const;

const MonthlyCashFlow: React.FC = () => {
	const theme = useTheme();
	const copy = themeCopy(theme).cashFlow;
	const [flows, setFlows] = useState<MonthlyFlow[]>([]);
	const [initial, setInitialState] = useState<InitialValues>(getInitial());
	const [showAdd, setShowAdd] = useState(false);
	const [showInitial, setShowInitial] = useState(false);

	const fetchAll = async () => {
		const data = await getAllMonthlyFlow();
		setFlows(data);
	};

	useEffect(() => {
		fetchAll();
	}, []);

	const rows = useMemo(() => computeRows(flows, initial), [flows, initial]);

	const handleDelete = async (date: string) => {
		await deleteMonthlyFlow(date);
		fetchAll();
	};

	const refreshInitial = () => {
		setInitialState(getInitial());
	};

	// Chart data
	const chartData = rows.map((r) => ({
		month: monthLabel(r.flow.date),
		accumulated: Math.round(r.accumulated_injection / 100),
		ibov_inj: Math.round(r.ibov_w_injection / 100),
		ifix_inj: Math.round(r.ifix_w_injection / 100),
		cdi_inj: Math.round(r.cdi_w_injection / 100),
		wallet: Math.round(r.flow.investments_cents / 100),
		liquid: Math.round(r.liquid_wallet / 100),
	}));

	const palette = CHART_COLORS[theme];
	const axis = {
		fill: palette.axis,
		fontSize: 10,
		fontFamily: "var(--f-mono)",
	};
	const first = rows[0] ? monthLabel(rows[0].flow.date) : "";
	const last = rows.length ? monthLabel(rows[rows.length - 1].flow.date) : "";

	return (
		<main id="monthly-cashflow-v2">
			{showAdd && (
				<AddMonthModal onSave={fetchAll} onClose={() => setShowAdd(false)} />
			)}
			{showInitial && (
				<InitialModal
					onSave={refreshInitial}
					onClose={() => setShowInitial(false)}
				/>
			)}

			{/* ── header ── */}
			<div className="cf-head">
				<div className="cf-title">
					<h1>Monthly Cash Flow</h1>
					<span>{copy.tag}</span>
				</div>
				<div className="cf-actions">
					<button type="button" onClick={() => setShowInitial(true)}>
						<Settings size={13} /> Initial Values
					</button>
					<button
						type="button"
						className="is-primary"
						onClick={() => setShowAdd(true)}
					>
						<Plus size={13} /> Add Month
					</button>
				</div>
			</div>

			{/* ── table ── */}
			<section className="cf-card cf-table-card">
				{rows.length === 0 ? (
					<div className="cf-empty">
						No data yet. Set initial values first, then add months.
					</div>
				) : (
					<table className="cf-table">
						<thead>
							<tr>
								<th>Month</th>
								<th>Received</th>
								<th>Invested</th>
								<th className="is-hot">Portfolio</th>
								<th>IBOV</th>
								<th>IFIX</th>
								<th>% Invested</th>
								<th>Profitability</th>
								<th>Acc. Injection</th>
								<th>Value Gen.</th>
								<th>IBOV w/ Inj.</th>
								<th>IFIX w/ Inj.</th>
								<th>CDI w/ Inj.</th>
								<th>IPCA</th>
								<th className="is-real">Real Profit</th>
								<th className="is-hot">Liquid Wallet</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{rows.map((r: any) => (
								<tr key={r.flow.date}>
									<td className="cf-date">{monthLabel(r.flow.date)}</td>
									<td>{fmtBrl(r.flow.received_cents)}</td>
									<td>{fmtBrl(r.flow.invested_cents)}</td>
									<td className="is-hot">{fmtBrl(r.flow.investments_cents)}</td>
									<td>
										{r.flow.ibov.toLocaleString("pt-BR", {
											maximumFractionDigits: 0,
										})}
									</td>
									<td>
										{r.flow.ifix.toLocaleString("pt-BR", {
											maximumFractionDigits: 0,
										})}
									</td>
									<td>{fmtPct(r.invested_pct)}</td>
									<td className={r.profitability >= 0 ? "is-up" : "is-down"}>
										{fmtPctSigned(r.profitability)}
									</td>
									<td>{fmtBrl(r.accumulated_injection)}</td>
									<td className={r.value_generation >= 0 ? "is-up" : "is-down"}>
										{fmtBrl(r.value_generation)}
									</td>
									<td>{fmtBrl(r.ibov_w_injection)}</td>
									<td>{fmtBrl(r.ifix_w_injection)}</td>
									<td>{fmtBrl(r.cdi_w_injection)}</td>
									<td>{fmtPct(r.flow.ipca)}</td>
									<td className={r.real_profit >= 0 ? "is-up" : "is-down"}>
										{fmtPctSigned(r.real_profit)}
									</td>
									<td className="is-hot">{fmtBrl(r.liquid_wallet)}</td>
									<td className="cf-del">
										<button
											type="button"
											onClick={() => handleDelete(r.flow.date)}
											aria-label={`Delete ${monthLabel(r.flow.date)}`}
										>
											<X size={12} />
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</section>

			{/* ── chart ── */}
			{rows.length > 0 && (
				<section className="cf-card cf-chart-card">
					<div className="cf-chart-head">
						<h2>
							Year Flow <span>• {copy.chartTag}</span>
						</h2>
						<em>
							{copy.period}: {first} – {last}
						</em>
					</div>
					<ResponsiveContainer width="100%" height={300}>
						<AreaChart
							data={chartData}
							margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
						>
							<defs>
								<linearGradient id="cfWalletGrad" x1="0" y1="0" x2="0" y2="1">
									<stop
										offset="5%"
										stopColor={palette.wallet}
										stopOpacity={0.3}
									/>
									<stop
										offset="95%"
										stopColor={palette.wallet}
										stopOpacity={0}
									/>
								</linearGradient>
							</defs>
							<CartesianGrid stroke={palette.grid} vertical={false} />
							<XAxis
								dataKey="month"
								tick={axis}
								axisLine={false}
								tickLine={false}
							/>
							<YAxis
								tickFormatter={(v: number) => fmtBrlShort(v * 100)}
								tick={axis}
								axisLine={false}
								tickLine={false}
								width={60}
							/>
							<Tooltip
								formatter={(v) => `R$ ${(v as number).toLocaleString("pt-BR")}`}
								contentStyle={{
									background: palette.tooltip,
									border: `1px solid ${palette.tooltipLine}`,
									borderRadius: 4,
									fontSize: 12,
								}}
								labelStyle={{ color: palette.axis }}
							/>
							<Area
								type="monotone"
								dataKey="accumulated"
								name="Acc. Injection"
								stroke={palette.acc}
								fill="none"
								strokeWidth={1}
								strokeDasharray="4 2"
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="wallet"
								name="Wallet (Portfolio)"
								stroke={palette.wallet}
								fill="url(#cfWalletGrad)"
								strokeWidth={2.5}
								dot={{ r: 3, fill: palette.wallet, strokeWidth: 0 }}
							/>
							<Area
								type="monotone"
								dataKey="ibov_inj"
								name="IBOV w/ Inj."
								stroke={palette.ibov}
								fill="none"
								strokeWidth={1.5}
								strokeDasharray="1 3"
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="ifix_inj"
								name="IFIX w/ Inj."
								stroke={palette.ifix}
								fill="none"
								strokeWidth={1.5}
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="cdi_inj"
								name="CDI w/ Inj."
								stroke={palette.cdi}
								fill="none"
								strokeWidth={1.5}
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="liquid"
								name="Liquid Wallet"
								stroke={palette.liquid}
								fill="none"
								strokeWidth={1.5}
								dot={false}
							/>
						</AreaChart>
					</ResponsiveContainer>

					<div className="cf-legend">
						{[
							["Acc. Injection", palette.acc],
							["CDI w/ Inj.", palette.cdi],
							["IBOV w/ Inj.", palette.ibov],
							["IFIX w/ Inj.", palette.ifix],
							["Liquid Wallet", palette.liquid],
							["Wallet (Portfolio)", palette.wallet],
						].map(([label, color]) => (
							<span key={label}>
								<i style={{ backgroundColor: color }} />
								{label}
							</span>
						))}
					</div>
				</section>
			)}
		</main>
	);
};

export default MonthlyCashFlow;
