import { getDb } from "./connection";
import type { Skill } from "../../types/IHome";

// ─── skills ──────────────────────────────────────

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
