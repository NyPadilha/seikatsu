import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type {
	Exercise,
	SensitivitySettings,
	Workout,
	WorkoutWithExercises,
} from "../../types/ITraining";

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

// ─── workouts ─────────────────────────────────────────────────────────────────

export const getAllWorkouts = async (): Promise<WorkoutWithExercises[]> => {
	const db = await getDb();
	const workouts = await db.select<Workout[]>(
		"SELECT * FROM workouts ORDER BY name ASC",
	);
	const exercises = await db.select<Exercise[]>(
		"SELECT * FROM workout_exercises ORDER BY workout_id ASC, sort_order ASC, id ASC",
	);
	return workouts.map((w) => ({
		...w,
		exercises: exercises.filter((e) => e.workout_id === w.id),
	}));
};

export const createWorkout = async (
	workout: Omit<Workout, "id">,
): Promise<Workout> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO workouts (name, youtube_url, sets, rest_seconds)
         VALUES ($1, $2, $3, $4) RETURNING id`,
		[
			workout.name,
			workout.youtube_url ?? null,
			workout.sets,
			workout.rest_seconds,
		],
	);
	return { ...workout, id: Number(res.lastInsertId) };
};

export const updateWorkout = async (
	id: number,
	updates: Partial<Omit<Workout, "id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number | null)[] = [];
	let idx = 1;
	if (updates.name !== undefined) {
		fields.push(`name = $${idx++}`);
		values.push(updates.name);
	}
	if (updates.youtube_url !== undefined) {
		fields.push(`youtube_url = $${idx++}`);
		values.push(updates.youtube_url);
	}
	if (updates.sets !== undefined) {
		fields.push(`sets = $${idx++}`);
		values.push(updates.sets);
	}
	if (updates.rest_seconds !== undefined) {
		fields.push(`rest_seconds = $${idx++}`);
		values.push(updates.rest_seconds);
	}
	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE workouts SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteWorkout = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM workouts WHERE id = $1", [id]);
};

// ─── exercises ────────────────────────────────────────────────────────────────

export const createExercise = async (
	exercise: Omit<Exercise, "id">,
): Promise<Exercise> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO workout_exercises (workout_id, name, type, value, sort_order)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
		[
			exercise.workout_id,
			exercise.name,
			exercise.type,
			exercise.value ?? null,
			exercise.sort_order,
		],
	);
	return { ...exercise, id: Number(res.lastInsertId) };
};

export const updateExercise = async (
	id: number,
	updates: Partial<Omit<Exercise, "id" | "workout_id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number | null)[] = [];
	let idx = 1;
	if (updates.name !== undefined) {
		fields.push(`name = $${idx++}`);
		values.push(updates.name);
	}
	if (updates.type !== undefined) {
		fields.push(`type = $${idx++}`);
		values.push(updates.type);
	}
	if (updates.value !== undefined) {
		fields.push(`value = $${idx++}`);
		values.push(updates.value);
	}
	if (updates.sort_order !== undefined) {
		fields.push(`sort_order = $${idx++}`);
		values.push(updates.sort_order);
	}
	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE workout_exercises SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteExercise = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM workout_exercises WHERE id = $1", [id]);
};

// ─── sensitivity ──────────────────────────────────────────────────────────────

export const getSensitivity = async (): Promise<SensitivitySettings> => {
	const db = await getDb();
	const rows = await db.select<SensitivitySettings[]>(
		"SELECT valorant_sens, dpi FROM sensitivity_settings WHERE id = 1",
	);
	return rows[0] ?? { valorant_sens: 0.4, dpi: 800 };
};

export const saveSensitivity = async (
	s: SensitivitySettings,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO sensitivity_settings (id, valorant_sens, dpi) VALUES (1, $1, $2)
         ON CONFLICT(id) DO UPDATE SET valorant_sens = excluded.valorant_sens, dpi = excluded.dpi`,
		[s.valorant_sens, s.dpi],
	);
};
