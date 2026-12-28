import { useEffect, useState } from "react";
import { getAllAnimes } from "../../services/db/anime";
import { getAllBooks } from "../../services/db/books";
import {
	getActiveAccounts,
	getRecurringLogForMonth,
	getRecurringRules,
	getTransactionsInRange,
	getTransfersInRange,
} from "../../services/db/finance";
import { getAllGoals } from "../../services/db/goals";
import { getAllBodyMetrics } from "../../services/db/health";
import { getAllMonthlyFlow } from "../../services/db/investments";
import { getAllWorkouts } from "../../services/db/training";
import { getAllTravels } from "../../services/db/travels";
import { MONTHS, WEEKDAYS_SHORT, toDateStr } from "../../services/dates";
import { centsToBrl } from "../../services/formats";
import { monthRange, prevMonth, toYYYYMM } from "../../services/monthlyCashFlowHelper";
import { loadPortfolioTotals, netInvested } from "../../services/portfolio";
import { getWeekPlan } from "../../services/settings";
import type { Anime } from "../../types/IAnime";
import { ALONE_TAGS, TOGETHER_TAGS } from "../../types/IAnime";
import type { Book } from "../../types/IBooks";
import type { Goal } from "../../types/IGoals";
import type { BodyMetric } from "../../types/IHealth";
import type { Workout } from "../../types/ITraining";
import type { Travel } from "../../types/ITravel";
import type { SectionKey } from "../art/palette";
import { fmtCount, spell } from "./words";

export const dayOfYear = (d: Date) =>
	Math.round(
		(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86_400_000,
	);

export const daysInYear = (year: number) =>
	year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;

// a series on a weekday list (alone: "sunday"…, together: "sun"…) is airing
const AIRING = new Set<string>([...ALONE_TAGS, ...TOGETHER_TAGS]);

// a magazine counts as half a book, as on the Books page
const bookWeight = (b: Book) => (b.type === "magazine" ? 0.5 : 1);

const money = (reais: number) => `R$ ${Math.round(reais).toLocaleString("pt-BR")}`;

const plural = (n: number, one: string, many: string) => `${spell(n)} ${n === 1 ? one : many}`;

export interface BookYear {
	read: number;
	month: number;
	target: number | null;
	behind: boolean;
	gloss: string;
}

export interface SectionCard {
	key: SectionKey;
	name: string;
	letter: string;
	to: string;
	stat: string;
	gloss: string;
	tone?: "warn" | "good";
	/** shown when the hand comes near */
	reveal?: string;
	/** something waiting for you there */
	alert?: string;
}

interface Raw {
	income: number;
	expense: number;
	invested: number;
	pendingBills: number;
	resultsDue: string | null;
	portfolio: number | null;
	books: Book[];
	animes: Anime[];
	workouts: Workout[];
	goals: Goal[];
	travels: Travel[];
	metrics: BodyMetric[];
}

const EMPTY: Raw = {
	income: 0,
	expense: 0,
	invested: 0,
	pendingBills: 0,
	resultsDue: null,
	portfolio: null,
	books: [],
	animes: [],
	workouts: [],
	goals: [],
	travels: [],
	metrics: [],
};

/** everything the Home page tells you about, read once when it opens */
export const useHomeData = () => {
	const [raw, setRaw] = useState<Raw>(EMPTY);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		const month = toYYYYMM(new Date());
		const [start, end] = monthRange(month);
		const put = (part: Partial<Raw>) => setRaw((r) => ({ ...r, ...part }));

		Promise.all([
			getTransactionsInRange(start, end),
			getTransfersInRange(start, end),
			getActiveAccounts(),
			getRecurringRules(),
			getRecurringLogForMonth(month),
			getAllMonthlyFlow(),
			getAllBooks(),
			getAllAnimes(),
			getAllWorkouts(),
			getAllGoals(),
			getAllTravels(),
			getAllBodyMetrics(),
		])
			.then(([txs, tfs, accounts, rules, log, flows, books, animes, workouts, goals, travels, metrics]) => {
				const logged = new Set(log.map((l) => l.rule_id));
				const last = prevMonth(month);
				put({
					income: txs.filter((t) => t.type === "income").reduce((s, t) => s + t.value_cents, 0),
					expense: txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.value_cents, 0),
					invested: netInvested(tfs, accounts),
					pendingBills: rules.filter(
						(r) =>
							r.active === 1 &&
							r.start_month <= month &&
							(!r.end_month || r.end_month >= month) &&
							!logged.has(r.id),
					).length,
					// last month, while Monthly Results has no entry for it
					resultsDue: flows.length > 0 && !flows.some((f) => f.date === last) ? last : null,
					books,
					animes,
					workouts,
					goals,
					travels,
					metrics,
				});
				setLoaded(true);
			})
			.catch((e) => {
				console.error("Failed to load the Home page:", e);
				setLoaded(true);
			});

		// live prices can take a moment; the rest of the page doesn't wait for them
		loadPortfolioTotals()
			.then((t) => put({ portfolio: t.total }))
			.catch((e) => console.error("Failed to load the portfolio:", e));
	}, []);

	return { ...raw, loaded };
};

// ── what each part of the app has to say ─────────────────────────────────────

export const bookYear = (books: Book[], goals: Goal[], now: Date): BookYear => {
	const year = String(now.getFullYear());
	const ym = toYYYYMM(now);
	const read = books.filter((b) => b.read_date?.slice(0, 4) === year).reduce((s, b) => s + bookWeight(b), 0);
	const month = books.filter((b) => b.read_date?.slice(0, 7) === ym).reduce((s, b) => s + bookWeight(b), 0);
	const goal = goals.find((g) => g.type === "annual" && g.tracker === "books");
	const target = goal?.target_value ?? null;
	if (!target) return { read, month, target: null, behind: false, gloss: "no yearly goal set" };

	const total = daysInYear(now.getFullYear());
	const day = dayOfYear(now);
	const left = total - day;
	const toGo = target - read;
	if (toGo <= 0) return { read, month, target, behind: false, gloss: "the goal is reached" };
	const behind = read < (target * day) / total;
	const days = left === 0 ? "the last day" : `${plural(left, "day", "days")} left`;
	return { read, month, target, behind, gloss: `${spell(toGo)} to go, ${days}` };
};

const daysUntil = (date: string, now: Date) =>
	Math.ceil((new Date(`${date}T00:00:00`).getTime() - new Date(`${toDateStr(now)}T00:00:00`).getTime()) / 86_400_000);

const shortDate = (date: string) => {
	const [, m, d] = date.split("-").map(Number);
	return `${d} ${MONTHS[m - 1]}`;
};

export const buildSections = (
	data: ReturnType<typeof useHomeData>,
	now: Date,
	books: BookYear,
): SectionCard[] => {
	const monthName = MONTHS[now.getMonth()];
	const weekday = now.getDay();

	// Finance: what the month kept so far
	const balance = data.income - data.expense;
	const quiet = data.income === 0 && data.expense === 0;
	const finance: SectionCard = {
		key: "finance",
		name: "Finance",
		letter: "F",
		to: data.pendingBills > 0 ? "/finance?tab=daily" : "/finance",
		stat: centsToBrl(balance),
		gloss: quiet ? `nothing recorded in ${monthName}` : balance >= 0 ? `saved in ${monthName}` : `spent past the income`,
		tone: balance < 0 ? "warn" : undefined,
		reveal: quiet ? undefined : `${centsToBrl(data.income)} in · ${centsToBrl(data.expense)} out`,
		alert: data.pendingBills > 0 ? `${plural(data.pendingBills, "recurring entry", "recurring entries")} to confirm` : undefined,
	};

	// Investments: the portfolio, and its goal for this year
	const year = String(now.getFullYear());
	const goals = data.goals.filter((g) => g.tracker === "portfolio" && g.target_value);
	const goal = goals.find((g) => g.deadline?.startsWith(year)) ?? goals[goals.length - 1];
	let invGloss = "live prices and broker cash";
	let invTone: SectionCard["tone"];
	if (goal?.target_value && data.portfolio !== null) {
		const gap = goal.target_value - data.portfolio / 100;
		invGloss = gap <= 0 ? `the ${money(goal.target_value)} goal is reached` : `${money(gap)} to the ${money(goal.target_value)} goal`;
		invTone = gap <= 0 ? "good" : undefined;
	}
	const investments: SectionCard = {
		key: "investments",
		name: "Investments",
		letter: "I",
		to: data.resultsDue ? "/investments?tab=monthly" : "/investments",
		stat: data.portfolio === null ? "…" : centsToBrl(data.portfolio),
		gloss: invGloss,
		tone: invTone,
		reveal:
			data.invested > 0
				? `${centsToBrl(data.invested)} put in this month`
				: data.invested < 0
					? `${centsToBrl(-data.invested)} taken out this month`
					: "nothing put in this month",
		alert: data.resultsDue ? `add ${MONTHS[Number(data.resultsDue.slice(5)) - 1]}'s results` : undefined,
	};

	// Books: the year's count against its goal
	const booksCard: SectionCard = {
		key: "books",
		name: "Books",
		letter: "B",
		to: "/books",
		stat: books.target ? `${fmtCount(books.read)} of ${fmtCount(books.target)}` : fmtCount(books.read),
		gloss: books.target ? books.gloss : "read this year",
		tone: books.behind ? "warn" : books.target && books.read >= books.target ? "good" : undefined,
		reveal: books.month > 0 ? `${spell(books.month)} finished this month` : "none finished this month",
	};

	// Watchlist: what is airing, and what airs today
	const inSeason = data.animes.filter((a) => AIRING.has(a.tag));
	const todayTags = new Set<string>([ALONE_TAGS[weekday], TOGETHER_TAGS[weekday]]);
	const today = inSeason.filter((a) => todayTags.has(a.tag));
	const eps = inSeason.reduce((s, a) => s + (a.eps_to_watch || 0), 0);
	const watchlist: SectionCard = {
		key: "watchlist",
		name: "Watchlist",
		letter: "W",
		to: "/animelist",
		stat: `${inSeason.length} in season`,
		gloss: today.length === 0 ? "nothing airs today" : `${spell(today.length)} ${today.length === 1 ? "airs" : "air"} today`,
		reveal: eps > 0 ? `${plural(eps, "episode", "episodes")} to watch` : "all caught up",
	};

	// Training: the workout the week planner gives today
	const plan = getWeekPlan();
	const workoutName = (id: string | undefined) =>
		id === "rest" ? "Rest" : (data.workouts.find((w) => String(w.id) === id)?.name ?? null);
	const todayWorkout = workoutName(plan[WEEKDAYS_SHORT[weekday]]);
	const tomorrow = workoutName(plan[WEEKDAYS_SHORT[(weekday + 1) % 7]]);
	const [head, ...tail] = (todayWorkout ?? "").split(" - ");
	const training: SectionCard = {
		key: "training",
		name: "Training",
		letter: "T",
		to: "/training",
		stat: todayWorkout === null ? "—" : head,
		gloss:
			todayWorkout === null
				? "nothing planned today"
				: todayWorkout === "Rest"
					? "a day of rest"
					: tail.length
						? `${tail.join(" - ")} today`
						: "planned for today",
		reveal: tomorrow ? `tomorrow: ${tomorrow === "Rest" ? "rest" : tomorrow}` : undefined,
	};

	// Goals: what is still open
	const open = data.goals.filter((g) => !g.completed).length;
	const kept = data.goals.length - open;
	const tracked = data.goals.filter((g) => g.tracker && g.tracker !== "manual").length;
	const goalsCard: SectionCard = {
		key: "goals",
		name: "Goals",
		letter: "G",
		to: "/goals",
		stat: data.goals.length === 0 ? "None set" : open === 0 ? "All kept" : `${open} open`,
		gloss: data.goals.length === 0 ? "nothing to aim at yet" : `${spell(kept)} kept`,
		reveal: tracked > 0 ? `${spell(tracked)} followed on ${tracked === 1 ? "its" : "their"} own` : undefined,
	};

	// Travels: the next journey, or the last one
	const todayStr = toDateStr(now);
	const next = data.travels
		.filter(
			(t) =>
				t.start_date &&
				t.start_date >= todayStr &&
				(t.status === "planning" || t.status === "confirmed" || t.status === "upcoming"),
		)
		.sort((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""))[0];
	const done = data.travels.filter((t) => t.status === "completed");
	const lastTrip = [...done].sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? ""))[0];
	const inDays = next?.start_date ? daysUntil(next.start_date, now) : null;
	const travels: SectionCard = {
		key: "travels",
		name: "Travels",
		letter: "T",
		to: "/travels",
		stat: next ? next.name : "None planned",
		gloss:
			inDays === null
				? lastTrip
					? `last: ${lastTrip.name}`
					: "no journey yet"
				: inDays === 0
					? "it starts today"
					: `in ${plural(inDays, "day", "days")}`,
		reveal: done.length > 0 ? `${plural(done.length, "journey", "journeys")} made` : undefined,
	};

	// Health: the latest weighing
	const weighed = data.metrics.filter((m) => m.weight_kg !== null).sort((a, b) => b.date.localeCompare(a.date));
	const [latest, before] = weighed;
	let healthReveal: string | undefined;
	if (latest?.weight_kg != null && before?.weight_kg != null) {
		const diff = Math.round((latest.weight_kg - before.weight_kg) * 10) / 10;
		const since = MONTHS[Number(before.date.slice(5, 7)) - 1];
		healthReveal = diff === 0 ? `the same as in ${since}` : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} kg since ${since}`;
	}
	const health: SectionCard = {
		key: "health",
		name: "Health",
		letter: "H",
		to: "/health",
		stat: latest?.weight_kg != null ? `${latest.weight_kg} kg` : "—",
		gloss: latest ? `weighed on ${shortDate(latest.date)}` : "nothing recorded",
		reveal: healthReveal,
	};

	// the most used first; after that the order keeps neighbouring windows apart in
	// colour, in a row of eight and in two rows of four alike (blue, crimson,
	// green, gold over rose, teal, orange, violet)
	return [watchlist, booksCard, finance, investments, health, travels, training, goalsCard];
};
