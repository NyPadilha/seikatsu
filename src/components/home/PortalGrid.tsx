import {
	BookOpen,
	Cross,
	DollarSign,
	Dumbbell,
	type LucideIcon,
	Map as MapIcon,
	Target,
	TrendingUp,
	Tv,
} from "lucide-react";
import type React from "react";
import { Link } from "react-router-dom";
import { type PortalKey, COPY } from "../../services/copy";

const PORTALS: {
	key: PortalKey;
	to: string;
	label: string;
	Icon: LucideIcon;
	color: string;
}[] = [
	{ key: "anime", to: "/animelist", label: "Watchlist", Icon: Tv, color: "#D9D9D9" },
	{ key: "books", to: "/books", label: "Books", Icon: BookOpen, color: "#3b82f6" },
	{ key: "finance", to: "/finance", label: "Finance", Icon: DollarSign, color: "#14ae5c" },
	{ key: "investments", to: "/investments", label: "Investments", Icon: TrendingUp, color: "#eab308" },
	{ key: "travels", to: "/travels", label: "Travels", Icon: MapIcon, color: "#06b6d4" },
	{ key: "training", to: "/training", label: "Training", Icon: Dumbbell, color: "#f97316" },
	{ key: "goals", to: "/goals", label: "Goals", Icon: Target, color: "#a855f7" },
	{ key: "health", to: "/health", label: "Health", Icon: Cross, color: "#EC221F" },
];

interface PortalGridProps {
	animeCount: number;
}

const PortalGrid: React.FC<PortalGridProps> = ({ animeCount }) => {
	const copy = COPY;

	return (
		<section className="hm-portals">
			<div className="hm-portals-head">
				<h2>
					<span className="hm-dot" />
					{copy.portals.title}
				</h2>
			</div>
			<div className="hm-portal-grid">
				{PORTALS.map((p) => (
					<Link key={p.key} to={p.to} className="hm-portal">
						<span className="hm-portal-icon" style={{ color: p.color }}>
							<p.Icon size={22} />
						</span>
						<span className="hm-portal-text">
							<strong>{p.label}</strong>
							{p.key === "anime" && (
								<em>{copy.portals.anime(animeCount)}</em>
							)}
						</span>
					</Link>
				))}
			</div>
		</section>
	);
};

export default PortalGrid;
