import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type { Habit, HabitLog, HabitWithLog, Skill } from "../../types/IHome";

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

// ─── habits ───────────────────────────────────────────────────────────────────

export const getAllHabits = async (): Promise<Habit[]> => {
	const db = await getDb();
	return db.select<Habit[]>(
		"SELECT * FROM habits ORDER BY CASE WHEN frequency = 'daily' THEN 0 ELSE 1 END, sort_order ASC, id ASC",
	);
};

export const createHabit = async (habit: Omit<Habit, "id">): Promise<Habit> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO habits (name, icon, frequency, target_count, unit, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
		[
			habit.name,
			habit.icon,
			habit.frequency,
			habit.target_count,
			habit.unit ?? null,
			habit.sort_order,
		],
	);
	return { ...habit, id: Number(res.lastInsertId) };
};

export const updateHabit = async (
	id: number,
	updates: Partial<Omit<Habit, "id">>,
): Promise<void> => {
	const db = await getDb();
	const fields: string[] = [];
	const values: (string | number | null)[] = [];
	let idx = 1;
	if (updates.name !== undefined) {
		fields.push(`name = $${idx++}`);
		values.push(updates.name);
	}
	if (updates.icon !== undefined) {
		fields.push(`icon = $${idx++}`);
		values.push(updates.icon);
	}
	if (updates.target_count !== undefined) {
		fields.push(`target_count = $${idx++}`);
		values.push(updates.target_count);
	}
	if (updates.unit !== undefined) {
		fields.push(`unit = $${idx++}`);
		values.push(updates.unit);
	}
	if (fields.length === 0) return;
	values.push(id);
	await db.execute(
		`UPDATE habits SET ${fields.join(", ")} WHERE id = $${idx}`,
		values,
	);
};

export const deleteHabit = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM habits WHERE id = $1", [id]);
};

// ─── habit logs ──────────────────────────────────────────────────────────────

export const logHabit = async (
	habit_id: number,
	date: string,
	count: number,
): Promise<void> => {
	const db = await getDb();
	if (count <= 0) {
		await db.execute(
			"DELETE FROM habit_logs WHERE habit_id = $1 AND date = $2",
			[habit_id, date],
		);
	} else {
		await db.execute(
			`INSERT INTO habit_logs (habit_id, date, count) VALUES ($1, $2, $3)
             ON CONFLICT(habit_id, date) DO UPDATE SET count = excluded.count`,
			[habit_id, date, count],
		);
	}
};

export const getHabitsWithLogs = async (
	today: string,
): Promise<HabitWithLog[]> => {
	const db = await getDb();
	const habits = await db.select<Habit[]>(
		"SELECT * FROM habits ORDER BY CASE WHEN frequency = 'daily' THEN 0 ELSE 1 END, sort_order ASC, id ASC",
	);
	const logs = await db.select<HabitLog[]>(
		"SELECT * FROM habit_logs ORDER BY date DESC",
	);

	return habits.map((habit) => {
		const habitLogs = logs.filter((l) => l.habit_id === habit.id);
		const todayLog = habitLogs.find((l) => l.date === today);
		const today_count = todayLog?.count ?? 0;
		const completed = today_count >= habit.target_count;

		// Calculate streak
		let streak = 0;
		if (habit.frequency === "daily") {
			const logDates = new Set(
				habitLogs
					.filter((l) => l.count >= habit.target_count)
					.map((l) => l.date),
			);
			const cur = new Date(today);
			// start from yesterday if today not completed, or today if completed
			if (!completed) cur.setDate(cur.getDate() - 1);
			while (true) {
				const dateStr = cur.toISOString().split("T")[0];
				if (logDates.has(dateStr)) {
					streak++;
					cur.setDate(cur.getDate() - 1);
				} else break;
			}
		} else {
			// weekly: count how many consecutive weeks had target completions
			const weekLogs = habitLogs.filter((l) => l.count >= 1);
			const getWeekKey = (d: Date) => {
				const tmp = new Date(d);
				tmp.setDate(tmp.getDate() - tmp.getDay());
				return tmp.toISOString().split("T")[0];
			};
			const weekCounts: Record<string, number> = {};
			for (const log of weekLogs) {
				const wk = getWeekKey(new Date(log.date));
				weekCounts[wk] = (weekCounts[wk] ?? 0) + 1;
			}
			const curDate = new Date(today);
			while (true) {
				const wk = getWeekKey(curDate);
				if ((weekCounts[wk] ?? 0) >= habit.target_count) {
					streak++;
					curDate.setDate(curDate.getDate() - 7);
				} else break;
			}
		}

		return { ...habit, today_count, streak, completed };
	});
};

// ─── skills ───────────────────────────────────────────────────────────────────

export const getAllSkills = async (): Promise<Skill[]> => {
	const db = await getDb();
	return db.select<Skill[]>(
		"SELECT * FROM skills ORDER BY CASE WHEN frequency = 'daily' THEN 0 ELSE 1 END, sort_order ASC, id ASC",
	);
};

export const updateSkillLevel = async (
	id: number,
	level: number,
): Promise<void> => {
	const db = await getDb();
	await db.execute("UPDATE skills SET level = $1 WHERE id = $2", [level, id]);
};

export const updateSkillMaxLevel = async (
	id: number,
	max_level: number,
): Promise<void> => {
	const db = await getDb();
	await db.execute("UPDATE skills SET max_level = $1 WHERE id = $2", [
		max_level,
		id,
	]);
};
