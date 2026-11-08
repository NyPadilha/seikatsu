import { ClipboardList, FlaskConical, ShieldPlus } from "lucide-react";
import type React from "react";
import { COPY } from "../../services/copy";

interface HealthHeaderProps {
	onBioAge: () => void;
	onMetrics: () => void;
}

const HealthHeader: React.FC<HealthHeaderProps> = ({ onBioAge, onMetrics }) => {
	const copy = COPY.health;

	return (
		<header className="hl-header">
			<div className="hl-brand">
				<div className="hl-logo">
					<ShieldPlus size={20} />
				</div>
				<div className="hl-brand-text">
					<div className="hl-brand-row">
						<h1>{copy.title}</h1>
					</div>
				</div>
			</div>

			<div className="hl-actions">
				<button type="button" className="hl-btn" onClick={onBioAge}>
					<FlaskConical size={12} />+ BioAge Test
				</button>
				<button type="button" className="hl-btn is-primary" onClick={onMetrics}>
					<ClipboardList size={12} />+ Log Metrics
				</button>
			</div>
		</header>
	);
};

export default HealthHeader;
