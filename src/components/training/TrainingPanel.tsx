import type React from "react";
import { useMemo } from "react";
import { COPY } from "../../services/copy";
import { WEEKDAYS_SHORT } from "../../services/dates";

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
	const copy = COPY.training.panel;

	const facts = useMemo(() => {
		const plan = readPlan();
		const sessions = WEEKDAYS_SHORT.filter(
			(d) => plan[d] && plan[d] !== "rest",
		).length;
		const restDays = WEEKDAYS_SHORT.flatMap((d, i) => (plan[d] === "rest" ? [i] : []));
		return { sessions, restDays, today: new Date().getDay() };
	}, []);

	return (
		<aside className="tn-panel" style={{ gridColumn: `span ${span}` }}>
			<div className="tn-panel-main">
				<h2>
					<i className="tn-dot" />
					{copy.title}
				</h2>
				<dl>
					{copy.stats(facts).map((stat) => (
						<div key={stat.label}>
							<dt>{stat.label}:</dt>
							<dd className={`is-${stat.tone}`}>{stat.value}</dd>
						</div>
					))}
				</dl>
			</div>
		</aside>
	);
};

export default TrainingPanel;
