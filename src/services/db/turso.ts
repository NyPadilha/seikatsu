import { createClient, type Client, type ResultSet } from "@libsql/client/web";

// ── credentials (localStorage, same pattern as brapiToken) ───────────────────
export const TURSO_URL_KEY   = "turso-db-url";
export const TURSO_TOKEN_KEY = "turso-db-token";

export const getTursoUrl   = () => localStorage.getItem(TURSO_URL_KEY)   ?? "";
export const getTursoToken = () => localStorage.getItem(TURSO_TOKEN_KEY) ?? "";
export const isTursoConfigured = () => !!getTursoUrl();

export const setTursoCredentials = (url: string, token: string) => {
	localStorage.setItem(TURSO_URL_KEY,   url);
	localStorage.setItem(TURSO_TOKEN_KEY, token);
	_client = null; // force reconnect
};

// ── client singleton ──────────────────────────────────────────────────────────
let _client: Client | null = null;

export const getTursoClient = (): Client => {
	const url = getTursoUrl();
	if (!url) throw new Error("Turso not configured");
	if (!_client) {
		_client = createClient({ url, authToken: getTursoToken() || undefined });
	}
	return _client;
};

// ── row helper ────────────────────────────────────────────────────────────────
// libsql rows are array-like with named access; map to plain objects
export function toRows<T>(result: ResultSet): T[] {
	return result.rows.map((row) =>
		Object.fromEntries(result.columns.map((col, i) => [col, row[i]])),
	) as unknown as T[];
}

// ── init habits tables (idempotent) ───────────────────────────────────────────
export const initTursoHabits = async (): Promise<void> => {
	const client = getTursoClient();
	await client.executeMultiple(`
		CREATE TABLE IF NOT EXISTS habits (
			id           INTEGER PRIMARY KEY AUTOINCREMENT,
			name         TEXT    NOT NULL,
			icon         TEXT    NOT NULL DEFAULT '🎯',
			frequency    TEXT    NOT NULL CHECK(frequency IN ('daily','weekly')),
			target_count INTEGER NOT NULL DEFAULT 1,
			unit         TEXT,
			sort_order   INTEGER NOT NULL DEFAULT 0
		);
		CREATE TABLE IF NOT EXISTS habit_logs (
			id       INTEGER PRIMARY KEY AUTOINCREMENT,
			habit_id INTEGER NOT NULL,
			date     TEXT    NOT NULL,
			count    INTEGER NOT NULL DEFAULT 0,
			UNIQUE(habit_id, date),
			FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
		);
		CREATE INDEX IF NOT EXISTS idx_hl_habit ON habit_logs(habit_id);
		CREATE INDEX IF NOT EXISTS idx_hl_date  ON habit_logs(date);
	`);
};

// ── init mobile-sync tables (idempotent) ──────────────────────────────────────
export const initMobileSync = async (): Promise<void> => {
	const client = getTursoClient();
	await client.executeMultiple(`
		CREATE TABLE IF NOT EXISTS mobile_accounts (
			id   INTEGER PRIMARY KEY,
			name TEXT NOT NULL,
			type TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS mobile_categories (
			id   INTEGER PRIMARY KEY,
			name TEXT NOT NULL,
			type TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS mobile_transactions (
			id              INTEGER PRIMARY KEY AUTOINCREMENT,
			type            TEXT    NOT NULL CHECK(type IN ('income','expense','transfer','bill')),
			value_cents     INTEGER NOT NULL,
			description     TEXT    NOT NULL DEFAULT '',
			category_id     INTEGER,
			date            TEXT    NOT NULL,
			account_id      INTEGER,
			from_account_id INTEGER,
			to_account_id   INTEGER,
			created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
		);
	`);
};
