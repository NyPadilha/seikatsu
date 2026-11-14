import { getDb } from "./connection";

export const getAppSetting = async (key: string): Promise<string | null> => {
	const db = await getDb();
	const rows = await db.select<{ value: string }[]>(
		"SELECT value FROM app_settings WHERE key = $1",
		[key],
	);
	return rows[0]?.value ?? null;
};

export const setAppSetting = async (
	key: string,
	value: string,
): Promise<void> => {
	const db = await getDb();
	await db.execute(
		`INSERT INTO app_settings (key, value) VALUES ($1, $2)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
		[key, value],
	);
};
