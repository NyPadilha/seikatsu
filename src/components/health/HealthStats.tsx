import type React from "react";
import { bmiCategory, formatDate } from "../../services/healthHelper";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { BioAgeLog, BodyMetric } from "../../types/IHealth";

interface HealthStatsProps {
	latest: BodyMetric | null;
	latestBio: BioAgeLog | null;
}

const num = (v: number | null | undefined) =>
	v === null || v === undefined ? "—" : String(v);

const HealthStats: React.FC<HealthStatsProps> = ({ latest, latestBio }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).health;
	const category = latest?.bmi ? bmiCategory(latest.bmi) : null;
	const whRatio =
		latest?.waist_cm && latest.height_cm
			? (latest.waist_cm / latest.height_cm).toFixed(3)
			: null;

	return (
		<div className="hl-stats">
			<div className="hl-stat">
				<span>Weight</span>
				<strong>
					{num(latest?.weight_kg)} <small>kg</small>
				</strong>
				<em>{latest?.date ? formatDate(latest.date) : ""}</em>
			</div>
			<div className="hl-stat">
				<span>Height</span>
				<strong>
					{num(latest?.height_cm)} <small>cm</small>
				</strong>
				<em>Fixed Stature</em>
			</div>
			<div className="hl-stat">
				<span>Waist</span>
				<strong>
					{num(latest?.waist_cm)} <small>cm</small>
				</strong>
				<em>{whRatio ? `W/H Ratio: ${whRatio}` : ""}</em>
			</div>
			<div className="hl-stat is-bmi">
				<span>BMI Index</span>
				<strong className={`is-${category?.label.toLowerCase() ?? "none"}`}>
					{num(latest?.bmi)}
				</strong>
				<em className={`is-${category?.label.toLowerCase() ?? "none"}`}>
					{category ? copy.bmiNote(category.label) : ""}
				</em>
			</div>
			<div className="hl-stat is-bio">
				<span>Biological Age</span>
				<strong>
					{latestBio?.estimated_age ? latestBio.estimated_age : "—"}
					{latestBio?.estimated_age ? <small>y</small> : null}
				</strong>
				<em>{latestBio?.date ? formatDate(latestBio.date) : ""}</em>
			</div>
		</div>
	);
};

export default HealthStats;
