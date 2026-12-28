import type React from "react";
import { useState } from "react";

interface EditableCellProps {
	value: string;
	// what the cell shows when it isn't being edited, if not the value itself
	display?: string;
	onSave: (val: string) => void;
	className?: string;
	placeholder?: string;
	type?: "text" | "number";
}

const EditableCell: React.FC<EditableCellProps> = ({
	value,
	display,
	onSave,
	className,
	placeholder,
	type = "text",
}) => {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(value);

	const commit = () => {
		setEditing(false);
		if (draft !== value) onSave(draft);
	};

	if (editing) {
		return (
			<input
				autoFocus
				type={type}
				step={type === "number" ? "0.01" : undefined}
				value={draft}
				className={`gl-input ${className ?? ""}`}
				onChange={(e) => setDraft(e.target.value)}
				onBlur={commit}
				onKeyDown={(e) => {
					if (e.key === "Enter") commit();
					if (e.key === "Escape") {
						setDraft(value);
						setEditing(false);
					}
				}}
			/>
		);
	}

	return (
		<button
			type="button"
			className={`gl-editable ${className ?? ""}`}
			onClick={() => {
				setDraft(value);
				setEditing(true);
			}}
		>
			{(display ?? value) || <span className="gl-placeholder">{placeholder}</span>}
		</button>
	);
};

export default EditableCell;
