import { Check, SlidersHorizontal, Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	createBudgetGroup,
	deleteBudgetGroup,
	setBudgetGroupCategories,
	updateBudgetGroup,
} from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import { COPY } from "../../services/copy";
import type { BudgetGroupWithCategories, Category } from "../../types/IFinance";
import AssignModal from "./AssignModal";

interface BudgetEditorProps {
	groups: BudgetGroupWithCategories[];
	allCategories: Category[];
	salaryBase: number;
	onChange: () => void;
}

const BudgetEditor: React.FC<BudgetEditorProps> = ({
	groups,
	allCategories,
	salaryBase,
	onChange,
}) => {
	const copy = COPY.finance.budget;
	const [assigningGroup, setAssigningGroup] =
		useState<BudgetGroupWithCategories | null>(null);
	const [newName, setNewName] = useState("");
	const [newColor, setNewColor] = useState("#a855f7");
	const total = groups.reduce((s, g) => s + g.percentage, 0);
	const state = total > 100 ? "over" : total === 100 ? "ok" : "under";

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
		<section className="fn-card fn-editor">
			{assigningGroup && (
				<AssignModal
					group={assigningGroup}
					allCategories={allCategories}
					taken={
						new Set(
							groups
								.filter((g) => g.id !== assigningGroup.id)
								.flatMap((g) => g.category_ids),
						)
					}
					onSave={(ids) => handleAssignSave(assigningGroup.id, ids)}
					onClose={() => setAssigningGroup(null)}
				/>
			)}

			{/* the card follows the height of its neighbours; the list scrolls */}
			<div className="fn-editor-inner">
				<div className="fn-head">
					<div className="fn-title">
						<SlidersHorizontal size={14} />
						<h2>{copy.title}</h2>
					</div>
					<span className={`fn-total is-${state}`}>
						{total}%{" "}
						{state === "ok" ? (
							<Check size={11} />
						) : state === "over" ? (
							"⚠ over"
						) : (
							`(${100 - total}% free)`
						)}
					</span>
				</div>

				<div className="fn-groups">
					{groups.map((g) => (
						<div key={g.id} className="fn-group">
							<div className="fn-group-top">
								<span className="fn-group-name">
									<i style={{ backgroundColor: g.color }} />
									{g.name}
								</span>
								<span className="fn-group-pct">{g.percentage}%</span>
								<span className="fn-group-amount">
									{centsToBrl(Math.round((g.percentage / 100) * salaryBase))}
								</span>
								<button
									type="button"
									className="fn-group-assign"
									onClick={() => setAssigningGroup(g)}
									title="Assign categories"
								>
									Categories
								</button>
								<button
									type="button"
									className="fn-group-delete"
									onClick={() => handleDelete(g.id)}
									disabled={g.name === "Investments"}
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
								className="fn-range"
								min={0}
								max={100}
								value={g.percentage}
								style={{ "--pct": `${g.percentage}%` } as React.CSSProperties}
								onChange={(e) => handleSlider(g.id, Number(e.target.value))}
							/>
							{g.category_ids.length > 0 && (
								<div className="fn-chips">
									{g.category_ids.map((id) => {
										const cat = allCategories.find((c) => c.id === id);
										return cat ? (
											<span key={id} style={{ "--c": g.color } as React.CSSProperties}>
												{cat.name}
											</span>
										) : null;
									})}
								</div>
							)}
						</div>
					))}
				</div>

				<div className="fn-add">
					<input
						type="color"
						value={newColor}
						onChange={(e) => setNewColor(e.target.value)}
						className="fn-color"
					/>
					<input
						type="text"
						placeholder="New group name..."
						value={newName}
						onChange={(e) => setNewName(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleCreate()}
					/>
					<button type="button" onClick={handleCreate}>
						+ Add
					</button>
				</div>
			</div>
		</section>
	);
};

export default BudgetEditor;
