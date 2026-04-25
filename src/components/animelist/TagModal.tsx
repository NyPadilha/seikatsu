/** biome-ignore-all lint/a11y/noStaticElementInteractions: <explanation> */
/** biome-ignore-all lint/a11y/useKeyWithClickEvents: <explanation> */
import { updateAnime } from "../../services/db/anime";
import type { Tag } from "../../types/IAnime";
import "../../App.scss";

interface TagModalProps {
	id: number;
	close: () => void;
	newTag: (tag: Tag) => void;
}

const TagModal: React.FC<TagModalProps> = ({ id, close, newTag }) => {
	const handleUpdate = async (tag: Tag) => {
		await updateAnime(id, { tag });
		newTag(tag);
		close();
	};

	return (
		<div className="tag-modal-backdrop" onClick={() => close()}>
			<div className="tag-modal" onClick={(e) => e.stopPropagation()}>
				<section>
					<div>
						<h1>- Alone -</h1>
						<button type="button" onClick={() => handleUpdate("sunday")}>
							Sunday
						</button>
						<button type="button" onClick={() => handleUpdate("monday")}>
							Monday
						</button>
						<button type="button" onClick={() => handleUpdate("tuesday")}>
							Tuesday
						</button>
						<button type="button" onClick={() => handleUpdate("wednesday")}>
							Wednesday
						</button>
						<button type="button" onClick={() => handleUpdate("thursday")}>
							Thursday
						</button>
						<button type="button" onClick={() => handleUpdate("friday")}>
							Friday
						</button>
						<button type="button" onClick={() => handleUpdate("saturday")}>
							Saturday
						</button>
					</div>
					<div>
						<h1>- Together -</h1>
						<button type="button" onClick={() => handleUpdate("sun")}>
							Sunday
						</button>
						<button type="button" onClick={() => handleUpdate("mon")}>
							Monday
						</button>
						<button type="button" onClick={() => handleUpdate("tue")}>
							Tuesday
						</button>
						<button type="button" onClick={() => handleUpdate("wed")}>
							Wednesday
						</button>
						<button type="button" onClick={() => handleUpdate("thu")}>
							Thursday
						</button>
						<button type="button" onClick={() => handleUpdate("fri")}>
							Friday
						</button>
						<button type="button" onClick={() => handleUpdate("sat")}>
							Saturday
						</button>
					</div>
				</section>
				<button
					type="button"
					onClick={() => handleUpdate("finished_airing")}
					className="finished-airing"
				>
					Finished Airing
				</button>
				<button
					type="button"
					onClick={() => handleUpdate("new_season")}
					className="new-season"
				>
					New Season
				</button>
			</div>
		</div>
	);
};

export default TagModal;
