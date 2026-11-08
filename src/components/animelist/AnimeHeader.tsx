import { CloudDownload, Plus, Tv } from "lucide-react";
import type React from "react";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";

interface AnimeHeaderProps {
	fetching: boolean;
	onNewSeason: () => void;
	onAdd: () => void;
}

const AnimeHeader: React.FC<AnimeHeaderProps> = ({
	fetching,
	onNewSeason,
	onAdd,
}) => {
	const theme = useTheme();
	const copy = themeCopy(theme).anime;

	return (
		<header className="an-header">
			<div className="an-brand">
				<div className="an-logo">
					<Tv size={20} />
				</div>
				<div className="an-brand-text">
					<div className="an-brand-row">
						<h1>{copy.title}</h1>
						<span className="an-badge">{copy.badge}</span>
					</div>
					<p>{copy.tagline}</p>
				</div>
			</div>

			<div className="an-actions">
				<button
					type="button"
					className="an-btn"
					onClick={onNewSeason}
					disabled={fetching}
				>
					<CloudDownload size={12} />
					{fetching ? "Fetching..." : "Get New Season"}
				</button>
				<button type="button" className="an-btn is-primary" onClick={onAdd}>
					<Plus size={12} />
					Add Anime
				</button>
			</div>
		</header>
	);
};

export default AnimeHeader;
