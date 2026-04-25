/** biome-ignore-all lint/a11y/noStaticElementInteractions: <explanation> */
/** biome-ignore-all lint/a11y/useKeyWithClickEvents: <explanation> */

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
			const scraped = await invoke<{ title: string; image: string }>(
				"add_new_anime_scraper",
				{ url },
			);

			const anime = await createAnime({
				title: scraped.title,
				url,
				image: scraped.image,
				eps_to_watch: 0,
				description: "",
				tag: "finished_airing",
			});

			onAdd(anime);
			close();
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="add-anime-modal-backdrop" onClick={() => close()}>
			<div className="add-anime-modal" onClick={(e) => e.stopPropagation()}>
				<h1>- URL -</h1>
				<input
					type="text"
					placeholder="MAL URL..."
					value={url}
					onChange={({ target }) => setUrl(target.value)}
					onKeyDown={(e) => e.key === "Enter" && handleAdd()}
				/>
				<button type="button" onClick={handleAdd} disabled={loading}>
					{loading ? "..." : "Add"}
				</button>
			</div>
		</div>
	);
};

export default AddAnimeModal;
