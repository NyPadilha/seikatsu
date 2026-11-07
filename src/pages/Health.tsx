import { Plus, X } from "lucide-react";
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
import BioAgeModal from "../components/health/BioAgeModal";
import MetricsModal from "../components/health/MetricsModal";
import {
	deleteBioAgeLog,
	deleteBodyMetric,
	getAllBioAgeLogs,
	getAllBodyMetrics,
} from "../services/db/health";
import { bmiCategory, fmt, formatDate } from "../services/healthHelper";
import type { BioAgeLog, BodyMetric } from "../types/IHealth";

// ─── Reference Table ──────────────────────────────────────────────────────────

const REFERENCE_ROWS = [
	{
		age: "Teen",
		wh: "0.40–0.50",
		sit: "48.26–50.80",
		react: "100–180",
		push: "35–40",
	},
	{
		age: "20s",
		wh: "0.50–0.51",
		sit: "43.18–45.72",
		react: "180–200",
		push: "30–35",
	},
	{
		age: "30s",
		wh: "0.51–0.52",
		sit: "38.10–40.64",
		react: "200–220",
		push: "25–30",
	},
	{
		age: "40s",
		wh: "0.52–0.53",
		sit: "33.02–35.56",
		react: "220–260",
		push: "20–25",
	},
	{
		age: "50s",
		wh: "0.53–0.54",
		sit: "27.94–30.48",
		react: "260–320",
		push: "15–20",
	},
	{
		age: "60s",
		wh: "0.54–0.55",
		sit: "22.86–25.40",
		react: "320–400",
		push: "10–15",
	},
	{ age: "70s", wh: "—", sit: "—", react: "400+", push: "—" },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

const Health: React.FC = () => {
	const [metrics, setMetrics] = useState<BodyMetric[]>([]);
	const [bioLogs, setBioLogs] = useState<BioAgeLog[]>([]);
	const [showMetrics, setShowMetrics] = useState(false);
	const [showBioAge, setShowBioAge] = useState(false);

	const load = async () => {
		const [m, b] = await Promise.all([getAllBodyMetrics(), getAllBioAgeLogs()]);
		setMetrics(m);
		setBioLogs(b);
	};

	useEffect(() => {
		load();
	}, []);

	const latest = metrics[0] ?? null;
	const latestBio = bioLogs[0] ?? null;

	const chartData = useMemo(
		() =>
			[...metrics].reverse().map((m) => ({
				date: formatDate(m.date),
				weight: m.weight_kg,
				bmi: m.bmi,
				waist: m.waist_cm,
			})),
		[metrics],
	);

	const bioChartData = useMemo(
		() =>
			[...bioLogs].reverse().map((b) => ({
				date: formatDate(b.date),
				bioAge: b.estimated_age,
			})),
		[bioLogs],
	);

	return (
		<main id="health">
			{showMetrics && (
				<MetricsModal
					latest={latest}
					onSave={load}
					onClose={() => setShowMetrics(false)}
				/>
			)}
			{showBioAge && (
				<BioAgeModal onSave={load} onClose={() => setShowBioAge(false)} />
			)}

			{/* ── header ── */}
			<div className="health-header">
				<h1>Health</h1>
				<div className="health-header-actions">
					<button
						type="button"
						className="health-add-btn secondary"
						onClick={() => setShowBioAge(true)}
					>
						<Plus size={13} /> BioAge Test
					</button>
					<button
						type="button"
						className="health-add-btn"
						onClick={() => setShowMetrics(true)}
					>
						<Plus size={13} /> Log Metrics
					</button>
				</div>
			</div>

			<div className="health-content">
				{/* ── current metrics ── */}
				<div className="health-cards-row">
					<div className="health-stat-card">
						<span>Weight</span>
						<strong>{fmt(latest?.weight_kg ?? null, " kg")}</strong>
						{latest?.date && <sub>{formatDate(latest.date)}</sub>}
					</div>
					<div className="health-stat-card">
						<span>Height</span>
						<strong>{fmt(latest?.height_cm ?? null, " cm")}</strong>
					</div>
					<div className="health-stat-card">
						<span>Waist</span>
						<strong>{fmt(latest?.waist_cm ?? null, " cm")}</strong>
					</div>
					<div className="health-stat-card bmi-card">
						<span>BMI</span>
						<strong
							style={{
								color: latest?.bmi ? bmiCategory(latest.bmi).color : undefined,
							}}
						>
							{latest?.bmi ?? "—"}
						</strong>
						{latest?.bmi && (
							<sub style={{ color: bmiCategory(latest.bmi).color }}>
								{bmiCategory(latest.bmi).label}
							</sub>
						)}
					</div>
					<div className="health-stat-card bioage-card">
						<span>BioAge</span>
						<strong>
							{latestBio?.estimated_age ? `${latestBio.estimated_age}y` : "—"}
						</strong>
						{latestBio?.date && <sub>{formatDate(latestBio.date)}</sub>}
					</div>
				</div>

				<div className="health-grid">
					{/* ── metrics chart ── */}
					{chartData.length > 1 && (
						<div className="health-chart-card">
							<h3>Weight & BMI over time</h3>
							<ResponsiveContainer width="100%" height={340}>
								<AreaChart
									data={chartData}
									margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
								>
									<defs>
										<linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
											<stop offset="5%" stopColor="#E8B931" stopOpacity={0.3} />
											<stop offset="95%" stopColor="#E8B931" stopOpacity={0} />
										</linearGradient>
									</defs>
									<CartesianGrid strokeDasharray="3 3" stroke="#333" />
									<XAxis
										dataKey="date"
										tick={{ fill: "#B2B2B2", fontSize: 10 }}
										axisLine={false}
										tickLine={false}
									/>
									<YAxis
										yAxisId="w"
										tick={{ fill: "#B2B2B2", fontSize: 10 }}
										axisLine={false}
										tickLine={false}
										width={40}
										domain={["dataMin - 1", "dataMax + 1"]}
										tickFormatter={(v: number) => String(Math.round(v * 10) / 10)}
									/>
									<YAxis
										yAxisId="b"
										orientation="right"
										tick={{ fill: "#B2B2B2", fontSize: 10 }}
										axisLine={false}
										tickLine={false}
										width={40}
										domain={["dataMin - 0.5", "dataMax + 0.5"]}
										tickFormatter={(v: number) => String(Math.round(v * 10) / 10)}
									/>
									<Tooltip
										contentStyle={{
											background: "#1E1E1E",
											border: "1px solid #444",
											borderRadius: 6,
											fontSize: 12,
										}}
									/>
									<Legend
										iconType="circle"
										iconSize={8}
										formatter={(v) => (
											<span style={{ fontSize: 10, color: "#B2B2B2" }}>
												{v}
											</span>
										)}
									/>
									<Area
										type="monotone"
										yAxisId="w"
										dataKey="weight"
										name="Weight (kg)"
										stroke="#E8B931"
										fill="url(#weightGrad)"
										strokeWidth={2}
										dot={{ r: 3, fill: "#E8B931" }}
									/>
									<Area
										type="monotone"
										yAxisId="b"
										dataKey="bmi"
										name="BMI"
										stroke="#3b82f6"
										fill="none"
										strokeWidth={1.5}
										dot={false}
									/>
								</AreaChart>
							</ResponsiveContainer>
						</div>
					)}

					{/* ── bioage chart ── */}
					{bioChartData.length > 1 && (
						<div className="health-chart-card">
							<h3>BioAge over time</h3>
							<ResponsiveContainer width="100%" height={340}>
								<AreaChart
									data={bioChartData}
									margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
								>
									<defs>
										<linearGradient id="bioGrad" x1="0" y1="0" x2="0" y2="1">
											<stop offset="5%" stopColor="#008043" stopOpacity={0.3} />
											<stop offset="95%" stopColor="#008043" stopOpacity={0} />
										</linearGradient>
									</defs>
									<CartesianGrid strokeDasharray="3 3" stroke="#333" />
									<XAxis
										dataKey="date"
										tick={{ fill: "#B2B2B2", fontSize: 10 }}
										axisLine={false}
										tickLine={false}
									/>
									<YAxis
										tick={{ fill: "#B2B2B2", fontSize: 10 }}
										axisLine={false}
										tickLine={false}
										width={35}
										domain={["dataMin - 3", "dataMax + 3"]}
											allowDecimals={false}
									/>
									<Tooltip
										contentStyle={{
											background: "#1E1E1E",
											border: "1px solid #444",
											borderRadius: 6,
											fontSize: 12,
										}}
									/>
									<Area
										type="monotone"
										dataKey="bioAge"
										name="BioAge (years)"
										stroke="#008043"
										fill="url(#bioGrad)"
										strokeWidth={2}
										dot={{ r: 3, fill: "#008043" }}
									/>
								</AreaChart>
							</ResponsiveContainer>
						</div>
					)}

					{/* ── metrics history ── */}
					<div className="health-table-card">
						<h3>Body Metrics History</h3>
						{metrics.length === 0 ? (
							<p className="health-empty">No metrics logged yet.</p>
						) : (
							<table className="health-table">
								<thead>
									<tr>
										<th>Date</th>
										<th>Weight</th>
										<th>Height</th>
										<th>Waist</th>
										<th>BMI</th>
										<th />
									</tr>
								</thead>
								<tbody>
									{metrics.map((m) => (
										<tr key={m.id}>
											<td>{formatDate(m.date)}</td>
											<td>{fmt(m.weight_kg, " kg")}</td>
											<td>{fmt(m.height_cm, " cm")}</td>
											<td>{fmt(m.waist_cm, " cm")}</td>
											<td>
												<span
													style={{
														color: m.bmi ? bmiCategory(m.bmi).color : undefined,
														fontWeight: 700,
													}}
												>
													{m.bmi ?? "—"}
												</span>
											</td>
											<td>
												<button
													type="button"
													className="health-delete"
													onClick={() => {
														deleteBodyMetric(m.id);
														load();
													}}
												>
													<X size={11} />
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>

					{/* ── bioage history ── */}
					<div className="health-table-card">
						<h3>BioAge History</h3>
						{bioLogs.length === 0 ? (
							<p className="health-empty">No BioAge tests yet.</p>
						) : (
							<table className="health-table">
								<thead>
									<tr>
										<th>Date</th>
										<th>W/H</th>
										<th>Sit&Reach</th>
										<th>Reaction</th>
										<th>Push Ups</th>
										<th>BioAge</th>
										<th />
									</tr>
								</thead>
								<tbody>
									{bioLogs.map((b) => (
										<tr key={b.id}>
											<td>{formatDate(b.date)}</td>
											<td>{fmt(b.wh_ratio)}</td>
											<td>{fmt(b.sit_reach_cm, " cm")}</td>
											<td>{fmt(b.reaction_ms, " ms")}</td>
											<td>{fmt(b.push_ups)}</td>
											<td className="bioage-val">
												{b.estimated_age ? `${b.estimated_age}y` : "—"}
											</td>
											<td>
												<button
													type="button"
													className="health-delete"
													onClick={() => {
														deleteBioAgeLog(b.id);
														load();
													}}
												>
													<X size={11} />
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>

					{/* ── reference table ── */}
					<div className="health-table-card reference-card">
						<h3>BioAge Reference</h3>
						<table className="health-table reference-table">
							<thead>
								<tr>
									<th>Age</th>
									<th>W/H Ratio</th>
									<th>Sit & Reach</th>
									<th>Reaction (ms)</th>
									<th>Push Ups</th>
								</tr>
							</thead>
							<tbody>
								{REFERENCE_ROWS.map((row) => (
									<tr key={row.age}>
										<td className="ref-age">{row.age}</td>
										<td>{row.wh}</td>
										<td>{row.sit}</td>
										<td>{row.react}</td>
										<td>{row.push}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</main>
	);
};

export default Health;
