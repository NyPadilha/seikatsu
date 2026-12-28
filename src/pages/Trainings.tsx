import type React from "react";
import { useEffect, useState } from "react";
import AddWorkoutModal from "../components/training/AddWorkoutModal";
import TrainingHeader from "../components/training/TrainingHeader";
import WorkoutCard from "../components/training/WorkoutCard";
import { getAllWorkouts } from "../services/db/training";
import type { WorkoutWithExercises } from "../types/ITraining";

const Trainings: React.FC = () => {
	const [workouts, setWorkouts] = useState<WorkoutWithExercises[]>([]);
	const [showAdd, setShowAdd] = useState(false);

	const load = async () => setWorkouts(await getAllWorkouts());
	useEffect(() => {
		load();
	}, []);

	return (
		<main id="training-v2">
			{showAdd && (
				<AddWorkoutModal onSave={load} onClose={() => setShowAdd(false)} />
			)}

			<TrainingHeader onNew={() => setShowAdd(true)} />

			<div className="tn-content">
				<div className="tn-grid">
					{workouts.map((w) => (
						<WorkoutCard key={w.id} workout={w} onUpdate={load} />
					))}
				</div>
			</div>
		</main>
	);
};

export default Trainings;
