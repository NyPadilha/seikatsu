import type React from "react";
import { icon } from "../../services/icons";
import { COPY } from "../../services/copy";

interface TrainingHeaderProps {
	onNew: () => void;
}

const TrainingHeader: React.FC<TrainingHeaderProps> = ({ onNew }) => {
	const copy = COPY.training;

	return (
		<header className="tn-header">
			<div className="tn-brand">
				<div className="tn-logo">
					<img src={icon("training-header")} alt="" />
				</div>
				<div className="tn-brand-text">
					<div className="tn-brand-row">
						<h1>{copy.title}</h1>
					</div>
				</div>
			</div>

			<button type="button" className="tn-new" onClick={onNew}>
				<img src={icon("training-new")} alt="" />
				New Workout
			</button>
		</header>
	);
};

export default TrainingHeader;
