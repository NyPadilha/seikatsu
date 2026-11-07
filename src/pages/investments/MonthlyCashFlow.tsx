/** biome-ignore-all lint/suspicious/noExplicitAny: <explanation> */
import { Plus, Settings, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
	Area,
	AreaChart,
	CartesianGrid,
	Legend,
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
import type { MonthlyFlow } from "../../types/IFinance";

const MonthlyCashFlow: React.FC = () => {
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

	return (
		<main id="monthly-cashflow">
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
			<div className="cf-header">
				<h1>Monthly Cash Flow</h1>
				<div className="cf-header-actions">
					<button
						type="button"
						className="cf-initial-btn"
						onClick={() => setShowInitial(true)}
					>
						<Settings size={13} /> Initial Values
					</button>
					<button
						type="button"
						className="cf-add-btn"
						onClick={() => setShowAdd(true)}
					>
						<Plus size={13} /> Add Month
					</button>
				</div>
			</div>

			{/* ── table ── */}
			<div className="cf-table-wrap">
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
								<th>Portfolio</th>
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
								<th>Real Profit</th>
								<th>Liquid Wallet</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{rows.map((r: any) => (
								<tr key={r.flow.date}>
									<td className="cf-date">{monthLabel(r.flow.date)}</td>
									<td>{fmtBrl(r.flow.received_cents)}</td>
									<td>{fmtBrl(r.flow.invested_cents)}</td>
									<td className="cf-highlight">
										{fmtBrl(r.flow.investments_cents)}
									</td>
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
									<td
										className={r.profitability >= 0 ? "positive" : "negative"}
									>
										{fmtPctSigned(r.profitability)}
									</td>
									<td>{fmtBrl(r.accumulated_injection)}</td>
									<td
										className={
											r.value_generation >= 0 ? "positive" : "negative"
										}
									>
										{fmtBrl(r.value_generation)}
									</td>
									<td>{fmtBrl(r.ibov_w_injection)}</td>
									<td>{fmtBrl(r.ifix_w_injection)}</td>
									<td>{fmtBrl(r.cdi_w_injection)}</td>
									<td>{fmtPct(r.flow.ipca)}</td>
									<td className={r.real_profit >= 0 ? "positive" : "negative"}>
										{fmtPctSigned(r.real_profit)}
									</td>
									<td className="cf-highlight">{fmtBrl(r.liquid_wallet)}</td>
									<td>
										<button
											type="button"
											className="cf-delete"
											onClick={() => handleDelete(r.flow.date)}
										>
											<X size={12} />
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>

			{/* ── chart ── */}
			{rows.length > 0 && (
				<div className="cf-chart-card">
					<h3>Year Flow</h3>
					<ResponsiveContainer width="100%" height={300}>
						<AreaChart
							data={chartData}
							margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
						>
							<defs>
								<linearGradient id="walletGrad" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#E8B931" stopOpacity={0.4} />
									<stop offset="95%" stopColor="#E8B931" stopOpacity={0} />
								</linearGradient>
								<linearGradient id="ibovGrad" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
									<stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
								</linearGradient>
								<linearGradient id="ifixGrad" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
									<stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
								</linearGradient>
								<linearGradient id="cdiGrad" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
									<stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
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
								tickFormatter={(v: number) => fmtBrlShort(v * 100)}
								tick={{ fill: "#B2B2B2", fontSize: 10 }}
								axisLine={false}
								tickLine={false}
								width={60}
							/>
							<Tooltip
								formatter={(v) => `R$ ${(v as number).toLocaleString("pt-BR")}`}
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
								formatter={(v) => (
									<span style={{ fontSize: 11, color: "#B2B2B2" }}>{v}</span>
								)}
							/>
							<Area
								type="monotone"
								dataKey="accumulated"
								name="Acc. Injection"
								stroke="#666"
								fill="none"
								strokeWidth={1}
								strokeDasharray="4 2"
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="wallet"
								name="Wallet"
								stroke="#E8B931"
								fill="url(#walletGrad)"
								strokeWidth={2}
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="ibov_inj"
								name="IBOV w/ Inj."
								stroke="#3b82f6"
								fill="url(#ibovGrad)"
								strokeWidth={1.5}
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="ifix_inj"
								name="IFIX w/ Inj."
								stroke="#ec4899"
								fill="url(#ifixGrad)"
								strokeWidth={1.5}
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="cdi_inj"
								name="CDI w/ Inj."
								stroke="#a855f7"
								fill="url(#cdiGrad)"
								strokeWidth={1.5}
								dot={false}
							/>
							<Area
								type="monotone"
								dataKey="liquid"
								name="Liquid Wallet"
								stroke="#008043"
								fill="none"
								strokeWidth={1.5}
								strokeDasharray="3 2"
								dot={false}
							/>
						</AreaChart>
					</ResponsiveContainer>
				</div>
			)}
		</main>
	);
};

export default MonthlyCashFlow;
