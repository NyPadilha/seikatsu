import { setAppSetting } from "./db/appSettings";
import { getDb } from "./db/connection";

// The user's own settings (investment targets, income, the brapi token...) live
// in the app_settings table, so they're part of app.db and its backups. They're
// read once before the first render, which keeps the getters synchronous.
const cache = new Map<string, string>();

// Where each setting was kept before: the webview's localStorage. A value is
// copied over only while the database has none; for monthly_income the first
// one found wins. localStorage itself is left alone, so older builds still work.
const LEGACY: [key: string, old: string][] = [
	["investment_targets", "investments-targets"],
	["ticker_targets", "assets-ticker-targets"],
	["cashflow_initial", "cashflow-initial"],
	["brapi_token", "brapi-token"],
	["monthly_income", "finance-default-salary"],
	["monthly_income", "debts-monthly-income"],
];

export const loadSettings = async (): Promise<void> => {
	const db = await getDb();
	const rows = await db.select<{ key: string; value: string }[]>(
		"SELECT key, value FROM app_settings",
	);
	for (const r of rows) cache.set(r.key, r.value);
	for (const [key, old] of LEGACY) {
		const value = localStorage.getItem(old);
		if (value !== null && !cache.has(key)) await setSetting(key, value);
	}
};

export const getSetting = (key: string): string | null =>
	cache.get(key) ?? null;

export const getJsonSetting = <T>(key: string, fallback: T): T => {
	const value = cache.get(key);
	if (!value) return fallback;
	try {
		return JSON.parse(value) as T;
	} catch {
		return fallback;
	}
};

export const setSetting = (key: string, value: string): Promise<void> => {
	cache.set(key, value);
	return setAppSetting(key, value);
};

// ─── the app's one monthly income ───
// The budget falls back to it in months with no income logged yet, and Debts
// weighs the monthly payments against it.

const DEFAULT_INCOME_CENTS = 300000;

export const getMonthlyIncome = (): number =>
	Number(getSetting("monthly_income") ?? DEFAULT_INCOME_CENTS);

export const setMonthlyIncome = (cents: number): Promise<void> =>
	setSetting("monthly_income", String(cents));

// ─── the week planner on Home ───
// day short-name -> workout id | "rest" | ""; Today and the calendar sync read it

export type WeekPlan = Record<string, string>;

export const getWeekPlan = (): WeekPlan => getJsonSetting<WeekPlan>("week_plan", {});

export const setWeekPlan = (plan: WeekPlan): Promise<void> =>
	setSetting("week_plan", JSON.stringify(plan));
