import Database from "@tauri-apps/plugin-sql";
import type { BioAgeLog, BodyMetric } from "../../types/IHealth";

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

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
         (date, wh_ratio, sit_reach_cm, reaction_ms, one_leg_sec, push_ups, estimated_age)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT(date) DO UPDATE SET
             wh_ratio = excluded.wh_ratio,
             sit_reach_cm = excluded.sit_reach_cm,
             reaction_ms = excluded.reaction_ms,
             one_leg_sec = excluded.one_leg_sec,
             push_ups = excluded.push_ups,
             estimated_age = excluded.estimated_age`,
		[
			log.date,
			log.wh_ratio,
			log.sit_reach_cm,
			log.reaction_ms,
			log.one_leg_sec,
			log.push_ups,
			log.estimated_age,
		],
	);
};

export const deleteBioAgeLog = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM bioage_logs WHERE id = $1", [id]);
};
