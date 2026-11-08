import Database from "@tauri-apps/plugin-sql";

// One connection for the whole app, opened on first use. The promise is cached
// so calls made at the same time share it instead of opening several.
let connection: Promise<Database> | null = null;

export const getDb = (): Promise<Database> => {
	if (!connection) connection = Database.load("sqlite:app.db");
	return connection;
};
