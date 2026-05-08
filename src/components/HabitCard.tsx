import { Flame, Minus, Plus } from "lucide-react";
import type React from "react";
import { logHabit } from "../services/db/home";
import type { HabitWithLog } from "../types/IHome";

interface HabitCardProps {
	habit: HabitWithLog;
	today: string;
	onLog: () => void;
}

const HabitCard: React.FC<HabitCardProps> = ({ habit, today, onLog }) => {
	const isBool = habit.target_count === 1 && !habit.unit;
	const pct = Math.min(100, (habit.today_count / habit.target_count) * 100);

	const increment = async () => {
		// Use today_day_count so weekly habits don't write the week total to today's log
		const next = Math.min(habit.today_day_count + 1, habit.target_count);
		await logHabit(habit.id, today, next);
		onLog();
	};

	const decrement = async () => {
		const next = Math.max(0, habit.today_day_count - 1);
		await logHabit(habit.id, today, next);
		onLog();
	};

	const toggle = async () => {
		await logHabit(habit.id, today, habit.completed ? 0 : 1);
		onLog();
	};

	return (
		<div className={`habit-card ${habit.completed ? "done" : ""}`}>
			<div className="habit-card-top">
				<span className="habit-icon">{habit.icon}</span>
				<div className="habit-info">
					<span className="habit-name">{habit.name}</span>
					<span className="habit-freq">{habit.frequency}</span>
				</div>
				{habit.streak > 0 && (
					<div className="habit-streak">
						<Flame size={12} />
						<span>{habit.streak}</span>
					</div>
				)}
			</div>

			{/* progress bar */}
			<div className="habit-progress-bar">
				<div className="habit-progress-fill" style={{ width: `${pct}%` }} />
			</div>

			{/* controls */}
			{isBool ? (
				<button
					type="button"
					className={`habit-toggle ${habit.completed ? "done" : ""}`}
					onClick={toggle}
				>
					{habit.completed ? "✓ Done" : "Mark Done"}
				</button>
			) : (
				<div className="habit-counter">
					<button
						type="button"
						className="habit-counter-btn"
						onClick={decrement}
						disabled={habit.today_day_count === 0}
					>
						<Minus size={12} />
					</button>
					<span className="habit-count">
						{habit.today_count}/{habit.target_count}
						{habit.unit && <span className="habit-unit"> {habit.unit}</span>}
					</span>
					<button
						type="button"
						className="habit-counter-btn"
						onClick={increment}
						disabled={habit.completed}
					>
						<Plus size={12} />
					</button>
				</div>
			)}
		</div>
	);
};

export default HabitCard;
