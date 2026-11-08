import type React from "react";
import { useState } from "react";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { Workout } from "../../types/ITraining";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const STORAGE_KEY = "week-planner";

type DayPlan = Record<string, string>; // day -> workout id | "rest" | ""

const loadPlan = (): DayPlan => {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
};

interface WeekCycleProps {
	workouts: Workout[];
}

const WeekCycle: React.FC<WeekCycleProps> = ({ workouts }) => {
	const theme = useTheme();
	const copy = themeCopy(theme);
	const [plan, setPlan] = useState<DayPlan>(loadPlan);
	const todayIdx = new Date().getDay();

	const change = (day: string, value: string) => {
		const next = { ...plan, [day]: value };
		setPlan(next);
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
		} catch {
			// plan stays for this session
		}
	};

	return (
		<section className="hm-card hm-cycle">
			<div className="hm-cycle-head">
				<div className="hm-card-title">
					<img src={themeAsset(theme, "week")} alt="" />
					<h2>{copy.cycle.title}</h2>
				</div>
				<p>{copy.cycle.sub}</p>
			</div>
			<div className="hm-days">
				{DAYS.map((day, idx) => {
					const value = plan[day] ?? "";
					const isRest = value === "rest";
					const workout = workouts.find((w) => String(w.id) === value);
					const tag = isRest
						? copy.cycle.tag("rest", idx)
						: workout
							? copy.cycle.tag(workout.name, idx)
							: "—";

					return (
						<div
							key={day}
							className={`hm-day${idx === todayIdx ? " is-today" : ""}`}
						>
							<span className="hm-day-name">{copy.cycle.days[idx]}</span>
							<select
								className="hm-select"
								value={value}
								onChange={(e) => change(day, e.target.value)}
							>
								<option value="">—</option>
								<option value="rest">Rest Day</option>
								{workouts.map((w) => (
									<option key={w.id} value={String(w.id)}>
										{w.name}
									</option>
								))}
							</select>
							<span
								className={`hm-day-tag${workout ? "" : " is-muted"}`}
							>
								{tag}
							</span>
						</div>
					);
				})}
			</div>
		</section>
	);
};

export default WeekCycle;
