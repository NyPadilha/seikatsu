import type React from "react";
import { COPY } from "../../services/copy";
import PageTitle from "../art/PageTitle";

interface AnimeActionsProps {
	fetching: boolean;
	onNewSeason: () => void;
	onAdd: () => void;
	onAddMedia: () => void;
}

/** the page's tools: in the head, and in the bar that stays once the head is gone */
export const AnimeActions: React.FC<AnimeActionsProps> = ({ fetching, onNewSeason, onAdd, onAddMedia }) => (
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
);

const AnimeHeader: React.FC<AnimeActionsProps> = (props) => (
	<header className="an-header">
		<PageTitle section="watchlist" title={COPY.anime.title} />
		<AnimeActions {...props} />
	</header>
);

export default AnimeHeader;
