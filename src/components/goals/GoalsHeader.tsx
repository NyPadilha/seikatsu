import type React from "react";
import { COPY } from "../../services/copy";
import { centsToBrl } from "../../services/formats";
import type { SetupItem } from "../../types/IGoals";
import PageTitle from "../art/PageTitle";

interface GoalsHeaderProps {
	items: SetupItem[];
}

const GoalsHeader: React.FC<GoalsHeaderProps> = ({ items }) => {
	const copy = COPY.goals;

	const want = items.reduce((s, i) => s + i.target_price_cents, 0);
	const have = items.reduce((s, i) => s + i.paid_cents, 0);
	const deficit = items.reduce((s, i) => s + Math.max(0, i.target_price_cents - i.paid_cents), 0);
	const owned = items.filter((i) => i.owned).length;

	return (
		<header className="gl-header">
			<PageTitle section="goals" title={copy.title} />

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
				<div>
					<span>{copy.stats.achieved}</span>
					<strong className="is-achieved">
						{owned} of {items.length}
					</strong>
				</div>
			</div>
		</header>
	);
};

export default GoalsHeader;
