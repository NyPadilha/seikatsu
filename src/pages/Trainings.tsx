import { Plus } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import AddWorkoutModal from "../components/training/AddWorkoutModal";
import SensCalc from "../components/training/SensCalc";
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
		<main id="training">
			{showAdd && (
				<AddWorkoutModal onSave={load} onClose={() => setShowAdd(false)} />
			)}

			{/* ── header ── */}
			<div className="tr-header">
				<h1>Training</h1>
				<button
					type="button"
					className="tr-add-btn"
					onClick={() => setShowAdd(true)}
				>
					<Plus size={13} /> New Workout
				</button>
			</div>

			{/* ── sensitivity calc ── */}
			<SensCalc />

			{/* ── workout grid ── */}
			<div className="tr-grid">
				{workouts.length === 0 && (
					<div className="tr-empty">
						No workouts yet. Create your first one!
					</div>
				)}
				{workouts.map((w) => (
					<WorkoutCard key={w.id} workout={w} onUpdate={load} />
				))}
			</div>
		</main>
	);
};

export default Trainings;
