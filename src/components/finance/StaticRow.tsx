import type React from "react";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";

interface StaticRowProps {
	label: string;
	value: number;
	indent?: boolean;
	highlight?: "yellow" | "dark" | "total";
}

const StaticRow: React.FC<StaticRowProps> = ({
	label,
	value,
	indent,
	highlight,
}) => (
	<tr className={`fa-row ${highlight ? `fa-${highlight}` : ""}`}>
		<td className={`fa-label ${indent ? "fa-indent" : ""}`}>{label}</td>
		<td className="fa-currency">R$</td>
		<td className="fa-value">
			<span className={value === 0 ? "fa-zero" : ""}>
				{value === 0 ? "-" : fmtBrl(value)}
			</span>
		</td>
	</tr>
);

export default StaticRow;
