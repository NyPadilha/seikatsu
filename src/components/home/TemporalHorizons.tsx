import type React from "react";
import { useNow } from "../../hooks/useNow";
import { useTheme } from "../../services/theme";
import { type TimeMetrics, themeCopy } from "../../services/themeCopy";

const metricsFor = (now: Date): TimeMetrics => {
	const hoursFrac = now.getHours() + now.getMinutes() / 60;
	const weekDay = now.getDay() + 1;
	const monthDays = new Date(
		now.getFullYear(),
		now.getMonth() + 1,
		0,
	).getDate();
	const monthDay = now.getDate();
	return {
		hours: Math.floor(hoursFrac),
		dayPct: hoursFrac / 24,
		weekDay,
		weekPct: weekDay / 7,
		monthDay,
		monthDays,
		monthPct: monthDay / monthDays,
	};
};

const TemporalHorizons: React.FC = () => {
	const theme = useTheme();
	const copy = themeCopy(theme);
	const now = useNow(60_000);

	return (
		<section className="hm-card hm-horizons">
			<h2>{copy.horizons.title}</h2>
			{copy.horizons.rows(metricsFor(now)).map((row) => (
				<div className="hm-horizon" key={row.key}>
					<div className="hm-horizon-line">
						<span>{row.label}</span>
						<span className={`hm-horizon-value tone-${row.tone}`}>
							{row.value}
						</span>
					</div>
					<div className="hm-bar">
						<div
							className={`tone-${row.tone}`}
							style={{ width: `${Math.min(100, row.pct * 100)}%` }}
						/>
					</div>
				</div>
			))}
		</section>
	);
};

export default TemporalHorizons;
