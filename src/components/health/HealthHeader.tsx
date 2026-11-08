import { Activity, ClipboardList, FlaskConical, ShieldPlus } from "lucide-react";
import type React from "react";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";

interface HealthHeaderProps {
	onBioAge: () => void;
	onMetrics: () => void;
}

const HealthHeader: React.FC<HealthHeaderProps> = ({ onBioAge, onMetrics }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).health;

	return (
		<header className="hl-header">
			<div className="hl-brand">
				<div className="hl-logo">
					{theme === "orthodox" ? (
						<ShieldPlus size={20} />
					) : (
						<Activity size={20} />
					)}
				</div>
				<div className="hl-brand-text">
					<div className="hl-brand-row">
						<h1>{copy.title}</h1>
						<span className="hl-badge">{copy.badge}</span>
					</div>
					<p>{copy.tagline}</p>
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
