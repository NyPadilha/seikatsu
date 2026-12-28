import { Check, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { BudgetGroupWithCategories, Category } from "../../types/IFinance";

interface AssignModalProps {
	group: BudgetGroupWithCategories;
	allCategories: Category[];
	/** categories already in another group: not offered here */
	taken: Set<number>;
	onSave: (categoryIds: number[]) => void;
	onClose: () => void;
}

const AssignModal: React.FC<AssignModalProps> = ({
	group,
	allCategories,
	taken,
	onSave,
	onClose,
}) => {
	const [selected, setSelected] = useState<number[]>(group.category_ids);
	const expense = allCategories.filter(
		(c) => c.type === "expense" && !taken.has(c.id),
	);
	const left = expense.filter((c) => !selected.includes(c.id)).length;

	const toggle = (id: number) =>
		setSelected((prev) =>
			prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
		);

	return (
		<div className="fn-modal-backdrop" onClick={onClose}>
			<div className="fn-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="fn-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2>Categories for {group.name}</h2>
				<p className="fn-assign-left">
					{left === 0 ? "Every category has a group" : `${left} without a group`}
				</p>
				<div className="fn-assign-list">
					{expense.map((c) => (
						<div
							key={c.id}
							className={`fn-assign-row${selected.includes(c.id) ? " is-selected" : ""}`}
							onClick={() => toggle(c.id)}
						>
							{selected.includes(c.id) && <Check size={12} />}
							<span>{c.name}</span>
						</div>
					))}
				</div>
				<button
					type="button"
					className="fn-modal-save"
					onClick={() => {
						onSave(selected);
						onClose();
					}}
				>
					Save
				</button>
			</div>
		</div>
	);
};

export default AssignModal;
