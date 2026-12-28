import type React from "react";
import { useState } from "react";
import { WEEKDAYS, WEEKDAYS_SHORT } from "../../services/dates";
import { getWeekPlan, setWeekPlan, type WeekPlan } from "../../services/settings";
import type { Theme } from "../../services/theme";
import type { Workout } from "../../types/ITraining";
import Frame from "../art/Frame";
import { Goose, tudorCell } from "../art/Ornaments";

interface WeekRowProps {
	theme: Theme;
	workouts: Workout[];
	today: number;
}

// The week's workouts. Each day is its own picker: click it to choose.
const WeekRow: React.FC<WeekRowProps> = ({ theme, workouts, today }) => {
	const [plan, setPlan] = useState<WeekPlan>(getWeekPlan);

	const change = (day: string, value: string) => {
		const next = { ...plan, [day]: value };
		setPlan(next);
		setWeekPlan(next);
	};

	const days = WEEKDAYS_SHORT.map((day, idx) => {
		const value = plan[day] ?? "";
		const workout = workouts.find((w) => String(w.id) === value);
		const label = value === "rest" ? "Rest" : (workout?.name ?? "—");
		const body = (
			<>
				<b>{day}</b>
				<span className={workout ? "" : "is-quiet"} title={label}>
					{label}
				</span>
				<select
					className="hm-day-pick"
					value={value}
					onChange={(e) => change(day, e.target.value)}
					aria-label={`Workout for ${WEEKDAYS[idx]}`}
				>
					<option value="">—</option>
					<option value="rest">Rest day</option>
					{workouts.map((w) => (
						<option key={w.id} value={String(w.id)}>
							{w.name}
						</option>
					))}
				</select>
			</>
		);
		const cls = `hm-day${idx === today ? " is-today" : ""}`;
		return theme === "cathedral" ? (
			<Frame key={day} className={cls} draw={tudorCell}>
				{body}
			</Frame>
		) : (
			<div key={day} className={cls}>
				{body}
			</div>
		);
	});

	return (
		<section className="hm-week">
			<div className="hm-week-days">
				{theme === "scriptorium" && <p className="hm-rubric">The week</p>}
				<div className="hm-days">{days}</div>
			</div>
			{theme === "scriptorium" && <Goose size={96} className="hm-goose" />}
		</section>
	);
};

export default WeekRow;
