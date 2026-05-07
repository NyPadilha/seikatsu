import type React from "react";
import {
	Cell,
	Legend,
	Pie,
	PieChart,
	ResponsiveContainer,
	Tooltip,
} from "recharts";
import { COLORS } from "../../services/investmentsHelper";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";
import type { PieData } from "../../types/IFinance";

const RADIAN = Math.PI / 180;

export const renderLabel = ({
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

interface PieCardProps {
	title: string;
	data: PieData[];
	total?: number;
}

const PieCard: React.FC<PieCardProps> = ({ title, data }) => (
	<div className="inv-pie-card">
		<h3>{title}</h3>
		{data.length === 0 ? (
			<p className="inv-pie-empty">No data</p>
		) : (
			<ResponsiveContainer width="100%" height={300}>
				<PieChart>
					<Pie
						data={data}
						cx="50%"
						cy="50%"
						outerRadius={125}
						dataKey="value"
						labelLine={false}
						label={renderLabel}
					>
						{data.map((entry, i) => (
							<Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
						))}
					</Pie>
					<Tooltip formatter={(v) => fmtBrl(v as number)} />
					<Legend
						iconType="circle"
						iconSize={8}
						formatter={(v) => (
							<span style={{ fontSize: 10, color: "#B2B2B2" }}>{v}</span>
						)}
					/>
				</PieChart>
			</ResponsiveContainer>
		)}
	</div>
);

export default PieCard;
