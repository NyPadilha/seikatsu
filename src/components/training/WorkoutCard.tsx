import { PlayCircle, Plus, Trash2, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import {
	deleteExercise,
	deleteWorkout,
	updateExercise,
	updateWorkout,
} from "../../services/db/training";
import type {
	Exercise,
	ExerciseType,
	WorkoutWithExercises,
} from "../../types/ITraining";
import AddExerciseModal from "./AddExerciseModal";

const TYPE_COLORS: Record<ExerciseType, string> = {
	Reps: "#3b82f6",
	"Reps/Side": "#a855f7",
	Sec: "#f97316",
	Fatigue: "#ef4444",
};

const TYPE_SUFFIX: Record<ExerciseType, string> = {
	Reps: "reps",
	"Reps/Side": "reps/side",
	Sec: "sec",
	Fatigue: "to failure",
};

interface WorkoutCardProps {
	workout: WorkoutWithExercises;
	onUpdate: () => void;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, onUpdate }) => {
	const [showAddExercise, setShowAddExercise] = useState(false);
	const [editingName, setEditingName] = useState(false);
	const [nameDraft, setNameDraft] = useState(workout.name);

	const handleDeleteWorkout = async () => {
		await deleteWorkout(workout.id);
		onUpdate();
	};

	const handleDeleteExercise = async (id: number) => {
		await deleteExercise(id);
		onUpdate();
	};

	const handleNameSave = async () => {
		setEditingName(false);
		if (nameDraft.trim() && nameDraft !== workout.name) {
			await updateWorkout(workout.id, { name: nameDraft.trim() });
			onUpdate();
		}
	};

	const handleUpdateExerciseValue = async (ex: Exercise, newVal: string) => {
		const parsed = Number.parseInt(newVal);
		await updateExercise(ex.id, {
			value: Number.isNaN(parsed) ? null : parsed,
		});
		onUpdate();
	};

	const formatRest = (secs: number) => {
		if (secs === 0) return "No rest";
		if (secs < 60) return `${secs}s rest`;
		return `${Math.floor(secs / 60)}m${secs % 60 > 0 ? `${secs % 60}s` : ""} rest`;
	};

	return (
		<>
			{showAddExercise && (
				<AddExerciseModal
					workoutId={workout.id}
					currentCount={workout.exercises.length}
					onSave={onUpdate}
					onClose={() => setShowAddExercise(false)}
				/>
			)}

			<div className="tr-card">
				{/* card header */}
				<div className="tr-card-header">
					<div className="tr-card-title-row">
						{editingName ? (
							<input
								className="tr-name-input"
								value={nameDraft}
								onChange={(e) => setNameDraft(e.target.value)}
								onBlur={handleNameSave}
								onKeyDown={(e) => {
									if (e.key === "Enter") handleNameSave();
								}}
								autoFocus
							/>
						) : (
							<h3 className="tr-card-name" onClick={() => setEditingName(true)}>
								{workout.name}
							</h3>
						)}
						<div className="tr-card-actions">
							{workout.youtube_url && (
								<a
									href={workout.youtube_url}
									target="_blank"
									rel="noreferrer"
									className="tr-youtube-btn"
									title="Watch on YouTube"
								>
									<PlayCircle size={14} />
								</a>
							)}
							<button
								type="button"
								className="tr-delete-btn"
								onClick={handleDeleteWorkout}
							>
								<Trash2 size={13} />
							</button>
						</div>
					</div>

					<div className="tr-card-meta">
						<span className="tr-sets-badge">{workout.sets} sets</span>
						<span className="tr-rest-badge">
							{formatRest(workout.rest_seconds)}
						</span>
					</div>
				</div>

				{/* exercises */}
				<div className="tr-exercises">
					{workout.exercises.length === 0 && (
						<p className="tr-no-exercises">No exercises yet.</p>
					)}
					{workout.exercises.map((ex) => (
						<div key={ex.id} className="tr-exercise-row">
							<span
								className="tr-type-badge"
								style={{
									backgroundColor: `${TYPE_COLORS[ex.type]}22`,
									color: TYPE_COLORS[ex.type],
								}}
							>
								{ex.type}
							</span>
							<span className="tr-ex-name">{ex.name}</span>
							<span className="tr-ex-value">
								{ex.type === "Fatigue" ? (
									<span className="tr-fatigue">to failure</span>
								) : (
									<input
										type="number"
										className="tr-value-input"
										defaultValue={ex.value ?? ""}
										onBlur={(e) =>
											handleUpdateExerciseValue(ex, e.target.value)
										}
										onKeyDown={(e) => {
											if (e.key === "Enter")
												(e.target as HTMLInputElement).blur();
										}}
										min={1}
									/>
								)}
								{ex.type !== "Fatigue" && (
									<span className="tr-suffix">{TYPE_SUFFIX[ex.type]}</span>
								)}
							</span>
							<button
								type="button"
								className="tr-ex-delete"
								onClick={() => handleDeleteExercise(ex.id)}
							>
								<X size={11} />
							</button>
						</div>
					))}
				</div>

				{/* add exercise button */}
				<button
					type="button"
					className="tr-add-exercise-btn"
					onClick={() => setShowAddExercise(true)}
				>
					<Plus size={12} /> Add Exercise
				</button>
			</div>
		</>
	);
};

export default WorkoutCard;
