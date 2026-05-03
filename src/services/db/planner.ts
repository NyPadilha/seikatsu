/**
 * Required migration:
 *
 * CREATE TABLE IF NOT EXISTS daily_planner (
 *   id      INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
 *   sleep_start   INTEGER NOT NULL DEFAULT 1380,   -- 23:00
 *   sleep_minutes INTEGER NOT NULL DEFAULT 480,    -- 8 h
 *   fasting_start   INTEGER NOT NULL DEFAULT 1200, -- 20:00
 *   fasting_minutes INTEGER NOT NULL DEFAULT 960   -- 16 h
 * );
 * INSERT OR IGNORE INTO daily_planner (id) VALUES (1);
 *
 * CREATE TABLE IF NOT EXISTS daily_planner_blocks (
 *   id             INTEGER PRIMARY KEY AUTOINCREMENT,
 *   label          TEXT    NOT NULL,
 *   color          TEXT    NOT NULL DEFAULT '#E8B931',
 *   start_minutes  INTEGER NOT NULL,
 *   end_minutes    INTEGER NOT NULL
 * );
 */

import Database, { type QueryResult } from "@tauri-apps/plugin-sql";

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
}

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

export const getPlannerSettings = async (): Promise<PlannerSettings> => {
	const db = await getDb();
	const rows = await db.select<PlannerSettings[]>("SELECT * FROM daily_planner WHERE id = 1");
	return rows[0] ?? { sleep_start: 1380, sleep_minutes: 480, fasting_start: 1200, fasting_minutes: 960 };
};

export const savePlannerSettings = async (s: PlannerSettings): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO daily_planner (id, sleep_start, sleep_minutes, fasting_start, fasting_minutes)
		 VALUES (1, $1, $2, $3, $4)
		 ON CONFLICT(id) DO UPDATE SET
		   sleep_start = excluded.sleep_start,
		   sleep_minutes = excluded.sleep_minutes,
		   fasting_start = excluded.fasting_start,
		   fasting_minutes = excluded.fasting_minutes`,
		[s.sleep_start, s.sleep_minutes, s.fasting_start, s.fasting_minutes],
	);
};

export const getAllPlannerBlocks = async (): Promise<PlannerBlock[]> => {
	const db = await getDb();
	return db.select<PlannerBlock[]>(
		"SELECT * FROM daily_planner_blocks ORDER BY start_minutes ASC",
	);
};

export const createPlannerBlock = async (
	block: Omit<PlannerBlock, "id">,
): Promise<PlannerBlock> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO daily_planner_blocks (label, color, start_minutes, end_minutes)
		 VALUES ($1, $2, $3, $4) RETURNING id`,
		[block.label, block.color, block.start_minutes, block.end_minutes],
	);
	return { ...block, id: Number(res.lastInsertId) };
};

export const deletePlannerBlock = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM daily_planner_blocks WHERE id = $1", [id]);
};
