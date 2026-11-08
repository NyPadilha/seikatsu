import type React from "react";
import { useEffect, useState } from "react";
import AddWorkoutModal from "../components/training/AddWorkoutModal";
import SensCalc from "../components/training/SensCalc";
import TrainingHeader from "../components/training/TrainingHeader";
import TrainingPanel from "../components/training/TrainingPanel";
import WorkoutCard from "../components/training/WorkoutCard";
import { getAllWorkouts } from "../services/db/training";
import type { WorkoutWithExercises } from "../types/ITraining";

const COLUMNS = 5;

const Trainings: React.FC = () => {
	const [workouts, setWorkouts] = useState<WorkoutWithExercises[]>([]);
	const [showAdd, setShowAdd] = useState(false);

	const load = async () => setWorkouts(await getAllWorkouts());
	useEffect(() => {
		load();
	}, []);

	// the info panel fills whatever is left of the last row of cards
	const left = workouts.length % COLUMNS;
	const panelSpan = left === 0 ? COLUMNS : COLUMNS - left;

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
					<TrainingPanel span={panelSpan} />
				</div>

				<SensCalc />
			</div>
		</main>
	);
};

export default Trainings;
