import type React from "react";
import { useState } from "react";
import type { Workout } from "../types/ITraining";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const LS_KEY = "week-planner";

type DayPlan = Record<string, string>; // day → workout id | "rest" | ""

const loadPlan = (): DayPlan => {
	try {
		const raw = localStorage.getItem(LS_KEY);
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
};

interface WeekPlannerProps {
	workouts: Workout[];
}

const WeekPlanner: React.FC<WeekPlannerProps> = ({ workouts }) => {
	const [plan, setPlan] = useState<DayPlan>(loadPlan);

	const todayIdx = new Date().getDay(); // 0 = Sun

	const handleChange = (day: string, value: string) => {
		const next = { ...plan, [day]: value };
		setPlan(next);
		localStorage.setItem(LS_KEY, JSON.stringify(next));
	};

	return (
		<div className="week-planner">
			<h2>Week Planner</h2>
			<div className="week-planner-table">
				{DAYS.map((day, idx) => {
					const value = plan[day] ?? "";
					const isToday = idx === todayIdx;
					const isRest = value === "rest";
					const workoutName = workouts.find((w) => String(w.id) === value)?.name;

					return (
						<div key={day} className={`week-day-col${isToday ? " today" : ""}`}>
							<div className="week-day-label">{day}</div>
							<select
								value={value}
								onChange={(e) => handleChange(day, e.target.value)}
								className={`week-day-select${isRest ? " rest" : value ? " active" : ""}`}
							>
								<option value="">—</option>
								<option value="rest">Rest Day</option>
								{workouts.map((w) => (
									<option key={w.id} value={String(w.id)}>
										{w.name}
									</option>
								))}
							</select>
							{value && !isRest && workoutName && (
								<span className="week-day-badge">{workoutName}</span>
							)}
							{isRest && <span className="week-day-badge rest">Rest</span>}
						</div>
					);
				})}
			</div>
		</div>
	);
};

export default WeekPlanner;
