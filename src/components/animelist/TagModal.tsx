import type React from "react";
import { updateAnime } from "../../services/db/anime";
import { WEEKDAYS } from "../../services/dates";
import { ALONE_TAGS, type Tag, TOGETHER_TAGS } from "../../types/IAnime";

const DAYS = WEEKDAYS.map((label, i) => [label, ALONE_TAGS[i], TOGETHER_TAGS[i]] as const);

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
		<div className="an-modal-backdrop" onClick={close}>
			<div className="an-modal is-tags" onClick={(e) => e.stopPropagation()}>
				<div className="an-modal-columns">
					<div>
						<h2>Alone</h2>
						{DAYS.map(([label, alone]) => (
							<button key={alone} type="button" onClick={() => handleUpdate(alone)}>
								{label}
							</button>
						))}
					</div>
					<div>
						<h2>Together</h2>
						{DAYS.map(([label, , together]) => (
							<button
								key={together}
								type="button"
								onClick={() => handleUpdate(together)}
							>
								{label}
							</button>
						))}
					</div>
				</div>
				<button
					type="button"
					className="is-wide"
					onClick={() => handleUpdate("finished_airing")}
				>
					Finished airing
				</button>
				<button
					type="button"
					className="is-wide is-accent"
					onClick={() => handleUpdate("new_season")}
				>
					New season
				</button>
			</div>
		</div>
	);
};

export default TagModal;
