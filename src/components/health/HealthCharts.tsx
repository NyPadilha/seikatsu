import { TrendingUp } from "lucide-react";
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
import { COPY } from "../../services/copy";
import type { BodyMetric } from "../../types/IHealth";

const CHART_HEIGHT = 272;

interface Palette {
	weight: string;
	bmi: string;
	axis: string;
	grid: string;
	font: string;
	tooltipBg: string;
	tooltipLine: string;
}

const PALETTE: Palette = {
	weight: "#f59e0b",
	bmi: "#38bdf8",
	axis: "#b2b2b2",
	grid: "rgba(178, 178, 178, 0.12)",
	font: "'Inter Variable', sans-serif",
	tooltipBg: "#1e1e1e",
	tooltipLine: "#444444",
};

interface ChartsProps {
	metrics: BodyMetric[];
}

const HealthCharts: React.FC<ChartsProps> = ({ metrics }) => {
	const copy = COPY.health;
	const p = PALETTE;

	const weightData = useMemo(
		() =>
			[...metrics].reverse().map((m) => ({
				date: formatDate(m.date),
				weight: m.weight_kg,
				bmi: m.bmi,
			})),
		[metrics],
	);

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
	);
};

export default HealthCharts;
