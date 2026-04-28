import { Plus, Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	createBudgetGroup,
	deleteBudgetGroup,
	setBudgetGroupCategories,
	updateBudgetGroup,
} from "../../services/db/finance";
import type { BudgetGroupWithCategories, Category } from "../../types/IFinance";
import AssignModal from "./AssignModal";

interface BudgetEditorProps {
	groups: BudgetGroupWithCategories[];
	allCategories: Category[];
	onChange: () => void;
}

const BudgetEditor: React.FC<BudgetEditorProps> = ({
	groups,
	allCategories,
	onChange,
}) => {
	const [assigningGroup, setAssigningGroup] =
		useState<BudgetGroupWithCategories | null>(null);
	const [newName, setNewName] = useState("");
	const [newColor, setNewColor] = useState("#888888");
	const total = groups.reduce((s, g) => s + g.percentage, 0);
	const over = total > 100;

	const handleSlider = async (id: number, val: number) => {
		await updateBudgetGroup(id, { percentage: val });
		onChange();
	};

	const handleDelete = async (id: number) => {
		await deleteBudgetGroup(id);
		onChange();
	};

	const handleCreate = async () => {
		if (!newName.trim()) return;
		await createBudgetGroup({
			name: newName.trim(),
			percentage: 0,
			color: newColor,
		});
		setNewName("");
		onChange();
	};

	const handleAssignSave = async (groupId: number, catIds: number[]) => {
		await setBudgetGroupCategories(groupId, catIds);
		onChange();
	};

	return (
		<div className="budget-editor">
			{assigningGroup && (
				<AssignModal
					group={assigningGroup}
					allCategories={allCategories}
					onSave={(ids) => handleAssignSave(assigningGroup.id, ids)}
					onClose={() => setAssigningGroup(null)}
				/>
			)}

			<div className="budget-editor-header">
				<h3>Budget Allocation</h3>
				<span
					className={`total-badge ${over ? "over" : total === 100 ? "ok" : "under"}`}
				>
					{total}%{" "}
					{over
						? "⚠ over 100%"
						: total === 100
							? "✓"
							: `(${100 - total}% unallocated)`}
				</span>
			</div>

			<div className="budget-groups">
				{groups.map((g) => (
					<div key={g.id} className="budget-group-row">
						<div className="group-top">
							<span
								className="group-dot"
								style={{ backgroundColor: g.color }}
							/>
							<span className="group-name">{g.name}</span>
							<span className="group-pct">{g.percentage}%</span>
							<button
								type="button"
								className="group-assign"
								onClick={() => setAssigningGroup(g)}
								title="Assign categories"
							>
								categories
							</button>
							<button
								type="button"
								className="group-delete"
								onClick={() => handleDelete(g.id)}
								disabled={g.name === "Investments"}
								style={{ opacity: g.name === "Investments" ? 0 : undefined }}
								title={
									g.name === "Investments"
										? "Cannot delete Investments group"
										: "Delete"
								}
							>
								<Trash2 size={11} />
							</button>
						</div>
						<input
							type="range"
							min={0}
							max={100}
							value={g.percentage}
							style={{ accentColor: g.color }}
							onChange={(e) => handleSlider(g.id, Number(e.target.value))}
						/>
						<div className="assigned-cats">
							{g.category_ids.map((id) => {
								const cat = allCategories.find((c) => c.id === id);
								return cat ? (
									<span
										key={id}
										className="cat-chip"
										style={{ borderColor: g.color }}
									>
										{cat.name}
									</span>
								) : null;
							})}
						</div>
					</div>
				))}
			</div>

			<div className="budget-add">
				<input
					type="color"
					value={newColor}
					onChange={(e) => setNewColor(e.target.value)}
					className="color-picker"
				/>
				<input
					type="text"
					placeholder="New group name"
					value={newName}
					onChange={(e) => setNewName(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && handleCreate()}
				/>
				<button type="button" onClick={handleCreate}>
					<Plus size={13} /> Add
				</button>
			</div>
		</div>
	);
};

export default BudgetEditor;
