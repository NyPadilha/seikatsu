import type React from "react";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";

interface TrainingHeaderProps {
	onNew: () => void;
}

const TrainingHeader: React.FC<TrainingHeaderProps> = ({ onNew }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).training;

	return (
		<header className="tn-header">
			<div className="tn-brand">
				<div className="tn-logo">
					<img src={themeAsset(theme, "training-header")} alt="" />
				</div>
				<div className="tn-brand-text">
					<div className="tn-brand-row">
						<h1>{copy.title}</h1>
						<span className="tn-badge">{copy.badge}</span>
					</div>
					<p>{copy.tagline}</p>
				</div>
			</div>

			<button type="button" className="tn-new" onClick={onNew}>
				<img src={themeAsset(theme, "training-new")} alt="" />
				New Workout
			</button>
		</header>
	);
};

export default TrainingHeader;
