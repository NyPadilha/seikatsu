import type React from "react";
import { useState } from "react";
import { brlInputToCents } from "../../services/formats";
import { fmtBrl } from "../../services/monthlyCashFlowHelper";

// the "R$" has its own column
const amount = (cents: number) => fmtBrl(cents).replace(/R\$\s*/, "");

interface EditableRowProps {
	label: string;
	value: number;
	onSave: (cents: number) => void;
	indent?: boolean;
}

const EditableRow: React.FC<EditableRowProps> = ({
	label,
	value,
	onSave,
	indent,
}) => {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState("");

	const startEdit = () => {
		setDraft((value / 100).toFixed(2));
		setEditing(true);
	};

	const commit = () => {
		setEditing(false);
		onSave(brlInputToCents(draft) || 0);
	};

	return (
		<tr
			className="fa-row editable-row"
			onClick={!editing ? startEdit : undefined}
		>
			<td className={`fa-label ${indent ? "fa-indent" : ""}`}>{label}</td>
			<td className="fa-currency">R$</td>
			<td className="fa-value">
				{editing ? (
					<input
						type="number"
						step="0.01"
						className="fa-inline-input"
						value={draft}
						onChange={(e) => setDraft(e.target.value)}
						onBlur={commit}
						onKeyDown={(e) => {
							if (e.key === "Enter") commit();
							if (e.key === "Escape") setEditing(false);
						}}
						autoFocus
						onClick={(e) => e.stopPropagation()}
					/>
				) : (
					<span className={value > 0 ? "fa-has-value" : "fa-zero"}>
						{value > 0 ? amount(value) : "-"}
					</span>
				)}
			</td>
		</tr>
	);
};

export default EditableRow;
