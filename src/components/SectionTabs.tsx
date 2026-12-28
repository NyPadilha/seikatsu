import type { LucideIcon } from "lucide-react";
import type React from "react";
import { Link, useSearchParams } from "react-router-dom";

export interface SectionTab {
	key: string;
	label: string;
	Icon: LucideIcon;
	// an element rather than a component: tabs showing the same component
	// (the Assets views) keep it mounted, and its loaded data, when switching
	page: React.ReactNode;
}

interface SectionTabsProps {
	tabs: SectionTab[];
	other: { to: string; label: string; Icon: LucideIcon };
}

// One section of the app with its pages as tabs. The tab lives in the URL
// (?tab=), so links and the back button land on the right one.
const SectionTabs: React.FC<SectionTabsProps> = ({ tabs, other }) => {
	const [params, setParams] = useSearchParams();
	const active = tabs.find((t) => t.key === params.get("tab")) ?? tabs[0];

	return (
		<div id="section-page">
			<nav className="pf-tabs">
				<div className="pf-tabs-inner">
					<div className="pf-tab-list">
						{tabs.map(({ key, label, Icon }) => (
							<button
								key={key}
								type="button"
								className={key === active.key ? "is-active" : ""}
								onClick={() => setParams({ tab: key }, { replace: true })}
							>
								<Icon size={13} />
								{label}
							</button>
						))}
					</div>
					<Link to={other.to} className="pf-back">
						<other.Icon size={12} />
						{other.label}
					</Link>
				</div>
			</nav>
			{active.page}
		</div>
	);
};

export default SectionTabs;
