/** biome-ignore-all lint/suspicious/noExplicitAny: recharts label props are untyped */
import type { LucideIcon } from "lucide-react";
import type React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { centsToBrl } from "../../services/formats";
import { useTheme } from "../../services/theme";

export interface PieDatum {
	name: string;
	value: number;
	color: string;
}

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

interface AllocationPieProps {
	icon: LucideIcon;
	title: string;
	tag: string;
	sub: string;
	data: PieDatum[];
}

const AllocationPie: React.FC<AllocationPieProps> = ({
	icon: Icon,
	title,
	tag,
	sub,
	data,
}) => {
	const theme = useTheme();
	const total = data.reduce((s, d) => s + d.value, 0);
	const gap = theme === "orthodox" ? "#14120f" : "#0a0814";

	return (
		<section className="fn-card fn-pie">
			<div className="fn-head">
				<div className="fn-title">
					<Icon size={14} />
					<h2>{title}</h2>
				</div>
				<span className="fn-tag">{tag}</span>
			</div>
			<p className="fn-sub">{sub}</p>

			<div className="fn-pie-chart">
				<ResponsiveContainer width="100%" height={290}>
					<PieChart>
						<Pie
							data={data}
							cx="50%"
							cy="50%"
							outerRadius={130}
							dataKey="value"
							stroke={gap}
							strokeWidth={2}
							labelLine={false}
							label={renderLabel}
						>
							{data.map((entry) => (
								<Cell key={entry.name} fill={entry.color} />
							))}
						</Pie>
						<Tooltip
							formatter={(v) => centsToBrl(v as number)}
							contentStyle={{
								background: theme === "orthodox" ? "#1c1813" : "#130f26",
								border: `1px solid ${theme === "orthodox" ? "#3e3427" : "#2f2757"}`,
								borderRadius: 4,
								fontSize: 12,
							}}
						/>
					</PieChart>
				</ResponsiveContainer>
			</div>

			<div className="fn-legend">
				{data.map((d) => (
					<span key={d.name}>
						<i style={{ backgroundColor: d.color }} />
						{d.name} ({total > 0 ? Math.round((d.value / total) * 100) : 0}%)
					</span>
				))}
			</div>
		</section>
	);
};

export default AllocationPie;
