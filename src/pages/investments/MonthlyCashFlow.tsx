import { Plus, Settings, X } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import AddMonthModal from "../../components/investments/AddMonthModal";
import InitialModal from "../../components/investments/InitialModal";
import TrendChart from "../../components/investments/TrendChart";
import { LINE, monthOrdinal, shortMonth } from "../../components/investments/tones";
import { useTheme } from "../../hooks/useTheme";
import {
	deleteMonthlyFlow,
	getAllMonthlyFlow,
} from "../../services/db/investments";
import { fmtPct, fmtPctSigned } from "../../services/formats";
import {
	computeRows,
	fmtBrl,
	getInitial,
	type InitialValues,
} from "../../services/monthlyCashFlowHelper";
import { COPY } from "../../services/copy";
import type { MonthlyFlow } from "../../types/IFinance";

const MonthlyCashFlow: React.FC = () => {
	const copy = COPY.cashFlow;
	const theme = useTheme();
	const [flows, setFlows] = useState<MonthlyFlow[]>([]);
	const [initial, setInitialState] = useState<InitialValues>(getInitial());
	const [showAdd, setShowAdd] = useState(false);
	const [showInitial, setShowInitial] = useState(false);
	const [loaded, setLoaded] = useState(false);

	const fetchAll = async () => {
		const data = await getAllMonthlyFlow();
		setFlows(data);
		setLoaded(true);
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

	const ink = LINE[theme];
	const first = rows[0] ? shortMonth(rows[0].flow.date) : "";
	const last = rows.length ? shortMonth(rows[rows.length - 1].flow.date) : "";

	return (
		<main id="monthly-cashflow-v2">
			{showAdd && <AddMonthModal onSave={fetchAll} onClose={() => setShowAdd(false)} />}
			{showInitial && <InitialModal onSave={refreshInitial} onClose={() => setShowInitial(false)} />}

			<div className="iv-bar cf-head">
				{rows.length > 0 && (
					<span className="iv-sum">
						{copy.period} <strong>{first} – {last}</strong>
					</span>
				)}
				<button type="button" className="iv-btn" onClick={() => setShowInitial(true)}>
					<Settings size={14} /> Initial values
				</button>
				<button type="button" className="iv-btn is-primary" onClick={() => setShowAdd(true)}>
					<Plus size={14} /> Add month
				</button>
			</div>

			{!loaded ? (
				<div className="iv-empty">Reading the months…</div>
			) : rows.length === 0 ? (
				<div className="iv-empty">No months yet. Set the initial values first, then add months.</div>
			) : (
				<>
					{/* ── the portfolio against what was put in, and the benchmarks ── */}
					<TrendChart
						className="cf-chart"
						title="The portfolio, month by month"
						labels={rows.map((r) => shortMonth(r.flow.date))}
						at={rows.map((r) => monthOrdinal(r.flow.date))}
						series={[
							{
								key: "wallet",
								name: "Portfolio",
								values: rows.map((r) => r.flow.investments_cents),
								tone: ink.gold,
								strong: true,
							},
							{
								key: "acc",
								name: "Contributed",
								values: rows.map((r) => r.accumulated_injection),
								tone: ink.plain,
							},
							{ key: "liquid", name: "Liquid wallet", values: rows.map((r) => r.liquid_wallet), tone: ink.in },
							{ key: "cdi", name: "CDI w/ inj.", values: rows.map((r) => r.cdi_w_injection), tone: ink.blue, dashed: true },
							{ key: "ibov", name: "IBOV w/ inj.", values: rows.map((r) => r.ibov_w_injection), tone: ink.warm, dashed: true },
							{ key: "ifix", name: "IFIX w/ inj.", values: rows.map((r) => r.ifix_w_injection), tone: ink.purple, dashed: true },
						]}
						band={{ over: "wallet", under: "acc" }}
					/>

					{/* ── the ledger: what came in, what it became, what it is measured against ── */}
					<section className="iv-panel cf-ledger">
						<table className="iv-table cf-table">
							<thead>
								<tr className="cf-groups">
									<th />
									<th colSpan={3}>Flow</th>
									<th colSpan={6}>Portfolio</th>
									<th colSpan={6}>Benchmarks</th>
									<th />
								</tr>
								<tr>
									<th>Month</th>
									<th className="num">Received</th>
									<th className="num">Invested</th>
									<th className="num">% Invested</th>
									<th className="num cf-open">Portfolio</th>
									<th className="num">Contributed</th>
									<th className="num">Value gen.</th>
									<th className="num">Return</th>
									<th className="num">Real return</th>
									<th className="num">Liquid wallet</th>
									<th className="num cf-open">IBOV</th>
									<th className="num">IFIX</th>
									<th className="num">IPCA</th>
									<th className="num">IBOV w/ inj.</th>
									<th className="num">IFIX w/ inj.</th>
									<th className="num">CDI w/ inj.</th>
									<th className="iv-tools" />
								</tr>
							</thead>
							<tbody>
								{rows.map((r) => (
									<tr key={r.flow.date}>
										<td className="iv-label">{shortMonth(r.flow.date)}</td>
										<td className="num">{fmtBrl(r.flow.received_cents)}</td>
										<td className="num">{fmtBrl(r.flow.invested_cents)}</td>
										<td className="num is-quiet">{fmtPct(r.invested_pct)}</td>
										<td className="num cf-open is-strong">{fmtBrl(r.flow.investments_cents)}</td>
										<td className="num">{fmtBrl(r.accumulated_injection)}</td>
										<td className={`num ${r.value_generation >= 0 ? "is-positive" : "is-negative"}`}>
											{fmtBrl(r.value_generation)}
										</td>
										<td className={`num ${r.profitability >= 0 ? "is-positive" : "is-negative"}`}>
											{fmtPctSigned(r.profitability)}
										</td>
										<td className={`num ${r.real_profit >= 0 ? "is-positive" : "is-negative"}`}>
											{fmtPctSigned(r.real_profit)}
										</td>
										<td className="num is-strong">{fmtBrl(r.liquid_wallet)}</td>
										<td className="num cf-open is-quiet">
											{r.flow.ibov.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
										</td>
										<td className="num is-quiet">
											{r.flow.ifix.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
										</td>
										<td className="num is-quiet">{fmtPct(r.flow.ipca)}</td>
										<td className="num">{fmtBrl(r.ibov_w_injection)}</td>
										<td className="num">{fmtBrl(r.ifix_w_injection)}</td>
										<td className="num">{fmtBrl(r.cdi_w_injection)}</td>
										<td className="iv-tools">
											<button
												type="button"
												onClick={() => handleDelete(r.flow.date)}
												aria-label={`Delete ${shortMonth(r.flow.date)}`}
											>
												<X size={14} />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</section>
				</>
			)}
		</main>
	);
};

export default MonthlyCashFlow;
