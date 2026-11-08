import type React from "react";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";

// the "R$" has its own column
const amount = (cents: number) => fmtBrl(cents).replace(/R\$\s*/, "");

interface SectionRowProps {
	label: string;
	value: number;
}

const SectionRow: React.FC<SectionRowProps> = ({ label, value }) => (
	<tr className="fa-section-row">
		<td className="fa-label">{label}</td>
		<td className="fa-currency">R$</td>
		<td className="fa-value">{value === 0 ? "-" : amount(value)}</td>
	</tr>
);

export default SectionRow;
