import { invoke } from "@tauri-apps/api/core";
import { readCalc } from "./bookCalc";
import { toDateStr, WEEKDAYS_SHORT } from "./dates";
import { getAppSetting, setAppSetting } from "./db/appSettings";
import { getAllBooks } from "./db/books";
import { getAllGoals } from "./db/goals";
import { getAllMedications } from "./db/health";
import { getAllPapers, getAllTrades } from "./db/investments";
import { getAllWorkouts } from "./db/training";
import { getAllTravels } from "./db/travels";
import { centsToBrl } from "./formats";
import { computeTaxMonths, DARF_MINIMUM_CENTS } from "./taxHelper";
import type { Book } from "../types/IBooks";
import type { Medication } from "../types/IHealth";

export interface GcalEvent {
	id: string;
	title: string;
	date: string; // "YYYY-MM-DD"
	end_date: string; // exclusive for all-day events; end day for timed ones
	description: string;
	time?: string; // "HH:MM" -> timed event; absent -> all-day
	end_time?: string;
	recurrence?: string; // RRULE; the event repeats until the app stops sending it
}

// a checkable Google Task (medicines, reading); tasks can be ticked off
export interface GcalTask {
	key: string; // stable marker, e.g. "med3:2026-11-14"
	title: string;
	due: string; // "YYYY-MM-DD"
}

/** how many days of tasks are kept ahead; topped up on every sync */
const TASK_WINDOW_DAYS = 14;

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

const addDays = (iso: string, days: number) => {
	const d = new Date(`${iso}T12:00:00`);
	d.setDate(d.getDate() + days);
	return toDateStr(d);
};

/** next date (today included) that falls on the given weekday */
const nextWeekday = (dow: number) => {
	const d = new Date();
	d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7));
	return toDateStr(d);
};

const lastBusinessDay = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	const d = new Date(y, m, 0); // last day of ym
	while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
	return toDateStr(d);
};

const nextYm = (ym: string, add: number) => {
	const [y, m] = ym.split("-").map(Number);
	const d = new Date(y, m - 1 + add, 1);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// the week planner edited on Home: day short-name -> workout id | "rest" | ""
const readWeekPlan = (): Record<string, string> => {
	try {
		const raw = localStorage.getItem("week-planner");
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
};

// one checkable task per dose / reading day for the coming days
const buildTasks = (meds: Medication[], books: Book[]): GcalTask[] => {
	const tasks: GcalTask[] = [];
	const today = toDateStr();

	for (const med of meds) {
		if (med.active !== 1) continue;
		const title = [med.time, med.dose ? `${med.name} (${med.dose})` : med.name]
			.filter(Boolean)
			.join(" · ");
		for (let i = 0; i < TASK_WINDOW_DAYS; i++) {
			const date = addDays(today, i);
			if (
				med.frequency === "weekly" &&
				new Date(`${date}T12:00:00`).getDay() !== (med.day_of_week ?? 0)
			)
				continue;
			tasks.push({ key: `med${med.id}:${date}`, title, due: date });
		}
	}

	// daily reading pace from the Books calculators; pending titles are
	// refreshed on later syncs as the pace changes
	const seen = new Set<number>();
	for (const cid of ["1", "2"]) {
		const c = readCalc(cid);
		if (!c.bookId || seen.has(c.bookId) || c.days <= 0) continue;
		const book = books.find(
			(b) => b.id === c.bookId && b.status === "reading",
		);
		if (!book) continue;
		const pagesLeft = Math.max(c.totalPages - c.currentPage, 0);
		if (pagesLeft <= 0) continue;
		seen.add(c.bookId);
		const pages = Math.ceil(pagesLeft / c.days);
		for (let i = 0; i < Math.min(c.days, TASK_WINDOW_DAYS); i++) {
			const date = addDays(today, i);
			tasks.push({
				key: `book${c.bookId}:${date}`,
				title: `Read ~${pages} pages · ${book.title}`,
				due: date,
			});
		}
	}

	return tasks;
};

// everything in the app with a date; bills stay out of the calendar on purpose
const buildEvents = async (): Promise<{
	events: GcalEvent[];
	tasks: GcalTask[];
}> => {
	const [travels, goals, trades, papers, meds, workouts, books] =
		await Promise.all([
			getAllTravels(),
			getAllGoals(),
			getAllTrades(),
			getAllPapers(),
			getAllMedications(),
			getAllWorkouts(),
			getAllBooks(),
		]);
	const events: GcalEvent[] = [];
	const today = toDateStr();

	for (const t of travels) {
		if (!t.start_date || t.status === "cancelled" || t.status === "completed")
			continue;
		events.push({
			id: `travel${t.id}`,
			title: `Trip: ${t.name}`,
			date: t.start_date,
			end_date: addDays(t.end_date || t.start_date, 1),
			description: t.destinations || "",
		});
	}

	for (const g of goals) {
		if (g.completed || !g.deadline || g.deadline < today) continue;
		events.push({
			id: `goal${g.id}`,
			title: `Goal due: ${g.title}`,
			date: g.deadline,
			end_date: addDays(g.deadline, 1),
			description: "",
		});
	}

	// DARF: due by the last business day of the month after the sale
	for (const m of computeTaxMonths(trades, papers)) {
		if (m.due < DARF_MINIMUM_CENTS) continue;
		const deadline = lastBusinessDay(nextYm(m.month, 1));
		if (deadline < today) continue;
		events.push({
			id: `darf${m.month.replace("-", "")}`,
			title: `DARF ${centsToBrl(m.due)} (sales of ${m.month})`,
			date: deadline,
			end_date: addDays(deadline, 1),
			description:
				"Code 6015. Generated by Seikatsu - double-check before paying.",
		});
	}

	// week planner workouts: one weekly repeating all-day event per training day
	const plan = readWeekPlan();
	WEEKDAYS_SHORT.forEach((key, i) => {
		const v = plan[key];
		if (!v || v === "rest") return;
		const w = workouts.find((x) => String(x.id) === v);
		if (!w) return;
		const date = nextWeekday(i);
		events.push({
			id: `workout${i}`,
			title: `Workout: ${w.name}`,
			date,
			end_date: addDays(date, 1),
			description: "From the Seikatsu week planner.",
			recurrence: `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[i]}`,
		});
	});

	return { events, tasks: buildTasks(meds, books) };
};

/** full sync; returns what was pushed, or null when not connected */
export const syncGcal = async (): Promise<{
	events: number;
	tasks: number;
} | null> => {
	const [id, secret, refresh] = await Promise.all([
		getAppSetting("gcal_client_id"),
		getAppSetting("gcal_client_secret"),
		getAppSetting("gcal_refresh_token"),
	]);
	if (!id || !secret || !refresh) return null;
	const { events, tasks } = await buildEvents();
	const [nEvents, nTasks] = await invoke<[number, number]>("gcal_sync", {
		clientId: id,
		clientSecret: secret,
		refreshToken: refresh,
		tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
		today: toDateStr(),
		events,
		tasks,
	});
	await setAppSetting("gcal_last_sync", new Date().toISOString());
	return { events: nEvents, tasks: nTasks };
};

/** silent launch-time sync; a failure never bothers the user */
export const autoSyncGcal = async (): Promise<void> => {
	try {
		if ((await getAppSetting("gcal_auto_sync")) === "0") return;
		await syncGcal();
	} catch (e) {
		console.warn("Google Calendar auto-sync failed:", e);
	}
};
