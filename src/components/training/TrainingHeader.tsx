import type React from "react";
import { COPY } from "../../services/copy";
import PageTitle from "../art/PageTitle";

interface TrainingHeaderProps {
	onNew: () => void;
}

const TrainingHeader: React.FC<TrainingHeaderProps> = ({ onNew }) => (
	<header className="tn-header">
		<PageTitle section="training" title={COPY.training.title} />

		<button type="button" className="tn-new" onClick={onNew}>
			New workout
		</button>
	</header>
);

export default TrainingHeader;
