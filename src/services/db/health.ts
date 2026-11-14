import { getDb } from "./connection";
import type { BioAgeLog, BodyMetric, Medication } from "../../types/IHealth";

// ─── body metrics ─────────────────────────────────────────────────────────────

export const getAllBodyMetrics = async (): Promise<BodyMetric[]> => {
	const db = await getDb();
	return db.select<BodyMetric[]>(
		"SELECT * FROM body_metrics ORDER BY date DESC",
	);
};

export const upsertBodyMetric = async (
	metric: Omit<BodyMetric, "id">,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO body_metrics (date, weight_kg, height_cm, waist_cm, bmi)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT(date) DO UPDATE SET
             weight_kg = excluded.weight_kg,
             height_cm = excluded.height_cm,
             waist_cm = excluded.waist_cm,
             bmi = excluded.bmi`,
		[
			metric.date,
			metric.weight_kg,
			metric.height_cm,
			metric.waist_cm,
			metric.bmi,
		],
	);
};

export const deleteBodyMetric = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM body_metrics WHERE id = $1", [id]);
};

// ─── bioage ───────────────────────────────────────────────────────────────────

export const getAllBioAgeLogs = async (): Promise<BioAgeLog[]> => {
	const db = await getDb();
	return db.select<BioAgeLog[]>("SELECT * FROM bioage_logs ORDER BY date DESC");
};

export const upsertBioAgeLog = async (
	log: Omit<BioAgeLog, "id">,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO bioage_logs
         (date, wh_ratio, sit_reach_cm, reaction_ms, push_ups, estimated_age)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT(date) DO UPDATE SET
             wh_ratio = excluded.wh_ratio,
             sit_reach_cm = excluded.sit_reach_cm,
             reaction_ms = excluded.reaction_ms,
             push_ups = excluded.push_ups,
             estimated_age = excluded.estimated_age`,
		[
			log.date,
			log.wh_ratio,
			log.sit_reach_cm,
			log.reaction_ms,
			log.push_ups,
			log.estimated_age,
		],
	);
};

export const deleteBioAgeLog = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM bioage_logs WHERE id = $1", [id]);
};

// ─── medications & supplements ─────────────────────────────────────────────────

export const getAllMedications = async (): Promise<Medication[]> => {
	const db = await getDb();
	return db.select<Medication[]>(
		"SELECT * FROM medications ORDER BY active DESC, time IS NULL, time ASC, name ASC",
	);
};

export const createMedication = async (
	med: Omit<Medication, "id" | "active">,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO medications (name, dose, time, frequency, day_of_week)
         VALUES ($1, $2, $3, $4, $5)`,
		[med.name, med.dose, med.time, med.frequency, med.day_of_week],
	);
};

export const setMedicationActive = async (
	id: number,
	active: boolean,
): Promise<void> => {
	const db = await getDb();
	await db.execute("UPDATE medications SET active = $1 WHERE id = $2", [
		active ? 1 : 0,
		id,
	]);
};

export const deleteMedication = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM medications WHERE id = $1", [id]);
};
