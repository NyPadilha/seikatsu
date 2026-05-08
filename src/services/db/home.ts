import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type { Habit, HabitLog, HabitWithLog, Skill } from "../../types/IHome";
import { getTursoClient, initTursoHabits, isTursoConfigured, toRows } from "./turso";

// ─── local SQLite (skills only) ──────────────────────────────────────────────

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

// ─── week helper ─────────────────────────────────────────────────────────────

const weekStart = (dateStr: string): string => {
	const d = new Date(dateStr + "T12:00:00");
	d.setDate(d.getDate() - d.getDay());
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// ─── habits (Turso) ──────────────────────────────────────────────────────────

export const getAllHabits = async (): Promise<Habit[]> => {
	if (!isTursoConfigured()) return [];
	const client = getTursoClient();
	const res = await client.execute(
		"SELECT * FROM habits ORDER BY CASE WHEN frequency='daily' THEN 0 ELSE 1 END, sort_order ASC, id ASC",
	);
	return toRows<Habit>(res);
};

export const createHabit = async (habit: Omit<Habit, "id">): Promise<Habit> => {
	const client = getTursoClient();
	const res = await client.execute({
		sql: "INSERT INTO habits (name, icon, frequency, target_count, unit, sort_order) VALUES (?,?,?,?,?,?)",
		args: [habit.name, habit.icon, habit.frequency, habit.target_count, habit.unit ?? null, habit.sort_order],
	});
	return { ...habit, id: Number(res.lastInsertRowid) };
};

export const updateHabit = async (
	id: number,
	updates: Partial<Omit<Habit, "id">>,
): Promise<void> => {
	const client = getTursoClient();
	const fields: string[] = [];
	const args: (string | number | null)[] = [];
	if (updates.name         !== undefined) { fields.push("name = ?");         args.push(updates.name); }
	if (updates.icon         !== undefined) { fields.push("icon = ?");         args.push(updates.icon); }
	if (updates.target_count !== undefined) { fields.push("target_count = ?"); args.push(updates.target_count); }
	if (updates.unit         !== undefined) { fields.push("unit = ?");         args.push(updates.unit); }
	if (updates.sort_order   !== undefined) { fields.push("sort_order = ?");   args.push(updates.sort_order); }
	if (updates.frequency    !== undefined) { fields.push("frequency = ?");    args.push(updates.frequency); }
	if (fields.length === 0) return;
	args.push(id);
	await client.execute({ sql: `UPDATE habits SET ${fields.join(", ")} WHERE id = ?`, args });
};

export const deleteHabit = async (id: number): Promise<void> => {
	const client = getTursoClient();
	await client.execute({ sql: "DELETE FROM habits WHERE id = ?", args: [id] });
};

// ─── habit logs (Turso) ──────────────────────────────────────────────────────

export const logHabit = async (
	habit_id: number,
	date: string,
	count: number,
): Promise<void> => {
	const client = getTursoClient();
	if (count <= 0) {
		await client.execute({
			sql: "DELETE FROM habit_logs WHERE habit_id = ? AND date = ?",
			args: [habit_id, date],
		});
	} else {
		await client.execute({
			sql: "INSERT INTO habit_logs (habit_id, date, count) VALUES (?,?,?) ON CONFLICT(habit_id,date) DO UPDATE SET count=excluded.count",
			args: [habit_id, date, count],
		});
	}
};

export const getHabitsWithLogs = async (
	today: string,
): Promise<HabitWithLog[]> => {
	if (!isTursoConfigured()) return [];
	const client = getTursoClient();

	const [habitsRes, logsRes] = await Promise.all([
		client.execute(
			"SELECT * FROM habits ORDER BY CASE WHEN frequency='daily' THEN 0 ELSE 1 END, sort_order ASC, id ASC",
		),
		client.execute("SELECT * FROM habit_logs ORDER BY date DESC"),
	]);

	const habits = toRows<Habit>(habitsRes);
	const logs   = toRows<HabitLog>(logsRes);
	const thisWeek = weekStart(today);

	return habits.map((habit) => {
		const habitLogs = logs.filter((l) => l.habit_id === habit.id);

		const todayLog      = habitLogs.find((l) => l.date === today);
		const today_day_count = todayLog?.count ?? 0;

		let today_count: number;
		if (habit.frequency === "weekly") {
			today_count = habitLogs
				.filter((l) => weekStart(l.date) === thisWeek)
				.reduce((s, l) => s + l.count, 0);
		} else {
			today_count = today_day_count;
		}
		const completed = today_count >= habit.target_count;

		let streak = 0;
		if (habit.frequency === "daily") {
			const logDates = new Set(
				habitLogs.filter((l) => l.count >= habit.target_count).map((l) => l.date),
			);
			const cur = new Date(today + "T12:00:00");
			if (!completed) cur.setDate(cur.getDate() - 1);
			while (true) {
				const ds = cur.toISOString().split("T")[0];
				if (logDates.has(ds)) { streak++; cur.setDate(cur.getDate() - 1); }
				else break;
			}
		} else {
			const weekCounts: Record<string, number> = {};
			for (const log of habitLogs) {
				const wk = weekStart(log.date);
				weekCounts[wk] = (weekCounts[wk] ?? 0) + log.count;
			}
			const cur = new Date(today + "T12:00:00");
			while (true) {
				const wk = weekStart(cur.toISOString().split("T")[0]);
				if ((weekCounts[wk] ?? 0) >= habit.target_count) {
					streak++;
					cur.setDate(cur.getDate() - 7);
				} else break;
			}
		}

		return { ...habit, today_count, today_day_count, streak, completed };
	});
};

// ─── migration: copy local SQLite habits → Turso ─────────────────────────────

export const migrateLocalHabitsToTurso = async (): Promise<{ habits: number; logs: number }> => {
	await initTursoHabits();
	const client = getTursoClient();
	const local  = await getDb();

	const habits = await local.select<Habit[]>("SELECT * FROM habits");
	const logs   = await local.select<HabitLog[]>("SELECT * FROM habit_logs");

	// Check if Turso already has data — don't double-migrate
	const existing = await client.execute("SELECT COUNT(*) as n FROM habits");
	if (Number(existing.rows[0][0]) > 0) {
		return { habits: 0, logs: 0 };
	}

	for (const h of habits) {
		await client.execute({
			sql: "INSERT OR IGNORE INTO habits (id,name,icon,frequency,target_count,unit,sort_order) VALUES (?,?,?,?,?,?,?)",
			args: [h.id, h.name, h.icon, h.frequency, h.target_count, h.unit ?? null, h.sort_order],
		});
	}
	for (const l of logs) {
		await client.execute({
			sql: "INSERT OR IGNORE INTO habit_logs (id,habit_id,date,count) VALUES (?,?,?,?)",
			args: [l.id, l.habit_id, l.date, l.count],
		});
	}

	return { habits: habits.length, logs: logs.length };
};

// ─── skills (local SQLite — not synced) ──────────────────────────────────────

export const getAllSkills = async (): Promise<Skill[]> => {
	const db = await getDb();
	return db.select<Skill[]>("SELECT * FROM skills ORDER BY sort_order ASC, id ASC");
};

export const updateSkillLevel = async (id: number, level: number): Promise<void> => {
	const db = await getDb();
	await db.execute("UPDATE skills SET level = $1 WHERE id = $2", [level, id]);
};

export const updateSkillMaxLevel = async (id: number, max_level: number): Promise<void> => {
	const db = await getDb();
	await db.execute("UPDATE skills SET max_level = $1 WHERE id = $2", [max_level, id]);
};
