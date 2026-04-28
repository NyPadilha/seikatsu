import type React from "react";
import { useRef, useState } from "react";

interface EditableCellProps {
	value: string;
	onSave: (val: string) => void;
	className?: string;
	placeholder?: string;
	type?: "text" | "number";
}

const EditableCell: React.FC<EditableCellProps> = ({
	value,
	onSave,
	className,
	placeholder,
	type = "text",
}) => {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(value);
	const inputRef = useRef<HTMLInputElement>(null);

	const commit = () => {
		setEditing(false);
		if (draft !== value) onSave(draft);
	};

	if (editing) {
		return (
			<input
				ref={inputRef}
				type={type}
				value={draft}
				className={`goals-inline-input ${className ?? ""}`}
				onChange={(e) => setDraft(e.target.value)}
				onBlur={commit}
				onKeyDown={(e) => {
					if (e.key === "Enter") commit();
					if (e.key === "Escape") {
						setDraft(value);
						setEditing(false);
					}
				}}
				autoFocus
			/>
		);
	}

	return (
		<span
			className={`goals-editable ${className ?? ""}`}
			onClick={() => {
				setDraft(value);
				setEditing(true);
			}}
		>
			{value || <span className="goals-placeholder">{placeholder}</span>}
		</span>
	);
};

export default EditableCell;
