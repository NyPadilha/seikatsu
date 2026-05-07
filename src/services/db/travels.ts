import Database, { type QueryResult } from "@tauri-apps/plugin-sql";
import type {
	Travel,
	TravelChecklistItem,
	TravelRoadmapItem,
} from "../../types/ITravel";

let db: Database | null = null;
const getDb = async (): Promise<Database> => {
	if (!db) db = await Database.load("sqlite:app.db");
	return db;
};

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

// ─── Roadmap ──────────────────────────────────────────────────────────────────

export const getRoadmapItems = async (
	travel_id: number,
): Promise<TravelRoadmapItem[]> => {
	const db = await getDb();
	return db.select<TravelRoadmapItem[]>(
		"SELECT * FROM travel_roadmap WHERE travel_id = $1 ORDER BY sort_order ASC, id ASC",
		[travel_id],
	);
};

export const createRoadmapItem = async (
	item: Omit<TravelRoadmapItem, "id">,
): Promise<TravelRoadmapItem> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO travel_roadmap (travel_id, day, title, description, done, sort_order)
		 VALUES ($1, $2, $3, $4, $5, $6)`,
		[item.travel_id, item.day, item.title, item.description, item.done, item.sort_order],
	);
	return { ...item, id: Number(res.lastInsertId) };
};

export const updateRoadmapItem = async (
	id: number,
	updates: Partial<Omit<TravelRoadmapItem, "id" | "travel_id">>,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`UPDATE travel_roadmap SET
			day         = COALESCE($1, day),
			title       = COALESCE($2, title),
			description = COALESCE($3, description),
			done        = COALESCE($4, done)
		 WHERE id = $5`,
		[updates.day ?? null, updates.title ?? null, updates.description ?? null, updates.done ?? null, id],
	);
};

export const deleteRoadmapItem = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM travel_roadmap WHERE id = $1", [id]);
};

// ─── Checklist ────────────────────────────────────────────────────────────────

export const getChecklistItems = async (
	travel_id: number,
): Promise<TravelChecklistItem[]> => {
	const db = await getDb();
	return db.select<TravelChecklistItem[]>(
		"SELECT * FROM travel_checklist WHERE travel_id = $1 ORDER BY sort_order ASC, id ASC",
		[travel_id],
	);
};

export const createChecklistItem = async (
	item: Omit<TravelChecklistItem, "id">,
): Promise<TravelChecklistItem> => {
	const db = await getDb();
	const res: QueryResult = await db.execute(
		`INSERT INTO travel_checklist (travel_id, text, checked, sort_order)
		 VALUES ($1, $2, $3, $4)`,
		[item.travel_id, item.text, item.checked, item.sort_order],
	);
	return { ...item, id: Number(res.lastInsertId) };
};

export const toggleChecklistItem = async (
	id: number,
	checked: number,
): Promise<void> => {
	const db = await getDb();
	await db.execute("UPDATE travel_checklist SET checked = $1 WHERE id = $2", [checked, id]);
};

export const deleteChecklistItem = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM travel_checklist WHERE id = $1", [id]);
};
