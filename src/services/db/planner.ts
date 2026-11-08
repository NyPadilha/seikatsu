/**
 * Tables (migrations 10 and 12):
 *   daily_planner_modes  — one row per mode ('weekday' | 'weekend') with sleep & fasting
 *   daily_planner_blocks — activities, each tagged with the mode it belongs to
 */

import Database, { type QueryResult } from "@tauri-apps/plugin-sql";

export type PlannerMode = "weekday" | "weekend";

export interface PlannerSettings {
	sleep_start: number;
	sleep_minutes: number;
	fasting_start: number;
	fasting_minutes: number;
}

export interface PlannerBlock {
	id: number;
	label: string;
	color: string;
	start_minutes: number;
	end_minutes: number;
	mode: PlannerMode;
}

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

export const getPlannerSettings = async (
	mode: PlannerMode,
): Promise<PlannerSettings> => {
	const db = await getDb();
	const rows = await db.select<PlannerSettings[]>(
		"SELECT sleep_start, sleep_minutes, fasting_start, fasting_minutes FROM daily_planner_modes WHERE mode = $1",
		[mode],
	);
	return rows[0] ?? { sleep_start: 1380, sleep_minutes: 480, fasting_start: 1200, fasting_minutes: 960 };
};

export const savePlannerSettings = async (
	mode: PlannerMode,
	s: PlannerSettings,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO daily_planner_modes (mode, sleep_start, sleep_minutes, fasting_start, fasting_minutes)
		 VALUES ($1, $2, $3, $4, $5)
		 ON CONFLICT(mode) DO UPDATE SET
		   sleep_start = excluded.sleep_start,
		   sleep_minutes = excluded.sleep_minutes,
		   fasting_start = excluded.fasting_start,
		   fasting_minutes = excluded.fasting_minutes`,
		[mode, s.sleep_start, s.sleep_minutes, s.fasting_start, s.fasting_minutes],
	);
};

export const getAllPlannerBlocks = async (
	mode: PlannerMode,
): Promise<PlannerBlock[]> => {
	const db = await getDb();
	return db.select<PlannerBlock[]>(
		"SELECT * FROM daily_planner_blocks WHERE mode = $1 ORDER BY start_minutes ASC",
		[mode],
	);
};

export const createPlannerBlock = async (
	block: Omit<PlannerBlock, "id">,
): Promise<PlannerBlock> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO daily_planner_blocks (label, color, start_minutes, end_minutes, mode)
		 VALUES ($1, $2, $3, $4, $5) RETURNING id`,
		[block.label, block.color, block.start_minutes, block.end_minutes, block.mode],
	);
	return { ...block, id: Number(res.lastInsertId) };
};

export const deletePlannerBlock = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM daily_planner_blocks WHERE id = $1", [id]);
};
