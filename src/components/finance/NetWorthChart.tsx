import type React from "react";
import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { brlShort, centsToBrl } from "../../services/formats";
import type { NetWorthSnapshot } from "../../types/IFinance";

const monthLabel = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
		month: "short",
		year: "2-digit",
	});
};

interface NetWorthChartProps {
	history: NetWorthSnapshot[];
}

// one point per month, written automatically whenever this page is opened
const NetWorthChart: React.FC<NetWorthChartProps> = ({ history }) => {
	if (history.length < 2) return null;

	const data = history.map((s) => ({
		month: monthLabel(s.month),
		assets: s.assets_cents,
		liabilities: s.liabilities_cents,
		net: s.assets_cents - s.liabilities_cents,
	}));

	return (
		<section className="fa-chart">
			<h2>Net Worth History</h2>
			<div className="fa-chart-box">
				<ResponsiveContainer width="100%" height={240}>
					<LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
						<CartesianGrid stroke="#444444" strokeDasharray="3 3" vertical={false} />
						<XAxis
							dataKey="month"
							tick={{ fill: "#b2b2b2", fontSize: 10 }}
							axisLine={false}
							tickLine={false}
						/>
						<YAxis
							tickFormatter={brlShort}
							tick={{ fill: "#b2b2b2", fontSize: 10 }}
							axisLine={false}
							tickLine={false}
						/>
						<Tooltip
							formatter={(v) => centsToBrl(Number(v ?? 0))}
							contentStyle={{
								background: "#1e1e1e",
								border: "1px solid #444444",
								borderRadius: 5,
								fontSize: 11,
							}}
							labelStyle={{ color: "#cdcdcd" }}
						/>
						<Line
							dataKey="net"
							name="Net Worth"
							stroke="#d9d9d9"
							strokeWidth={2}
							dot={{ r: 2 }}
						/>
						<Line
							dataKey="assets"
							name="Assets"
							stroke="#14ae5c"
							strokeWidth={1}
							dot={false}
						/>
						<Line
							dataKey="liabilities"
							name="Liabilities"
							stroke="#ec221f"
							strokeWidth={1}
							dot={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
		</section>
	);
};

export default NetWorthChart;
