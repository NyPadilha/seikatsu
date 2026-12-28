/** biome-ignore-all lint/a11y/noStaticElementInteractions: backdrop click closes the modal */
/** biome-ignore-all lint/a11y/useKeyWithClickEvents: backdrop click closes the modal */
import { Clapperboard, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createMedia } from "../../services/db/anime";
import { WEEKDAYS } from "../../services/dates";
import { ALONE_TAGS, type Anime } from "../../types/IAnime";

type Mode = "weekly" | "finished" | "movie";

interface AddMediaModalProps {
	onAdd: (media: Anime) => void;
	close: () => void;
}

// series and movies: no MyAnimeList page to scrape, so everything is typed in
const AddMediaModal: React.FC<AddMediaModalProps> = ({ onAdd, close }) => {
	const [title, setTitle] = useState("");
	const [mode, setMode] = useState<Mode>("weekly");
	const [day, setDay] = useState<string>(ALONE_TAGS[new Date().getDay()]);
	const [eps, setEps] = useState("1");
	const [note, setNote] = useState("");
	const [image, setImage] = useState("");
	const [url, setUrl] = useState("");
	const [saving, setSaving] = useState(false);

	const handleSave = async () => {
		if (!title.trim() || saving) return;
		setSaving(true);
		try {
			const media = await createMedia({
				title: title.trim(),
				url: url.trim(),
				image: image.trim(),
				// only weekly series count episodes; the others keep a note instead
				eps_to_watch:
					mode === "weekly" ? Math.max(0, Number.parseInt(eps, 10) || 0) : 0,
				description:
					mode === "movie" ? "Movie" : mode === "finished" ? note.trim() : "",
				tag: mode === "weekly" ? day : "finished_airing",
				kind: mode === "movie" ? "movie" : "series",
			});
			onAdd(media);
			close();
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="an-modal-backdrop" onClick={close}>
			<div className="an-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="an-modal-close" onClick={close}>
					<X size={14} />
				</button>
				<h2 className="an-modal-title">
					<Clapperboard size={15} />
					Add Series / Movie
				</h2>

				<label>
					<span>Title</span>
					<input
						type="text"
						placeholder="e.g. Breaking Bad"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleSave()}
						autoFocus
					/>
				</label>

				<label>
					<span>Type</span>
					<select
						value={mode}
						onChange={(e) => setMode(e.target.value as Mode)}
					>
						<option value="weekly">Series — 1 ep per week</option>
						<option value="finished">Series — finished, binge it</option>
						<option value="movie">Movie</option>
					</select>
				</label>

				{mode === "weekly" && (
					<label>
						<span>Airs on</span>
						<select value={day} onChange={(e) => setDay(e.target.value)}>
							{WEEKDAYS.map((name, i) => (
								<option key={name} value={ALONE_TAGS[i]}>
									{name}
								</option>
							))}
						</select>
					</label>
				)}

				{mode === "finished" && (
					<label>
						<span>Episode you're on (optional)</span>
						<input
							type="text"
							placeholder="e.g. Ep 1"
							value={note}
							onChange={(e) => setNote(e.target.value)}
						/>
					</label>
				)}

				{mode === "weekly" && (
				<label>
				<span>Episodes to watch</span>
						<input
							type="number"
							min="0"
							value={eps}
							onChange={(e) => setEps(e.target.value)}
						/>
					</label>
				)}

				<label>
					<span>Cover image URL (optional)</span>
					<input
						type="text"
						placeholder="https://…"
						value={image}
						onChange={(e) => setImage(e.target.value)}
					/>
				</label>

				<label>
					<span>Link (optional)</span>
					<input
						type="text"
						placeholder="IMDb, streaming page…"
						value={url}
						onChange={(e) => setUrl(e.target.value)}
					/>
				</label>

				<button
					type="button"
					className="an-modal-save"
					onClick={handleSave}
					disabled={!title.trim() || saving}
				>
					Add to Watchlist
				</button>
			</div>
		</div>
	);
};

export default AddMediaModal;
