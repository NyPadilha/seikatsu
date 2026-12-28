import type React from "react";
import { useEffect, useState } from "react";
import { getAllBooks } from "../../services/db/books";
import { getNetWorthSnapshots } from "../../services/db/finance";
import {
	createGoal,
	deleteGoal,
	getAllGoals,
	updateGoal,
} from "../../services/db/goals";
import { getAllMonthlyFlow } from "../../services/db/investments";
import { formatDate } from "../../services/investmentsHelper";
import { loadPortfolioTotals } from "../../services/portfolio";
import { icon } from "../../services/icons";
import { COPY } from "../../services/copy";
import type { Goal, GoalTracker } from "../../types/IGoals";

const isPast = (d: string | null) => {
	if (!d) return false;
	return new Date(`${d}T23:59:59`) < new Date();
};

// live values for auto-tracked goals
const autoValues = async (goals: Goal[]) => {
	const out: Record<string, number> = {};
	if (goals.some((g) => g.tracker === "books")) {
		const year = String(new Date().getFullYear());
		const books = await getAllBooks();
		out.books = books
			.filter((b) => b.read_date?.slice(0, 4) === year)
			.reduce((s, b) => s + (b.type === "magazine" ? 0.5 : 1), 0);
	}
	if (goals.some((g) => g.tracker === "portfolio")) {
		// same value as the Investments page: live prices, plus the broker cash
		out.portfolio = (await loadPortfolioTotals()).total / 100;
	}
	if (goals.some((g) => g.tracker === "net_worth")) {
		// the latest snapshot, which the Net Worth tab refreshes whenever it opens
		const snapshots = await getNetWorthSnapshots();
		const last = snapshots[snapshots.length - 1];
		out.net_worth = last ? (last.assets_cents - last.liabilities_cents) / 100 : 0;
	}
	if (goals.some((g) => g.tracker === "invested_year")) {
		const year = String(new Date().getFullYear());
		const flows = await getAllMonthlyFlow();
		out.invested_year =
			flows
				.filter((f) => f.date.startsWith(year))
				.reduce((s, f) => s + f.invested_cents, 0) / 100;
	}
	return out;
};

const MONEY_TRACKERS = new Set<GoalTracker | null>([
	"portfolio",
	"net_worth",
	"invested_year",
]);

const fmtValue = (v: number, tracker: GoalTracker | null) =>
	MONEY_TRACKERS.has(tracker)
		? `R$ ${Math.round(v).toLocaleString("pt-BR")}`
		: String(Math.round(v * 10) / 10);

interface GoalsSectionProps {
	type: "short" | "annual";
}

const GoalsSection: React.FC<GoalsSectionProps> = ({ type }) => {
	const copy = COPY.goals[type];
	const [goals, setGoals] = useState<Goal[]>([]);
	const [auto, setAuto] = useState<Record<string, number>>({});
	const [newTitle, setNewTitle] = useState("");
	const [newDeadline, setNewDeadline] = useState("");
	const [newTarget, setNewTarget] = useState("");
	const [newTracker, setNewTracker] = useState<"" | GoalTracker>("");
	const [editingValue, setEditingValue] = useState<number | null>(null);
	const [adding, setAdding] = useState(false);

	const load = async () => {
		const all = await getAllGoals();
		const mine = all.filter((g) => g.type === type);
		setGoals(mine);
		setAuto(await autoValues(mine));
	};

	useEffect(() => {
		load();
	}, [type]);

	const resetAdd = () => {
		setNewTitle("");
		setNewDeadline("");
		setNewTarget("");
		setNewTracker("");
		setAdding(false);
	};

	const handleAdd = async () => {
		if (!newTitle.trim()) return;
		const target = Number(newTarget.replace(",", "."));
		await createGoal({
			title: newTitle.trim(),
			deadline: newDeadline || null,
			completed: 0,
			type,
			target_value: target > 0 ? target : null,
			current_value: 0,
			tracker: target > 0 ? newTracker || "manual" : null,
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

	const saveCurrent = async (goal: Goal, raw: string) => {
		setEditingValue(null);
		const v = Number(raw.replace(",", "."));
		if (Number.isNaN(v)) return;
		await updateGoal(goal.id, { current_value: Math.max(0, v) });
		load();
	};

	// progress in [0,1], or null when the goal has nothing measurable
	const measuredValue = (g: Goal) =>
		g.tracker && g.tracker !== "manual"
			? (auto[g.tracker] ?? 0)
			: g.current_value;
	const progressOf = (g: Goal): number | null => {
		if (g.completed) return 1;
		if (!g.target_value || g.target_value <= 0) return null;
		return Math.min(1, measuredValue(g) / g.target_value);
	};

	const completed = goals.filter((g) => g.completed).length;
	const allDone = goals.length > 0 && completed === goals.length;

	// pace: average progress of the goals that CAN be measured vs year elapsed
	const now = new Date();
	const yearStart = new Date(now.getFullYear(), 0, 1).getTime();
	const yearEnd = new Date(now.getFullYear() + 1, 0, 1).getTime();
	const yearPct = (now.getTime() - yearStart) / (yearEnd - yearStart);
	const tracked = goals
		.map(progressOf)
		.filter((p): p is number => p !== null);
	const avgProgress =
		tracked.length > 0
			? tracked.reduce((s, p) => s + p, 0) / tracked.length
			: null;
	const paceDiff =
		avgProgress === null ? null : Math.round((avgProgress - yearPct) * 100);

	return (
		<section className="gl-card gl-goals">
			<div className="gl-card-head">
				<div className="gl-section-title">
					<img src={icon(`goals-${type}`)} alt="" />
					<h3>{copy.title}</h3>
				</div>
				<div className="gl-head-right">
					{type === "annual" && paceDiff !== null && !allDone && (
						<span
							className={`gl-pace${paceDiff < 0 ? " is-behind" : ""}`}
							title={`Average progress of measurable goals (${Math.round((avgProgress ?? 0) * 100)}%) vs ${Math.round(yearPct * 100)}% of the year gone. Goals without a target number stay out of this.`}
						>
							{paceDiff >= 0 ? `on pace +${paceDiff}%` : `behind ${-paceDiff}%`}
						</span>
					)}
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
					const progress = progressOf(goal);
					const value = measuredValue(goal);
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
										<img src={icon("goals-done")} alt="" />
									) : (
										<span className="gl-box" />
									)}
								</button>
								<span className="gl-goal-title">{goal.title}</span>
								{progress !== null && !goal.completed && goal.target_value && (
									<span className="gl-progress">
										<span className="gl-bar">
											<i style={{ width: `${progress * 100}%` }} />
										</span>
										{goal.tracker === "manual" &&
										editingValue === goal.id ? (
											<input
												type="number"
												className="gl-field is-num"
												defaultValue={value}
												onBlur={(e) => saveCurrent(goal, e.target.value)}
												onKeyDown={(e) => {
													if (e.key === "Enter")
														(e.target as HTMLInputElement).blur();
												}}
												autoFocus
											/>
										) : (
											<button
												type="button"
												className="gl-progress-num"
												disabled={goal.tracker !== "manual"}
												title={
													goal.tracker === "manual"
														? "Click to update"
														: `Tracked automatically (${goal.tracker})`
												}
												onClick={() => setEditingValue(goal.id)}
											>
												{fmtValue(value, goal.tracker)} /{" "}
												{fmtValue(goal.target_value, goal.tracker)} ·{" "}
												{Math.round(progress * 100)}%
											</button>
										)}
									</span>
								)}
							</div>
							<div className="gl-goal-side">
								{goal.deadline && !goal.completed && (
									<span
										className={`gl-days${overdue ? " is-overdue" : isPast(goal.deadline) === false && (new Date(`${goal.deadline}T00:00:00`).getTime() - Date.now()) / 86_400_000 <= 14 ? " is-soon" : ""}`}
									>
										{overdue
											? "overdue"
											: `${Math.ceil((new Date(`${goal.deadline}T00:00:00`).getTime() - Date.now()) / 86_400_000)}d left`}
									</span>
								)}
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
										<img src={icon("close")} alt="" />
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
							autoFocus
						/>
						<input
							type="date"
							className="gl-field is-date"
							value={newDeadline}
							onChange={(e) => setNewDeadline(e.target.value)}
						/>
						<input
							type="number"
							className="gl-field is-target"
							placeholder="Target (optional)"
							title="A number makes the goal measurable: 42 books, 20000 portfolio..."
							value={newTarget}
							onChange={(e) => setNewTarget(e.target.value)}
						/>
						{newTarget && (
							<select
								className="gl-field is-tracker"
								value={newTracker}
								onChange={(e) =>
									setNewTracker(e.target.value as "" | GoalTracker)
								}
							>
								<option value="manual">Tracked by hand</option>
								<option value="books">Auto: books read this year</option>
								<option value="portfolio">Auto: portfolio total (R$)</option>
								<option value="net_worth">Auto: net worth (R$)</option>
								<option value="invested_year">
									Auto: invested this year (R$, Monthly Results)
								</option>
							</select>
						)}
						<button type="button" className="gl-save" onClick={handleAdd}>
							Save
						</button>
						<span className="gl-del is-visible">
							<button type="button" onClick={resetAdd} aria-label="Cancel">
								<img src={icon("close")} alt="" />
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
