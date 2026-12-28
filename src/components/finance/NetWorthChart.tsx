import type React from "react";
import { useTheme } from "../../hooks/useTheme";
import type { NetWorthSnapshot } from "../../types/IFinance";
import TrendChart from "../investments/TrendChart";
import { LINE, monthOrdinal, shortMonth } from "../investments/tones";

interface NetWorthChartProps {
	history: NetWorthSnapshot[];
}

// one point per month, written automatically whenever this page is opened; the
// ground between what is owned and what is owed is the net worth itself
const NetWorthChart: React.FC<NetWorthChartProps> = ({ history }) => {
	const theme = useTheme();
	if (history.length < 2) return null;
	const ink = LINE[theme];

	return (
		<TrendChart
			className="fa-chart"
			title="Net worth history"
			aside={`${shortMonth(history[0].month)} – ${shortMonth(history[history.length - 1].month)}`}
			labels={history.map((s) => shortMonth(s.month))}
			at={history.map((s) => monthOrdinal(s.month))}
			series={[
				{
					key: "net",
					name: "Net worth",
					values: history.map((s) => s.assets_cents - s.liabilities_cents),
					tone: ink.gold,
					strong: true,
				},
				{ key: "assets", name: "Assets", values: history.map((s) => s.assets_cents), tone: ink.in },
				{
					key: "liabilities",
					name: "Liabilities",
					values: history.map((s) => s.liabilities_cents),
					tone: ink.out,
				},
			]}
			band={{ over: "assets", under: "liabilities" }}
		/>
	);
};

export default NetWorthChart;
