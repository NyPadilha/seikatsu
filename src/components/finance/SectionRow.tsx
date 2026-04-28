import type React from "react";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";

interface SectionRowProps {
	label: string;
	value: number;
}

const SectionRow: React.FC<SectionRowProps> = ({ label, value }) => (
	<tr className="fa-section-row">
		<td className="fa-label">{label}</td>
		<td className="fa-currency">R$</td>
		<td className="fa-value">{value === 0 ? "-" : fmtBrl(value)}</td>
	</tr>
);

export default SectionRow;
