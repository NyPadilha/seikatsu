import { Menu, Sparkles, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { deleteAnime, updateAnime } from "../../services/db/anime";
import { ALONE_TAGS, type Anime, TOGETHER_TAGS } from "../../types/IAnime";
import TagModal from "./TagModal";

const airsToday = (tag: string): boolean => {
	const today = new Date().getDay();
	return ALONE_TAGS[today] === tag || TOGETHER_TAGS[today] === tag;
};

interface AnimeCardProps {
	anime: Anime;
	// "day" cards sit inside a weekday; "shelf" cards are the finished / new season grids
	variant: "day" | "shelf";
	onDelete: () => void;
	onUpdate: (anime: Anime) => void;
}

const AnimeCard: React.FC<AnimeCardProps> = ({
	anime,
	variant,
	onDelete,
	onUpdate,
}) => {
	const [title, setTitle] = useState<string>(anime.title);
	const [epsToWatch, setEpsToWatch] = useState<number>(anime.eps_to_watch);
	const [description, setDescription] = useState<string>(anime.description);
	const [editingTitle, setEditingTitle] = useState(false);
	const [editingDescription, setEditingDescription] = useState(false);
	const [isTagModalOpen, setIsTagModalOpen] = useState(false);
	const [imageBroken, setImageBroken] = useState(false);

	const current = (patch: Partial<Anime> = {}): Anime => ({
		...anime,
		title,
		eps_to_watch: epsToWatch,
		description,
		...patch,
	});

	const saveDescription = async () => {
		setEditingDescription(false);
		if (description !== anime.description) {
			await updateAnime(anime.id, { description });
			onUpdate(current());
		}
	};

	const saveTitle = async () => {
		setEditingTitle(false);
		if (title !== anime.title) {
			await updateAnime(anime.id, { title });
			onUpdate(current());
		}
	};

	const changeEps = async (delta: 1 | -1) => {
		const next = epsToWatch + delta;
		if (next < 0) return;
		await updateAnime(anime.id, { eps_to_watch: next });
		setEpsToWatch(next);
		onUpdate(current({ eps_to_watch: next }));
	};

	const handleDelete = async () => {
		await deleteAnime(anime.id);
		onDelete();
	};

	// finished shows are binged at your own pace: the description says where
	// you are ("Ep 3", "Movie"), so they get no episode counter or highlight
	const finished = anime.tag === "finished_airing";
	const watching = !finished && epsToWatch > 0;

	return (
		<>
			{isTagModalOpen && (
				<TagModal
					id={anime.id}
					close={() => setIsTagModalOpen(false)}
					newTag={(tag) => onUpdate(current({ tag }))}
				/>
			)}

			<article
				className={`an-card is-${variant}${watching ? " is-watch" : ""}`}
			>
				<a className="an-art" href={anime.url} title={anime.title}>
					{anime.image && !imageBroken ? (
						<img
							src={anime.image}
							alt={anime.title}
							loading="lazy"
							decoding="async"
							onError={() => setImageBroken(true)}
						/>
					) : (
						<Sparkles size={36} className="an-art-fallback" />
					)}
				</a>

				{!finished && (
					<div className="an-chip">
						<button
							type="button"
							onClick={() => changeEps(-1)}
							aria-label="One episode less"
						>
							−
						</button>
						<span>{epsToWatch} eps</span>
						<button
							type="button"
							onClick={() => changeEps(1)}
							aria-label="One episode more"
						>
							+
						</button>
					</div>
				)}

				{anime.kind !== "anime" && (
					<span className={`an-kind${finished ? " is-top" : ""}`}>
						{anime.kind}
					</span>
				)}

				<div className="an-tools">
					<button
						type="button"
						onClick={() => setIsTagModalOpen(true)}
						aria-label="Move to another day"
					>
						<Menu size={12} />
					</button>
					<button type="button" onClick={handleDelete} aria-label="Delete">
						<X size={12} />
					</button>
				</div>

				<div className="an-info">
					{editingTitle ? (
						<input
							type="text"
							className="an-edit"
							value={title}
							onChange={({ target }) => setTitle(target.value)}
							onBlur={saveTitle}
							onKeyDown={({ key }) => key === "Enter" && saveTitle()}
							autoFocus
						/>
					) : (
						<h3 onDoubleClick={() => setEditingTitle(true)}>{title}</h3>
					)}

					{editingDescription ? (
						<input
							type="text"
							className="an-edit"
							value={description}
							onChange={({ target }) => setDescription(target.value)}
							placeholder={finished ? "Ep 3, Movie..." : ""}
							onBlur={saveDescription}
							onKeyDown={({ key }) => key === "Enter" && saveDescription()}
							autoFocus
						/>
					) : (
						<p
							className={`an-desc${finished && !description ? " is-hint" : ""}`}
							onDoubleClick={() => setEditingDescription(true)}
						>
							{description ||
								(finished ? "Double-click to note your episode" : " ")}
						</p>
					)}

					{variant === "day" && (
						<div className="an-meta">
							<span>{watching ? `${epsToWatch} to watch` : "Up to date"}</span>
							{airsToday(anime.tag) && <strong>Airing today</strong>}
						</div>
					)}
				</div>
			</article>
		</>
	);
};

export default AnimeCard;
