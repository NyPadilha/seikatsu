import { ChevronDown, ChevronUp, Menu, X } from "lucide-react";
import { useState } from "react";
import { deleteAnime, updateAnime } from "../../services/db/anime";
import type { Anime } from "../../types/IAnime";
import TagModal from "./TagModal";
import "../../App.scss";

interface AnimeCardProps {
	anime: Anime;
	onDelete: () => void;
	onUpdate: (anime: Anime) => void;
}

const AnimeCard: React.FC<AnimeCardProps> = ({ anime, onDelete, onUpdate }) => {
	const [id] = useState<number>(anime.id);
	const [title, setTitle] = useState<string>(anime.title);
	const [url] = useState<string>(anime.url);
	const [image] = useState<string>(anime.image);
	const [epsToWatch, setEpsToWatch] = useState<number>(anime.eps_to_watch);
	const [description, setDescription] = useState<string>(anime.description);
	const [editingTitle, setEditingTitle] = useState<number | null>(null);
	const [isTagModalOpen, setIsTagModalOpen] = useState<boolean>(false);
	const [editingDescription, setEditingDescription] = useState<number | null>(
		null,
	);

	const handleDCDesc = () => {
		setEditingDescription(id);
		setDescription(description);
	};

	const handleBlurDesc = async () => {
		setEditingDescription(null);
		if (description !== anime.description) {
			await updateAnime(id, { description });
			const a = {
				id,
				title,
				url,
				image,
				eps_to_watch: epsToWatch,
				description,
				tag: anime.tag,
			};
			onUpdate(a);
		}
	};

	const handleDCTitle = () => {
		setEditingTitle(id);
		setTitle(title);
	};

	const handleBlurTitle = async () => {
		setEditingTitle(null);
		if (title !== anime.title) {
			await updateAnime(id, { title });
			const a = {
				id,
				title,
				url,
				image,
				eps_to_watch: epsToWatch,
				description,
				tag: anime.tag,
			};
			onUpdate(a);
		}
	};

	const handleEpsToWatch = async (str: string) => {
		if (str === "up") {
			await updateAnime(id, { eps_to_watch: epsToWatch + 1 });

			const a = {
				id,
				title,
				url,
				image,
				eps_to_watch: epsToWatch + 1,
				description,
				tag: anime.tag,
			};
			setEpsToWatch(epsToWatch + 1);
			onUpdate(a);
		} else if (str === "down" && epsToWatch >= 1) {
			await updateAnime(id, { eps_to_watch: epsToWatch - 1 });

			const a = {
				id,
				title,
				url,
				image,
				eps_to_watch: epsToWatch - 1,
				description,
				tag: anime.tag,
			};
			setEpsToWatch(epsToWatch - 1);
			onUpdate(a);
		}
	};

	const handleDelete = async () => {
		await deleteAnime(id);
		onDelete();
	};

	return (
		<div className={epsToWatch > 0 ? "card to-watch" : "card watched"}>
			{isTagModalOpen && (
				<TagModal
					id={id}
					close={() => setIsTagModalOpen(false)}
					newTag={(tag) => {
						const anime = {
							id,
							title,
							url,
							image,
							eps_to_watch: epsToWatch,
							description,
							tag,
						};
						onUpdate(anime);
					}}
				/>
			)}
			<div className="card-top">
				{editingDescription === id ? (
					<input
						type="text"
						value={description}
						onChange={({ target }) => setDescription(target.value)}
						onBlur={() => handleBlurDesc()}
						onKeyDown={({ key }) => key === "Enter" && handleBlurDesc()}
						autoFocus
					/>
				) : (
					<p className="desc" onDoubleClick={() => handleDCDesc()}>
						{description.length > 0 ? description : " "}
					</p>
				)}
				<p className="eps-to-watch">{epsToWatch}</p>
				<div className="arrows">
					<button
						type="button"
						className="up"
						onClick={() => handleEpsToWatch("up")}
					>
						<ChevronUp size={8} />
					</button>
					<button type="button" onClick={() => handleEpsToWatch("down")}>
						<ChevronDown size={8} />
					</button>
				</div>
				<button
					type="button"
					onClick={() => setIsTagModalOpen(!isTagModalOpen)}
					className="tag-btn"
				>
					<Menu size={14} />
				</button>
				<button type="button" onClick={() => handleDelete()} className="x-btn">
					<X size={16} />
				</button>
			</div>
			<a href={url}>
				<img src={image} alt={title} />
			</a>
			{editingTitle === id ? (
				<input
					type="text"
					value={title}
					onChange={({ target }) => setTitle(target.value)}
					onBlur={() => handleBlurTitle()}
					onKeyDown={({ key }) => key === "Enter" && handleBlurTitle()}
					autoFocus
				/>
			) : (
				<h3 onDoubleClick={() => handleDCTitle()}>{title}</h3>
			)}
		</div>
	);
};

export default AnimeCard;
