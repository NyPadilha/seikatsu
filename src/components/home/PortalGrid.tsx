import type React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { type PortalKey, themeCopy } from "../../services/themeCopy";

const PORTALS: { key: PortalKey; to: string; label: string }[] = [
	{ key: "anime", to: "/animelist", label: "Anime" },
	{ key: "books", to: "/books", label: "Books" },
	{ key: "finance", to: "/finance", label: "Finance" },
	{ key: "travels", to: "/travels", label: "Travels" },
	{ key: "training", to: "/training", label: "Training" },
	{ key: "goals", to: "/goals", label: "Goals" },
	{ key: "health", to: "/health", label: "Health" },
];

interface PortalGridProps {
	animeCount: number;
}

const PortalGrid: React.FC<PortalGridProps> = ({ animeCount }) => {
	const theme = useTheme();
	const copy = themeCopy(theme);

	return (
		<section className="hm-portals">
			<div className="hm-portals-head">
				<h2>
					<span className="hm-dot" />
					{copy.portals.title}
				</h2>
				<p>{copy.portals.hint}</p>
			</div>
			<div className="hm-portal-grid">
				{PORTALS.map((p) => (
					<Link key={p.key} to={p.to} className="hm-portal">
						<span className="hm-portal-icon">
							<img src={themeAsset(theme, `portal-${p.key}`)} alt="" />
						</span>
						<span className="hm-portal-text">
							<strong>{p.label}</strong>
							<em>
								{p.key === "anime"
									? copy.portals.anime(animeCount)
									: copy.portals.sub[p.key]}
							</em>
						</span>
					</Link>
				))}
			</div>
		</section>
	);
};

export default PortalGrid;
