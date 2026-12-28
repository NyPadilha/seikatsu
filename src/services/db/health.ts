import { getDb } from "./connection";
import type { BodyMetric } from "../../types/IHealth";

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
