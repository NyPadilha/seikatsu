import type React from "react";
import { useMemo } from "react";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const PLAN_KEY = "week-planner";

// the plan is edited on Home (day -> workout id | "rest" | "")
const readPlan = (): Record<string, string> => {
	try {
		const raw = localStorage.getItem(PLAN_KEY);
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
};

interface TrainingPanelProps {
	span: number;
}

const TrainingPanel: React.FC<TrainingPanelProps> = ({ span }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).training.panel;

	const facts = useMemo(() => {
		const plan = readPlan();
		const sessions = DAYS.filter(
			(d) => plan[d] && plan[d] !== "rest",
		).length;
		const restDays = DAYS.flatMap((d, i) => (plan[d] === "rest" ? [i] : []));
		return { sessions, restDays, today: new Date().getDay() };
	}, []);

	return (
		<aside className="tn-panel" style={{ gridColumn: `span ${span}` }}>
			<div className="tn-panel-main">
				<h2>
					<i className="tn-dot" />
					{copy.title}
				</h2>
				<blockquote>“{copy.quote}”</blockquote>
				<dl>
					{copy.stats(facts).map((stat) => (
						<div key={stat.label}>
							<dt>{stat.label}:</dt>
							<dd className={`is-${stat.tone}`}>{stat.value}</dd>
						</div>
					))}
				</dl>
			</div>

			<div className="tn-panel-split">
				<span>{copy.split.label}</span>
				<strong>{copy.split.value}</strong>
				<em>{copy.split.note}</em>
			</div>
		</aside>
	);
};

export default TrainingPanel;
