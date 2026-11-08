/** biome-ignore-all lint/suspicious/noExplicitAny: recharts label props are untyped */
import type React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import { useTheme } from "../../services/theme";
import type { PieData } from "../../types/IFinance";

const RADIAN = Math.PI / 180;

const renderLabel = ({
	cx,
	cy,
	midAngle,
	innerRadius,
	outerRadius,
	percent,
}: any) => {
	if (percent < 0.04) return null;
	const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
	const x = cx + radius * Math.cos(-midAngle * RADIAN);
	const y = cy + radius * Math.sin(-midAngle * RADIAN);
	return (
		<text
			x={x}
			y={y}
			fill="white"
			textAnchor="middle"
			dominantBaseline="central"
			fontSize={10}
			fontWeight={700}
		>
			{`${(percent * 100).toFixed(0)}%`}
		</text>
	);
};

// the three big wallet classes always get the same color, the rest follow the palette
const FIXED_COLORS: Record<string, string> = {
	"Fixed Income": "#eab308",
	"Variable Assets": "#3b82f6",
	Crypto: "#ec4899",
};

const PALETTES = {
	orthodox: [
		"#eab308",
		"#3b82f6",
		"#ec4899",
		"#a855f7",
		"#f97316",
		"#22c55e",
		"#06b6d4",
		"#ef4444",
		"#84cc16",
		"#6366f1",
	],
	psychedelic: [
		"#f4c542",
		"#38bdf8",
		"#f43f5e",
		"#a855f7",
		"#f97316",
		"#34d399",
		"#e879f9",
		"#22d3ee",
		"#84cc16",
		"#818cf8",
	],
};

interface PieCardProps {
	title: string;
	caption?: string;
	data: PieData[];
}

const PieCard: React.FC<PieCardProps> = ({ title, caption, data }) => {
	const theme = useTheme();
	const palette = PALETTES[theme];
	const total = data.reduce((s, d) => s + d.value, 0);
	const colorOf = (name: string, i: number) =>
		FIXED_COLORS[name] ?? palette[i % palette.length];
	const gap = theme === "orthodox" ? "#14120f" : "#0a0814";

	return (
		<section className="iv-card iv-pie">
			<div className="iv-pie-head">
				<h3>{title}</h3>
				{caption && <span>{caption}</span>}
			</div>

			{data.length === 0 ? (
				<p className="iv-pie-empty">No data</p>
			) : (
				<>
					<ResponsiveContainer width="100%" height={270}>
						<PieChart>
							<Pie
								data={data}
								cx="50%"
								cy="50%"
								outerRadius={125}
								dataKey="value"
								stroke={data.length > 1 ? gap : "none"}
								strokeWidth={2}
								labelLine={false}
								label={renderLabel}
							>
								{data.map((entry, i) => (
									<Cell key={entry.name} fill={colorOf(entry.name, i)} />
								))}
							</Pie>
							<Tooltip
								formatter={(v) => fmtBrl(v as number)}
								contentStyle={{
									background: theme === "orthodox" ? "#1c1813" : "#130f26",
									border: `1px solid ${theme === "orthodox" ? "#3e3427" : "#2f2757"}`,
									borderRadius: 4,
									fontSize: 12,
								}}
							/>
						</PieChart>
					</ResponsiveContainer>

					<div className="iv-legend">
						{data.map((d, i) => (
							<span key={d.name}>
								<i style={{ backgroundColor: colorOf(d.name, i) }} />
								{d.name} ({total > 0 ? Math.round((d.value / total) * 100) : 0}%)
							</span>
						))}
					</div>
				</>
			)}
		</section>
	);
};

export default PieCard;
