import { Activity, TrendingUp } from "lucide-react";
import type React from "react";
import { useMemo } from "react";
import {
	Area,
	AreaChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { formatDate } from "../../services/healthHelper";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { BioAgeLog, BodyMetric } from "../../types/IHealth";

const CHART_HEIGHT = 272;

interface Palette {
	weight: string;
	bmi: string;
	bio: string;
	axis: string;
	grid: string;
	font: string;
	tooltipBg: string;
	tooltipLine: string;
}

const palette = (theme: "orthodox" | "psychedelic"): Palette =>
	theme === "orthodox"
		? {
				weight: "#f59e0b",
				bmi: "#38bdf8",
				bio: "#22c55e",
				axis: "#7d7160",
				grid: "rgba(154, 141, 121, 0.12)",
				font: "'JetBrains Mono Variable', monospace",
				tooltipBg: "#1c1813",
				tooltipLine: "#3e3427",
			}
		: {
				weight: "#f4c542",
				bmi: "#38bdf8",
				bio: "#22c55e",
				axis: "#8279b0",
				grid: "rgba(158, 149, 190, 0.1)",
				font: "'Space Mono', monospace",
				tooltipBg: "#130f26",
				tooltipLine: "#2f2757",
			};

interface ChartsProps {
	metrics: BodyMetric[];
	bioLogs: BioAgeLog[];
}

const HealthCharts: React.FC<ChartsProps> = ({ metrics, bioLogs }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).health;
	const p = palette(theme);

	const weightData = useMemo(
		() =>
			[...metrics].reverse().map((m) => ({
				date: formatDate(m.date),
				weight: m.weight_kg,
				bmi: m.bmi,
			})),
		[metrics],
	);

	// first and last ticks also carry the age, e.g. "03/05/2026 (45y)"
	const bioData = useMemo(() => {
		const rows = [...bioLogs].reverse();
		return rows.map((b, i) => ({
			date:
				i === 0 || i === rows.length - 1
					? `${formatDate(b.date)} (${b.estimated_age ?? "—"}y)`
					: formatDate(b.date),
			bioAge: b.estimated_age,
		}));
	}, [bioLogs]);

	const tick = { fill: p.axis, fontSize: 9, fontFamily: p.font };
	const tooltip = {
		contentStyle: {
			background: p.tooltipBg,
			border: `1px solid ${p.tooltipLine}`,
			borderRadius: 4,
			fontSize: 11,
			fontFamily: p.font,
		},
	};

	return (
		<div className="hl-charts">
			<section className="hl-card hl-chart">
				<div className="hl-chart-head">
					<div className="hl-card-title">
						<TrendingUp size={12} />
						<h2>{copy.weightTitle}</h2>
					</div>
					<div className="hl-legend">
						<span className="is-bmi">BMI</span>
						<span className="is-weight">Weight (kg)</span>
					</div>
				</div>
				{weightData.length > 1 ? (
					<ResponsiveContainer width="100%" height={CHART_HEIGHT}>
						<AreaChart
							data={weightData}
							margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
						>
							<defs>
								<linearGradient id="hlWeightGrad" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor={p.weight} stopOpacity={0.22} />
									<stop offset="95%" stopColor={p.weight} stopOpacity={0} />
								</linearGradient>
							</defs>
							<CartesianGrid stroke={p.grid} vertical={false} />
							<XAxis
								dataKey="date"
								tick={tick}
								axisLine={false}
								tickLine={false}
							/>
							<YAxis
								yAxisId="w"
								tick={tick}
								axisLine={false}
								tickLine={false}
								width={38}
								domain={["dataMin - 1", "dataMax + 1"]}
								tickFormatter={(v: number) => String(Math.round(v * 10) / 10)}
							/>
							<YAxis
								yAxisId="b"
								orientation="right"
								tick={tick}
								axisLine={false}
								tickLine={false}
								width={38}
								domain={["dataMin - 0.5", "dataMax + 0.5"]}
								tickFormatter={(v: number) => String(Math.round(v * 10) / 10)}
							/>
							<Tooltip {...tooltip} />
							<Area
								type="monotone"
								yAxisId="w"
								dataKey="weight"
								name="Weight (kg)"
								stroke={p.weight}
								fill="url(#hlWeightGrad)"
								strokeWidth={1.5}
								dot={{ r: 2.5, fill: p.weight, strokeWidth: 0 }}
							/>
							<Area
								type="monotone"
								yAxisId="b"
								dataKey="bmi"
								name="BMI"
								stroke={p.bmi}
								fill="none"
								strokeWidth={1.5}
								dot={{ r: 2.5, fill: p.bmi, strokeWidth: 0 }}
							/>
						</AreaChart>
					</ResponsiveContainer>
				) : (
					<p className="hl-empty">Log at least two measurements to see the curve.</p>
				)}
			</section>

			<section className="hl-card hl-chart">
				<div className="hl-chart-head">
					<div className="hl-card-title">
						<Activity size={12} />
						<h2>{copy.bioTitle}</h2>
					</div>
					<div className="hl-legend">
						<span className="is-bio">{copy.bioLegend}</span>
					</div>
				</div>
				{bioData.length > 1 ? (
					<ResponsiveContainer width="100%" height={CHART_HEIGHT}>
						<AreaChart
							data={bioData}
							margin={{ top: 8, right: 36, left: 0, bottom: 0 }}
						>
							<CartesianGrid stroke={p.grid} vertical={false} />
							<XAxis
								dataKey="date"
								tick={tick}
								axisLine={false}
								tickLine={false}
							/>
							<YAxis
								tick={tick}
								axisLine={false}
								tickLine={false}
								width={38}
								domain={["dataMin - 3", "dataMax + 3"]}
								allowDecimals={false}
								tickFormatter={(v: number) => `${Math.round(v)}y`}
							/>
							<Tooltip {...tooltip} />
							<Area
								type="monotone"
								dataKey="bioAge"
								name="Biological Age (years)"
								stroke={p.bio}
								fill="none"
								strokeWidth={1.5}
								dot={{ r: 2.5, fill: p.bio, strokeWidth: 0 }}
							/>
						</AreaChart>
					</ResponsiveContainer>
				) : (
					<p className="hl-empty">Log at least two BioAge tests to see the curve.</p>
				)}
			</section>
		</div>
	);
};

export default HealthCharts;
