import { BookOpen } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { createGoal, getAllGoals, updateGoal } from "../../services/db/goals";
import { icon } from "../../services/icons";
import { COPY } from "../../services/copy";
import type { Goal } from "../../types/IGoals";

const YEAR = new Date().getFullYear();

interface BooksHeaderProps {
	yearCount: number;
	monthCount: number;
	onAdd: () => void;
}

// the year goal is the annual goal tracked by "books" on the Goals page
const BooksHeader: React.FC<BooksHeaderProps> = ({
	yearCount,
	monthCount,
	onAdd,
}) => {
	const copy = COPY.books;
	const [goal, setGoal] = useState<Goal | null>(null);
	const [editing, setEditing] = useState(false);

	const load = async () =>
		setGoal(
			(await getAllGoals()).find(
				(g) => g.type === "annual" && g.tracker === "books",
			) ?? null,
		);

	useEffect(() => {
		load();
	}, []);

	const saveGoal = async (raw: string) => {
		setEditing(false);
		const n = Math.max(0, Number.parseInt(raw, 10) || 0);
		if (!n) return;
		if (goal) {
			await updateGoal(goal.id, { target_value: n });
		} else {
			await createGoal({
				title: `Read ${n} books`,
				deadline: `${YEAR}-12-31`,
				completed: 0,
				type: "annual",
				target_value: n,
				current_value: 0,
				tracker: "books",
			});
		}
		load();
	};

	const target = goal?.target_value ?? 0;
	const dayOfYear = (Date.now() - new Date(YEAR, 0, 1).getTime()) / 86_400_000;
	const expected = target > 0 ? (target * dayOfYear) / 365 : 0;
	const diff = yearCount - expected;
	const pace =
		target <= 0
			? null
			: yearCount >= target
				? "done!"
				: diff >= 0
					? `on pace +${diff.toFixed(1)}`
					: `behind ${(-diff).toFixed(1)}`;

	return (
		<header className="bk-header">
			<div className="bk-brand">
				<div className="bk-logo">
					<BookOpen size={20} />
				</div>
				<div className="bk-brand-text">
					<div className="bk-brand-row">
						<h1>{copy.title}</h1>
					</div>
				</div>
			</div>

			<div className="bk-header-right">
				<div className="bk-stat">
					<span>Books Read This Year</span>
					{editing ? (
						<input
							type="number"
							className="bk-goal-input"
							min="0"
							defaultValue={target || ""}
							onBlur={(e) => saveGoal(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") (e.target as HTMLInputElement).blur();
							}}
							autoFocus
						/>
					) : (
						<button
							type="button"
							className="bk-goal"
							onClick={() => setEditing(true)}
							title={
								goal
									? "Linked to your annual goal - click to change the target"
									: "Click to set a year goal (creates an annual goal)"
							}
						>
							<strong>
								{yearCount}
								{target > 0 && ` / ${target}`}
							</strong>
							{pace && (
								<em className={diff >= 0 || yearCount >= target ? "" : "is-behind"}>
									{pace}
								</em>
							)}
						</button>
					)}
				</div>
				<div className="bk-stat">
					<span>Books Read This Month</span>
					<strong>{monthCount}</strong>
				</div>
				<button type="button" className="bk-add" onClick={onAdd}>
					<img src={icon("training-new")} alt="" />
					Add Book
				</button>
			</div>
		</header>
	);
};

export default BooksHeader;
