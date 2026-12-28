import type React from "react";
import { COPY } from "../../services/copy";
import PageTitle from "../art/PageTitle";

interface HealthHeaderProps {
	onMetrics: () => void;
}

const HealthHeader: React.FC<HealthHeaderProps> = ({ onMetrics }) => (
	<header className="hl-header">
		<PageTitle section="health" title={COPY.health.title} />

		<div className="hl-actions">
			<button type="button" className="hl-btn is-primary" onClick={onMetrics}>
				Log metrics
			</button>
		</div>
	</header>
);

export default HealthHeader;
