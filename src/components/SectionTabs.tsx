import type React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import Frame from "./art/Frame";
import { archTab } from "./art/Ornaments";
import PageTitle from "./art/PageTitle";
import { GLASS, PIGMENT_TEXT, type SectionKey } from "./art/palette";

export interface SectionTab {
	key: string;
	label: string;
	// an element rather than a component: tabs showing the same component
	// (the Assets views) keep it mounted, and its loaded data, when switching
	page: React.ReactNode;
}

interface SectionTabsProps {
	section: SectionKey;
	title: string;
	tabs: SectionTab[];
	other: { to: string; label: string; section: SectionKey };
}

// One section of the app: its name, and its pages as tabs beside it. The tab
// lives in the URL (?tab=), so links and the back button land on the right one.
// In the Cathedral the open tab stands under a small arch of the section's
// glass; the way across to the other section is lit in that section's colour.
const SectionTabs: React.FC<SectionTabsProps> = ({ section, title, tabs, other }) => {
	const theme = useTheme();
	const [params, setParams] = useSearchParams();
	const active = tabs.find((t) => t.key === params.get("tab")) ?? tabs[0];

	const tint = (key: SectionKey) => (theme === "scriptorium" ? PIGMENT_TEXT[key] : GLASS[key][1]);
	const colours = {
		"--glass": GLASS[section][0],
		"--tint": tint(section),
		"--other": tint(other.section),
	} as React.CSSProperties;

	return (
		<div id="section-page" style={colours}>
			<nav className={`pf-tabs${tabs.length > 6 ? " is-crowded" : ""}`}>
				<PageTitle section={section} title={title} />
				<div className="pf-tab-list">
					{tabs.map(({ key, label }) => {
						const on = key === active.key;
						return (
							<button
								key={key}
								type="button"
								className={`pf-tab${on ? " is-active" : ""}`}
								aria-current={on ? "page" : undefined}
								onClick={() => setParams({ tab: key }, { replace: true })}
							>
								{on && theme === "cathedral" && <Frame className="pf-arch" draw={archTab} />}
								<span>{label}</span>
							</button>
						);
					})}
					<Link to={other.to} className="pf-back">
						{other.label} →
					</Link>
				</div>
			</nav>
			{active.page}
		</div>
	);
};

export default SectionTabs;
