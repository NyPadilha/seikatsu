import type React from "react";
import { useEffect, useState } from "react";
import {
	createGoal,
	deleteGoal,
	getAllGoals,
	updateGoal,
} from "../../services/db/goals";
import { formatDate } from "../../services/investmentsHelper";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { Goal } from "../../types/IGoals";

const isPast = (d: string | null) => {
	if (!d) return false;
	return new Date(`${d}T23:59:59`) < new Date();
};

interface GoalsSectionProps {
	type: "short" | "annual";
}

const GoalsSection: React.FC<GoalsSectionProps> = ({ type }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).goals[type];
	const [goals, setGoals] = useState<Goal[]>([]);
	const [newTitle, setNewTitle] = useState("");
	const [newDeadline, setNewDeadline] = useState("");
	const [adding, setAdding] = useState(false);

	const load = async () => {
		const all = await getAllGoals();
		setGoals(all.filter((g) => g.type === type));
	};

	useEffect(() => {
		load();
	}, [type]);

	const resetAdd = () => {
		setNewTitle("");
		setNewDeadline("");
		setAdding(false);
	};

	const handleAdd = async () => {
		if (!newTitle.trim()) return;
		await createGoal({
			title: newTitle.trim(),
			deadline: newDeadline || null,
			completed: 0,
			type,
		});
		resetAdd();
		load();
	};

	const handleToggle = async (goal: Goal) => {
		await updateGoal(goal.id, { completed: goal.completed ? 0 : 1 });
		load();
	};

	const handleDelete = async (id: number) => {
		await deleteGoal(id);
		load();
	};

	const completed = goals.filter((g) => g.completed).length;
	const allDone = goals.length > 0 && completed === goals.length;

	return (
		<section className="gl-card gl-goals">
			<div className="gl-card-head">
				<div className="gl-section-title">
					<img src={themeAsset(theme, `goals-${type}`)} alt="" />
					<h3>{copy.title}</h3>
				</div>
				<div className="gl-head-right">
					<span className={`gl-count${allDone ? " is-done" : ""}`}>
						{completed} / {goals.length} {copy.unit}
					</span>
					<button
						type="button"
						className="gl-plus"
						onClick={() => setAdding(true)}
						aria-label={`Add ${copy.title}`}
					>
						+
					</button>
				</div>
			</div>

			<div className="gl-goal-list">
				{goals.map((goal) => {
					const overdue = !goal.completed && isPast(goal.deadline);
					return (
						<div
							key={goal.id}
							className={`gl-goal${goal.completed ? " is-done" : ""}`}
						>
							<div className="gl-goal-main">
								<button
									type="button"
									className="gl-check"
									onClick={() => handleToggle(goal)}
									aria-label={goal.completed ? "Mark as open" : "Mark as done"}
									aria-pressed={!!goal.completed}
								>
									{goal.completed ? (
										<img src={themeAsset(theme, "goals-done")} alt="" />
									) : (
										<span className="gl-box" />
									)}
								</button>
								<span className="gl-goal-title">{goal.title}</span>
							</div>
							<div className="gl-goal-side">
								{goal.deadline && (
									<span className={`gl-date${overdue ? " is-overdue" : ""}`}>
										{formatDate(goal.deadline)}
									</span>
								)}
								<span className="gl-del">
									<button
										type="button"
										onClick={() => handleDelete(goal.id)}
										aria-label={`Delete ${goal.title}`}
									>
										<img src={themeAsset(theme, "close")} alt="" />
									</button>
								</span>
							</div>
						</div>
					);
				})}

				{adding && (
					<div className="gl-goal gl-adding-goal">
						<input
							type="text"
							className="gl-field"
							placeholder="Goal title..."
							value={newTitle}
							onChange={(e) => setNewTitle(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") handleAdd();
								if (e.key === "Escape") resetAdd();
							}}
							// biome-ignore lint/a11y/noAutofocus: the row appears on explicit user action
							autoFocus
						/>
						<input
							type="date"
							className="gl-field is-date"
							value={newDeadline}
							onChange={(e) => setNewDeadline(e.target.value)}
						/>
						<button type="button" className="gl-save" onClick={handleAdd}>
							Save
						</button>
						<span className="gl-del is-visible">
							<button type="button" onClick={resetAdd} aria-label="Cancel">
								<img src={themeAsset(theme, "close")} alt="" />
							</button>
						</span>
					</div>
				)}

				{goals.length === 0 && !adding && (
					<p className="gl-empty">Nothing here yet.</p>
				)}
			</div>
		</section>
	);
};

export default GoalsSection;
