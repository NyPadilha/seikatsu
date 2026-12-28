import { invoke } from "@tauri-apps/api/core";
import type React from "react";
import { useState } from "react";
import { createAnime } from "../../services/db/anime";
import type { Anime } from "../../types/IAnime";

interface AddAnimeModalProps {
	onAdd: (anime: Anime) => void;
	close: () => void;
}

const AddAnimeModal: React.FC<AddAnimeModalProps> = ({ onAdd, close }) => {
	const [url, setUrl] = useState<string>("");
	const [loading, setLoading] = useState<boolean>(false);

	const handleAdd = async () => {
		if (!url.trim()) return;
		setLoading(true);
		try {
			const scraped = await invoke<{
				title: string;
				image: string;
				media_type: string;
			}>(
				"add_new_anime_scraper",
				{ url },
			);

			const anime = await createAnime({
				title: scraped.title,
				url,
				image: scraped.image,
				eps_to_watch: 0,
				// a MyAnimeList movie is marked as one, like movies added by hand
				description: scraped.media_type === "Movie" ? "Movie" : "",
				tag: "finished_airing",
				kind: "anime",
			});

			onAdd(anime);
			close();
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="an-modal-backdrop" onClick={close}>
			<div className="an-modal" onClick={(e) => e.stopPropagation()}>
				<h2>Add Anime</h2>
				<label>
					<span>MyAnimeList URL</span>
					<input
						type="text"
						placeholder="https://myanimelist.net/anime/..."
						value={url}
						onChange={({ target }) => setUrl(target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleAdd()}
						autoFocus
					/>
				</label>
				<button
					type="button"
					className="an-modal-save"
					onClick={handleAdd}
					disabled={loading}
				>
					{loading ? "..." : "Add"}
				</button>
			</div>
		</div>
	);
};

export default AddAnimeModal;
