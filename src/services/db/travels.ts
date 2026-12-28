import type { QueryResult } from "@tauri-apps/plugin-sql";
import { getDb } from "./connection";
import type {
	Travel,
} from "../../types/ITravel";

// ─── Travels ──────────────────────────────────────────────────────────────────

export const getAllTravels = async (): Promise<Travel[]> => {
	const db = await getDb();
	return db.select<Travel[]>(
		"SELECT * FROM travels ORDER BY start_date DESC, id DESC",
	);
};

export const createTravel = async (
	t: Omit<Travel, "id">,
): Promise<Travel> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO travels (name, status, start_date, end_date, people, destinations, notes)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
		[t.name, t.status, t.start_date, t.end_date, t.people, t.destinations, t.notes],
	);
	return { ...t, id: Number(res.lastInsertId) };
};

export const updateTravel = async (
	id: number,
	t: Partial<Omit<Travel, "id">>,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`UPDATE travels SET
			name         = COALESCE($1, name),
			status       = COALESCE($2, status),
			start_date   = $3,
			end_date     = $4,
			people       = COALESCE($5, people),
			destinations = COALESCE($6, destinations),
			notes        = COALESCE($7, notes)
		 WHERE id = $8`,
		[
			t.name ?? null,
			t.status ?? null,
			t.start_date ?? null,
			t.end_date ?? null,
			t.people ?? null,
			t.destinations ?? null,
			t.notes ?? null,
			id,
		],
	);
};

export const deleteTravel = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM travels WHERE id = $1", [id]);
};
