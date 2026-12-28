import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createExercise } from "../../services/db/training";
import type { ExerciseType } from "../../types/ITraining";

const EXERCISE_TYPES: ExerciseType[] = ["Reps", "Reps/Side", "Sec", "Fatigue"];

interface AddExerciseModalProps {
	workoutId: number;
	currentCount: number;
	onSave: () => void;
	onClose: () => void;
}

const AddExerciseModal: React.FC<AddExerciseModalProps> = ({
	workoutId,
	currentCount,
	onSave,
	onClose,
}) => {
	const [name, setName] = useState("");
	const [type, setType] = useState<ExerciseType>("Reps");
	const [value, setValue] = useState("10");

	const handleSave = async () => {
		if (!name.trim()) return;
		await createExercise({
			workout_id: workoutId,
			name: name.trim(),
			type,
			value: type === "Fatigue" ? null : Number.parseInt(value, 10) || null,
			sort_order: currentCount,
		});
		onSave();
		onClose();
	};

	return (
		<div className="tn-modal-backdrop" onClick={onClose}>
			<div className="tn-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="tn-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2>Add Exercise</h2>

				<label>
					<span>Exercise Name</span>
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Push-ups"
						autoFocus
						onKeyDown={(e) => e.key === "Enter" && handleSave()}
					/>
				</label>

				<div className="tn-modal-row">
					<label>
						<span>Type</span>
						<select
							value={type}
							onChange={(e) => setType(e.target.value as ExerciseType)}
						>
							{EXERCISE_TYPES.map((t) => (
								<option key={t} value={t}>
									{t}
								</option>
							))}
						</select>
					</label>
					{type !== "Fatigue" && (
						<label>
							<span>Value</span>
							<input
								type="number"
								min={1}
								value={value}
								onChange={(e) => setValue(e.target.value)}
							/>
						</label>
					)}
				</div>

				<button
					type="button"
					className="tn-modal-save"
					onClick={handleSave}
					disabled={!name.trim()}
				>
					Add Exercise
				</button>
			</div>
		</div>
	);
};

export default AddExerciseModal;
