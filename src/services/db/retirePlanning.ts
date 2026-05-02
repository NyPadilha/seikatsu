import Database from "@tauri-apps/plugin-sql";
import type { PlannerSettings, RetireGoal } from "../../types/IFinance";

let db: Database | null = null;
const initDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};
const getDb = async () => (!db ? initDb() : db);

/* ====================== RETIRE GOALS ====================== */

export const getAllRetireGoals = async (): Promise<RetireGoal[]> => {
	const db = await getDb();
	return db.select<RetireGoal[]>("SELECT * FROM retire_goals ORDER BY id ASC");
};

export const createRetireGoal = async (
	goal: Omit<RetireGoal, "id">,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		"INSERT INTO retire_goals (name, monthly_cost_cents) VALUES ($1, $2)",
		[goal.name, goal.monthly_cost_cents],
	);
};

export const updateRetireGoal = async (
	id: number,
	updates: Partial<Omit<RetireGoal, "id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number)[] = [];
	let idx = 1;

	if (updates.name !== undefined) {
		fields.push(`name = $${idx++}`);
		values.push(updates.name);
	}
	if (updates.monthly_cost_cents !== undefined) {
		fields.push(`monthly_cost_cents = $${idx++}`);
		values.push(updates.monthly_cost_cents);
	}

	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE retire_goals SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteRetireGoal = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM retire_goals WHERE id = $1", [id]);
};

/* ====================== PLANNER SETTINGS ====================== */

export const getPlannerSettings = async (): Promise<PlannerSettings> => {
	const db = await getDb();
	const rows = await db.select<PlannerSettings[]>(
		`SELECT current_monthly_cost_cents,
		        this_year_salary_cents, this_year_min_fixed_cents, this_year_max_fixed_cents,
		        next_year_salary_cents, next_year_min_fixed_cents, next_year_max_fixed_cents
		 FROM planner_settings WHERE id = 1`,
	);
	return (
		rows[0] || {
			current_monthly_cost_cents: 0,
			this_year_salary_cents: 0,
			this_year_min_fixed_cents: 0,
			this_year_max_fixed_cents: 0,
			next_year_salary_cents: 0,
			next_year_min_fixed_cents: 0,
			next_year_max_fixed_cents: 0,
		}
	);
};

export const updatePlannerSettings = async (
	settings: Partial<PlannerSettings>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: number[] = [];
	let idx = 1;

	const cols: (keyof PlannerSettings)[] = [
		"current_monthly_cost_cents",
		"this_year_salary_cents",
		"this_year_min_fixed_cents",
		"this_year_max_fixed_cents",
		"next_year_salary_cents",
		"next_year_min_fixed_cents",
		"next_year_max_fixed_cents",
	];

	for (const col of cols) {
		if (settings[col] !== undefined) {
			fields.push(`${col} = $${idx++}`);
			values.push(settings[col] as number);
		}
	}

	if (fields.length === 0) return;
	await db.execute(
		`UPDATE planner_settings SET ${fields.join(", ")} WHERE id = 1`,
		values,
	);
};
