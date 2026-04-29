/** biome-ignore-all lint/suspicious/noExplicitAny: <explanation> */
import { Check, Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import {
	createGoal,
	deleteGoal,
	getAllGoals,
	updateGoal,
} from "../../services/db/goals";
import { formatDate } from "../../services/investmentsHelper";
import type { Goal } from "../../types/IGoals";

const isPast = (d: string | null) => {
	if (!d) return false;
	return new Date(d) < new Date();
};

interface GoalsSectionProps {
	type: "short" | "annual";
	title: string;
}

const GoalsSection: React.FC<GoalsSectionProps> = ({ type, title }) => {
	const [goals, setGoals] = useState<Goal[]>([]);
	const [newTitle, setNewTitle] = useState("");
	const [newDeadline, setNewDeadline] = useState("");
	const [adding, setAdding] = useState(false);

	const load = async () => {
		const all = await getAllGoals();
		setGoals(all.filter((g: any) => g.type === type));
	};
	useEffect(() => {
		load();
	}, [type]);

	const handleAdd = async () => {
		if (!newTitle.trim()) return;
		await createGoal({
			title: newTitle.trim(),
			deadline: newDeadline || null,
			completed: 0,
			type,
		});
		setNewTitle("");
		setNewDeadline("");
		setAdding(false);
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

	return (
		<div className="goals-subsection">
			<div className="goals-subsection-header">
				<h3>{title}</h3>
				<span className="goals-count">
					{completed}/{goals.length}
				</span>
				<button
					type="button"
					className="goals-add-btn small"
					onClick={() => setAdding(true)}
				>
					<Plus size={12} />
				</button>
			</div>

			<div className="goals-list">
				{goals.map((goal) => (
					<div
						key={goal.id}
						className={`goal-item ${goal.completed ? "completed" : ""} ${!goal.completed && isPast(goal.deadline) ? "overdue" : ""}`}
					>
						<button
							type="button"
							className={`goal-check ${goal.completed ? "checked" : ""}`}
							onClick={() => handleToggle(goal)}
						>
							{goal.completed && <Check size={11} />}
						</button>
						<span className="goal-title">{goal.title}</span>
						{goal.deadline && (
							<span
								className={`goal-deadline ${isPast(goal.deadline) && !goal.completed ? "overdue" : ""}`}
							>
								{formatDate(goal.deadline)}
							</span>
						)}
						<button
							type="button"
							className="goals-delete"
							onClick={() => handleDelete(goal.id)}
						>
							<X size={11} />
						</button>
					</div>
				))}

				{adding && (
					<div className="goal-item adding">
						<input
							type="text"
							className="goals-inline-input flex-1"
							placeholder="Goal title..."
							value={newTitle}
							onChange={(e) => setNewTitle(e.target.value)}
							autoFocus
							onKeyDown={(e) => e.key === "Enter" && handleAdd()}
						/>
						<input
							type="date"
							className="goals-inline-input date"
							value={newDeadline}
							onChange={(e) => setNewDeadline(e.target.value)}
						/>
						<button
							type="button"
							className="goals-delete"
							onClick={() => setAdding(false)}
						>
							<X size={12} />
						</button>
					</div>
				)}

				{goals.length === 0 && !adding && (
					<p className="goals-empty">No {title.toLowerCase()} yet.</p>
				)}
			</div>
		</div>
	);
};

export default GoalsSection;
