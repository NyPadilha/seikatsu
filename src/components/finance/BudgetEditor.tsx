import { Feather, Tag, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTheme } from "../../hooks/useTheme";
import {
	createBudgetGroup,
	deleteBudgetGroup,
	setBudgetGroupCategories,
	updateBudgetGroup,
} from "../../services/db/finance";
import { centsToBrl } from "../../services/formats";
import type { BudgetGroupWithCategories, Category } from "../../types/IFinance";
import { pickedTone } from "../art/palette";
import AssignModal from "./AssignModal";

interface BudgetEditorProps {
	groups: BudgetGroupWithCategories[];
	allCategories: Category[];
	salaryBase: number;
	onChange: () => void;
}

// the first few categories by name, and how many more there are
const summary = (ids: number[], all: Category[]) => {
	const names = ids.map((id) => all.find((c) => c.id === id)?.name).filter((n): n is string => Boolean(n));
	if (names.length === 0) return null;
	const shown = names.slice(0, 3).join(", ");
	return names.length > 3 ? `${shown} and ${names.length - 3} more` : shown;
};

/** the budget's groups: each takes a share of the month's income */
const BudgetEditor: React.FC<BudgetEditorProps> = ({ groups, allCategories, salaryBase, onChange }) => {
	const theme = useTheme();
	const [assigning, setAssigning] = useState<BudgetGroupWithCategories | null>(null);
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
		await createBudgetGroup({ name: newName.trim(), percentage: 0, color: newColor });
		setNewName("");
		onChange();
	};

	const handleAssignSave = async (groupId: number, catIds: number[]) => {
		await setBudgetGroupCategories(groupId, catIds);
		onChange();
	};

	return (
		<section className="fn-panel fn-groups">
			{assigning && (
				<AssignModal
					group={assigning}
					allCategories={allCategories}
					taken={new Set(groups.filter((g) => g.id !== assigning.id).flatMap((g) => g.category_ids))}
					onSave={(ids) => handleAssignSave(assigning.id, ids)}
					onClose={() => setAssigning(null)}
				/>
			)}

			<div className="fn-groups-head">
				<h3 className="fn-heading">Groups</h3>
				<span className={`fn-planned is-${state}`}>
					{total}% planned
					{state === "under" && `, ${100 - total}% free`}
					{state === "over" && `, ${total - 100}% too much`}
				</span>
			</div>

			<div className="fn-group-list">
				{groups.map((g) => {
					const chips = summary(g.category_ids, allCategories);
					const locked = g.name === "Investments";
					return (
						<div
							key={g.id}
							className="fn-group"
							style={
								{
									"--glass": pickedTone(theme, g.color),
									"--tint": pickedTone(theme, g.color, true),
									"--p": g.percentage / 100,
								} as React.CSSProperties
							}
						>
							<div className="fn-group-top">
								<span className="fn-group-name">
									<i />
									{g.name}
								</span>
								<span className="fn-group-tools">
									<button
										type="button"
										onClick={() => setAssigning(g)}
										aria-label={`Choose the categories of ${g.name}`}
										title="Choose categories"
									>
										{theme === "scriptorium" ? <Feather size={15} /> : <Tag size={15} />}
									</button>
									<button
										type="button"
										onClick={() => handleDelete(g.id)}
										disabled={locked}
										aria-label={`Delete ${g.name}`}
										title={locked ? "The Investments group stays" : "Delete group"}
									>
										<X size={15} />
									</button>
								</span>
								<span className="fn-group-pct">{g.percentage}%</span>
								<span className="fn-group-amount">
									{centsToBrl(Math.round((g.percentage / 100) * salaryBase))}
								</span>
							</div>
							<input
								type="range"
								className="fn-range"
								min={0}
								max={100}
								value={g.percentage}
								aria-label={`${g.name}, share of income`}
								onChange={(e) => handleSlider(g.id, Number(e.target.value))}
							/>
							<button type="button" className="fn-chips" onClick={() => setAssigning(g)}>
								{chips ?? <em>No categories yet</em>}
							</button>
						</div>
					);
				})}
			</div>

			<div className="fn-add">
				<input
					type="text"
					placeholder="New group name…"
					value={newName}
					onChange={(e) => setNewName(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && handleCreate()}
				/>
				{/* the colour as the theme will lay it: glass, or pigment */}
				<label className="fn-swatch" style={{ "--swatch": pickedTone(theme, newColor) } as React.CSSProperties}>
					<input
						type="color"
						value={newColor}
						onChange={(e) => setNewColor(e.target.value)}
						aria-label="Colour of the new group"
					/>
				</label>
				<button type="button" onClick={handleCreate}>
					Add
				</button>
			</div>
		</section>
	);
};

export default BudgetEditor;
