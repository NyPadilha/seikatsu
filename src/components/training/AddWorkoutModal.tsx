import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createWorkout } from "../../services/db/training";

interface AddWorkoutModalProps {
	onSave: () => void;
	onClose: () => void;
}

const AddWorkoutModal: React.FC<AddWorkoutModalProps> = ({
	onSave,
	onClose,
}) => {
	const [name, setName] = useState("");
	const [youtubeUrl, setYoutubeUrl] = useState("");
	const [sets, setSets] = useState("3");
	const [rest, setRest] = useState("60");
	const [loading, setLoading] = useState(false);

	const handleSave = async () => {
		if (!name.trim()) return;
		setLoading(true);
		await createWorkout({
			name: name.trim(),
			youtube_url: youtubeUrl.trim() || null,
			sets: Number.parseInt(sets, 10) || 3,
			rest_seconds: Number.parseInt(rest, 10) || 0,
		});
		onSave();
		onClose();
		setLoading(false);
	};

	return (
		<div className="tn-modal-backdrop" onClick={onClose}>
			<div className="tn-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="tn-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2>New Workout</h2>

				<label>
					<span>Name</span>
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Push Day A"
						autoFocus
						onKeyDown={(e) => e.key === "Enter" && handleSave()}
					/>
				</label>

				<label>
					<span>YouTube URL (optional)</span>
					<input
						type="text"
						value={youtubeUrl}
						onChange={(e) => setYoutubeUrl(e.target.value)}
						placeholder="https://youtube.com/..."
					/>
				</label>

				<div className="tn-modal-row">
					<label>
						<span>Sets</span>
						<input
							type="number"
							min={1}
							value={sets}
							onChange={(e) => setSets(e.target.value)}
						/>
					</label>
					<label>
						<span>Rest (seconds)</span>
						<input
							type="number"
							min={0}
							value={rest}
							onChange={(e) => setRest(e.target.value)}
						/>
					</label>
				</div>

				<button
					type="button"
					className="tn-modal-save"
					onClick={handleSave}
					disabled={loading || !name.trim()}
				>
					{loading ? "Saving..." : "Create Workout"}
				</button>
			</div>
		</div>
	);
};

export default AddWorkoutModal;
