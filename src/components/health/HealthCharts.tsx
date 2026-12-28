import type React from "react";
import { useMemo } from "react";
import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { useTheme } from "../../hooks/useTheme";
import { COPY } from "../../services/copy";
import { formatDate } from "../../services/healthHelper";
import type { Theme } from "../../services/theme";
import type { BodyMetric } from "../../types/IHealth";

const CHART_HEIGHT = 290;

interface Palette {
	weight: string;
	bmi: string;
	axis: string;
	grid: string;
	text: string;
	tooltipBg: string;
	tooltipLine: string;
}

// weight in gold or ink, BMI in the page's own glass or pigment
const PALETTE: Record<Theme, Palette> = {
	cathedral: {
		weight: "#c9a34a",
		bmi: "#d672a6",
		axis: "#8f8b82",
		grid: "rgba(143, 139, 130, 0.14)",
		text: "#e4dfd3",
		tooltipBg: "#1c1d21",
		tooltipLine: "#4a4b52",
	},
	scriptorium: {
		weight: "#2a1f16",
		bmi: "#a33a55",
		axis: "#a08c6c",
		grid: "rgba(160, 140, 108, 0.3)",
		text: "#2a1f16",
		tooltipBg: "#f1e6cb",
		tooltipLine: "#bca57c",
	},
};

const FONT = "'EB Garamond', Georgia, serif";
const oneDecimal = (v: number) => String(Math.round(v * 10) / 10);
const dayOf = (iso: string) => new Date(`${iso}T00:00:00`).getTime();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** the first of each month across the range, thinned so at most about eight show */
const monthTicks = (from: number, to: number): number[] => {
	const start = new Date(from);
	const months: number[] = [];
	for (let d = new Date(start.getFullYear(), start.getMonth() + 1, 1); d.getTime() <= to; d.setMonth(d.getMonth() + 1))
		months.push(d.getTime());
	const step = Math.ceil(months.length / 8) || 1;
	return months.filter((_, i) => i % step === 0);
};

const monthLabel = (t: number) => {
	const d = new Date(t);
	return d.getMonth() === 0 ? `Jan ${d.getFullYear()}` : MONTHS[d.getMonth()];
};

interface ChartsProps {
	metrics: BodyMetric[];
}

/**
 * Weight and BMI across the measurements. Straight lines between the points
 * actually logged, nothing smoothed in between, and the days laid out as they
 * fell: a gap of months looks like months. The chart claims no more than the
 * record holds.
 */
const HealthCharts: React.FC<ChartsProps> = ({ metrics }) => {
	const p = PALETTE[useTheme()];

	const data = useMemo(
		() =>
			[...metrics].reverse().map((m) => ({
				day: dayOf(m.date),
				date: formatDate(m.date),
				weight: m.weight_kg,
				bmi: m.bmi,
			})),
		[metrics],
	);

	const tick = { fill: p.axis, fontSize: 14, fontFamily: FONT };
	const ticks = data.length > 1 ? monthTicks(data[0].day, data[data.length - 1].day) : [];

	return (
		<section className="hl-card hl-chart">
			<div className="hl-chart-head">
				<div className="hl-card-title">
					<h2>{COPY.health.weightTitle}</h2>
				</div>
				<div className="hl-legend">
					<span className="is-weight">Weight (kg)</span>
					<span className="is-bmi">BMI</span>
				</div>
			</div>
			{data.length > 1 ? (
				<ResponsiveContainer width="100%" height={CHART_HEIGHT}>
					<LineChart data={data} margin={{ top: 10, right: 4, left: 0, bottom: 0 }}>
						<CartesianGrid stroke={p.grid} vertical={false} />
						<XAxis
							dataKey="day"
							type="number"
							scale="time"
							domain={["dataMin", "dataMax"]}
							ticks={ticks}
							tickFormatter={monthLabel}
							tick={tick}
							axisLine={false}
							tickLine={false}
							padding={{ left: 12, right: 12 }}
						/>
						<YAxis
							yAxisId="w"
							tick={tick}
							axisLine={false}
							tickLine={false}
							width={44}
							domain={[(lo: number) => Math.floor(lo - 0.5), (hi: number) => Math.ceil(hi + 0.5)]}
							allowDecimals={false}
							tickFormatter={oneDecimal}
						/>
						<YAxis
							yAxisId="b"
							orientation="right"
							tick={tick}
							axisLine={false}
							tickLine={false}
							width={40}
							domain={[(lo: number) => Math.floor(lo * 2 - 1) / 2, (hi: number) => Math.ceil(hi * 2 + 1) / 2]}
							tickFormatter={oneDecimal}
						/>
						<Tooltip
							cursor={{ stroke: p.axis, strokeDasharray: "2 4" }}
							contentStyle={{
								background: p.tooltipBg,
								border: `1px solid ${p.tooltipLine}`,
								borderRadius: 0,
								fontFamily: FONT,
								fontSize: 15,
								color: p.text,
							}}
							labelStyle={{ color: p.axis }}
							labelFormatter={(_, items) => items?.[0]?.payload?.date ?? ""}
						/>
						<Line
							type="linear"
							yAxisId="w"
							dataKey="weight"
							name="Weight (kg)"
							stroke={p.weight}
							strokeWidth={1.75}
							dot={{ r: 3.5, fill: p.weight, strokeWidth: 0 }}
							activeDot={{ r: 5, fill: p.weight, strokeWidth: 0 }}
							isAnimationActive={false}
						/>
						<Line
							type="linear"
							yAxisId="b"
							dataKey="bmi"
							name="BMI"
							stroke={p.bmi}
							strokeWidth={1.5}
							strokeDasharray="5 4"
							dot={{ r: 3, fill: p.bmi, strokeWidth: 0 }}
							activeDot={{ r: 4.5, fill: p.bmi, strokeWidth: 0 }}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			) : (
				<p className="hl-empty">Log at least two measurements to see the course.</p>
			)}
		</section>
	);
};

export default HealthCharts;
