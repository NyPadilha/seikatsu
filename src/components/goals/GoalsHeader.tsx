import type React from "react";
import { centsToBrl } from "../../services/formats";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { SetupItem } from "../../types/IGoals";

interface GoalsHeaderProps {
	items: SetupItem[];
}

const GoalsHeader: React.FC<GoalsHeaderProps> = ({ items }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).goals;

	const want = items.reduce((s, i) => s + i.target_price_cents, 0);
	const have = items.reduce((s, i) => s + i.paid_cents, 0);
	const deficit = items.reduce(
		(s, i) => s + Math.max(0, i.target_price_cents - i.paid_cents),
		0,
	);
	const owned = items.filter((i) => i.owned).length;

	return (
		<header className="gl-header">
			<div className="gl-brand">
				<div className="gl-logo">
					<img src={themeAsset(theme, "goals-header")} alt="" />
				</div>
				<div className="gl-brand-text">
					<div className="gl-brand-row">
						<h1>{copy.title}</h1>
						<span className="gl-badge">{copy.badge}</span>
					</div>
					<p>{copy.tagline}</p>
				</div>
			</div>

			<div className="gl-stats">
				<div>
					<span>{copy.stats.want}</span>
					<strong>{centsToBrl(want)}</strong>
				</div>
				<div>
					<span>{copy.stats.have}</span>
					<strong className="is-have">{centsToBrl(have)}</strong>
				</div>
				<div>
					<span>{copy.stats.deficit}</span>
					<strong className="is-deficit">
						{deficit > 0 ? "+" : ""}
						{centsToBrl(deficit)}
					</strong>
				</div>
				<div className="gl-stat-last">
					<span>{copy.stats.achieved}</span>
					<strong className="is-achieved">
						{owned} / {items.length} Items
					</strong>
				</div>
			</div>
		</header>
	);
};

export default GoalsHeader;
