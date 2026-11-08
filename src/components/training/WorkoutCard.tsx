import type React from "react";
import { useState } from "react";
import {
	deleteExercise,
	deleteWorkout,
	updateExercise,
	updateWorkout,
} from "../../services/db/training";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import type {
	Exercise,
	ExerciseType,
	WorkoutWithExercises,
} from "../../types/ITraining";
import AddExerciseModal from "./AddExerciseModal";

const TYPE_CLASS: Record<ExerciseType, string> = {
	Reps: "reps",
	"Reps/Side": "side",
	Sec: "sec",
	Fatigue: "fatigue",
};

const TYPE_SUFFIX: Record<ExerciseType, string> = {
	Reps: "reps",
	"Reps/Side": "reps/side",
	Sec: "sec",
	Fatigue: "to failure",
};

const formatRest = (secs: number) => {
	if (secs === 0) return "No rest";
	if (secs < 60) return `${secs}s rest`;
	return `${Math.floor(secs / 60)}m${secs % 60 > 0 ? `${secs % 60}s` : ""} rest`;
};

interface WorkoutCardProps {
	workout: WorkoutWithExercises;
	onUpdate: () => void;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, onUpdate }) => {
	const theme = useTheme();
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
		const parsed = Number.parseInt(newVal, 10);
		await updateExercise(ex.id, {
			value: Number.isNaN(parsed) ? null : parsed,
		});
		onUpdate();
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

			<section className="tn-card">
				<div className="tn-card-body">
					<div className="tn-card-head">
						<div className="tn-card-title">
							{editingName ? (
								<input
									className="tn-name-input"
									value={nameDraft}
									onChange={(e) => setNameDraft(e.target.value)}
									onBlur={handleNameSave}
									onKeyDown={(e) => {
										if (e.key === "Enter") handleNameSave();
										if (e.key === "Escape") {
											setNameDraft(workout.name);
											setEditingName(false);
										}
									}}
									autoFocus
								/>
							) : (
								<h2
									title="Click to rename"
									onClick={() => {
										setNameDraft(workout.name);
										setEditingName(true);
									}}
								>
									{workout.name}
								</h2>
							)}
							<div className="tn-meta">
								<span>{workout.sets} sets</span>
								<span className="is-rest">{formatRest(workout.rest_seconds)}</span>
							</div>
						</div>

						<div className="tn-actions">
							{workout.youtube_url && (
								<a
									href={workout.youtube_url}
									target="_blank"
									rel="noreferrer"
									className="tn-icon-btn is-play"
									title="Watch on YouTube"
								>
									<img src={themeAsset(theme, "training-play")} alt="Watch" />
								</a>
							)}
							<button
								type="button"
								className="tn-icon-btn"
								onClick={handleDeleteWorkout}
								aria-label={`Delete ${workout.name}`}
							>
								<img src={themeAsset(theme, "training-trash")} alt="" />
							</button>
						</div>
					</div>

					<div className="tn-exercises">
						{workout.exercises.length === 0 && (
							<p className="tn-no-exercises">No exercises yet.</p>
						)}
						{workout.exercises.map((ex) => (
							<div key={ex.id} className="tn-exercise">
								<div className="tn-ex-left">
									<span className={`tn-type is-${TYPE_CLASS[ex.type]}`}>
										{ex.type}
									</span>
									<span className="tn-ex-name">{ex.name}</span>
								</div>
								<div className="tn-ex-right">
									{ex.type === "Fatigue" ? (
										<span className="tn-failure">{TYPE_SUFFIX.Fatigue}</span>
									) : (
										<>
											<input
												type="number"
												className="tn-value"
												defaultValue={ex.value ?? ""}
												style={{ width: `${String(ex.value ?? "").length || 1}ch` }}
												min={1}
												onInput={(e) => {
													const el = e.currentTarget;
													el.style.width = `${el.value.length || 1}ch`;
												}}
												onBlur={(e) =>
													handleUpdateExerciseValue(ex, e.target.value)
												}
												onKeyDown={(e) => {
													if (e.key === "Enter")
														(e.target as HTMLInputElement).blur();
												}}
											/>
											<span className="tn-suffix">{TYPE_SUFFIX[ex.type]}</span>
										</>
									)}
									<button
										type="button"
										className="tn-ex-delete"
										onClick={() => handleDeleteExercise(ex.id)}
										aria-label={`Delete ${ex.name}`}
									>
										<img src={themeAsset(theme, "close")} alt="" />
									</button>
								</div>
							</div>
						))}
					</div>
				</div>

				<button
					type="button"
					className="tn-add-ex"
					onClick={() => setShowAddExercise(true)}
				>
					<img src={themeAsset(theme, "goals-plus")} alt="" />
					Add Exercise
				</button>
			</section>
		</>
	);
};

export default WorkoutCard;
