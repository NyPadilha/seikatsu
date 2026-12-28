import type React from "react";
import { COPY } from "../../services/copy";
import PageTitle from "../art/PageTitle";

interface AnimeHeaderProps {
	fetching: boolean;
	onNewSeason: () => void;
	onAdd: () => void;
	onAddMedia: () => void;
}

const AnimeHeader: React.FC<AnimeHeaderProps> = ({ fetching, onNewSeason, onAdd, onAddMedia }) => (
	<header className="an-header">
		<PageTitle section="watchlist" title={COPY.anime.title} />

		<div className="an-actions">
			<button type="button" className="an-btn" onClick={onNewSeason} disabled={fetching}>
				{fetching ? "Fetching…" : "Get new season"}
			</button>
			<button type="button" className="an-btn" onClick={onAddMedia}>
				Add series or movie
			</button>
			<button type="button" className="an-btn is-primary" onClick={onAdd}>
				Add anime
			</button>
		</div>
	</header>
);

export default AnimeHeader;
