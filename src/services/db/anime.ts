import { invoke } from "@tauri-apps/api/core";
import type { QueryResult } from "@tauri-apps/plugin-sql";
import { getDb } from "./connection";
import type { Anime, Values } from "../../types/IAnime";

// manual watchlist entries: series and movies typed in by hand (no scraping)
export const createMedia = async (media: {
	title: string;
	url: string;
	image: string;
	eps_to_watch: number;
	description: string;
	tag: string;
	kind: "series" | "movie";
}): Promise<Anime> => {
	const db = await getDb();
	// the url column is UNIQUE, so entries without a link get a local one
	const url = media.url.trim() || `local://media/${Date.now()}`;
	const result: QueryResult = await db.execute(
		`INSERT INTO animelist (title, url, image, eps_to_watch, description, tag, kind)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
		[
			media.title,
			url,
			media.image,
			media.eps_to_watch,
			media.description,
			media.tag,
			media.kind,
		],
	);
	return { ...media, url, id: Number(result.lastInsertId) };
};

export const createAnime = async (anime: Omit<Anime, "id">): Promise<Anime> => {
	const db = await getDb();

	const result: QueryResult = await db.execute(
		`INSERT INTO animelist (title, url, image, eps_to_watch, description, tag)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
		[
			anime.title,
			anime.url,
			anime.image,
			0,
			anime.description,
			anime.tag,
		],
	);

	const id = Number(result.lastInsertId);
	return { ...anime, id };
};

export const getAllAnimes = async (): Promise<Anime[]> => {
	const db = await getDb();

	const rows = await db.select(
		`SELECT id, title, url, image, eps_to_watch, description, tag, kind
     FROM animelist
     ORDER BY id DESC`,
	) as Anime[];

	return rows.map((row) => ({
		id: Number(row.id),
		title: String(row.title),
		url: String(row.url),
		image: String(row.image),
		eps_to_watch: Number(row.eps_to_watch),
		description: String(row.description ?? ""),
		tag: String(row.tag ?? ""),
		kind: (row.kind ?? "anime") as Anime["kind"],
	}));
};

export const updateAnime = async (
	id: number,
	updates: Partial<Pick<Anime, "title" | "eps_to_watch" | "description" | "tag">>,
): Promise<void> => {
	const db = await getDb();

	const fields: string[] = [];
	const values: Values = [];
	let idx = 1;

	if (updates.title !== undefined) {
		fields.push(`title = $${idx++}`);
		values.push(updates.title);
	}
	if (updates.eps_to_watch !== undefined) {
		fields.push(`eps_to_watch = $${idx++}`);
		values.push(updates.eps_to_watch);
	}
	if (updates.description !== undefined) {
		fields.push(`description = $${idx++}`);
		values.push(updates.description);
	}
	if (updates.tag !== undefined) {
		fields.push(`tag = $${idx++}`);
		values.push(updates.tag);
	}

	if (fields.length === 0) return;

	const sql = `UPDATE animelist SET ${fields.join(", ")} WHERE id = $${idx}`;
	values.push(id);

	await db.execute(sql, values);
};

export const deleteAnime = async (id: number): Promise<void> => {
	const db = await getDb();
	await db.execute("DELETE FROM animelist WHERE id = $1", [id]);
};

export const addNewSeason = async (): Promise<Anime[]> => {
	const scraped: Anime[] = await invoke("add_new_season_scraper");

	const inserted: Anime[] = [];
	for (const a of scraped) {
		try {
			const created = await createAnime({ ...a, kind: "anime" });
			inserted.push(created);
		} catch {
			// duplicate URL → ignore (UNIQUE constraint)
		}
	}
	return inserted;
};

export const deleteNewSeason = async (): Promise<number> => {
	const db = await getDb();
	const result: QueryResult = await db.execute(
		"DELETE FROM animelist WHERE tag = 'new_season'",
	);
	return Number(result.rowsAffected);
};