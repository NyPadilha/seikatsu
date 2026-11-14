import { Clapperboard, CloudDownload, Plus, Tv } from "lucide-react";
import type React from "react";
import { COPY } from "../../services/copy";

interface AnimeHeaderProps {
	fetching: boolean;
	onNewSeason: () => void;
	onAdd: () => void;
	onAddMedia: () => void;
}

const AnimeHeader: React.FC<AnimeHeaderProps> = ({
	fetching,
	onNewSeason,
	onAdd,
	onAddMedia,
}) => {
	const copy = COPY.anime;

	return (
		<header className="an-header">
			<div className="an-brand">
				<div className="an-logo">
					<Tv size={20} />
				</div>
				<div className="an-brand-text">
					<div className="an-brand-row">
						<h1>{copy.title}</h1>
					</div>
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
				<button type="button" className="an-btn" onClick={onAddMedia}>
					<Clapperboard size={12} />
					Add Series/Movie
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
