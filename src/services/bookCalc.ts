import { getJsonSetting, setSetting } from "./settings";

// Reading-pace calculators. Their values are kept in app_settings (the Home
// reading list reads them too) and the calendar projects their finish dates.

export const CALC_EVENT = "book-calc-changed";

export interface CalcState {
	bookId: number;
	totalPages: number;
	currentPage: number;
	pagesPerDay: number;
	days: number;
}

const DEFAULTS: CalcState = {
	bookId: 0,
	totalPages: 360,
	currentPage: 0,
	pagesPerDay: 30,
	days: 14,
};

// both calculators in one setting: id -> the fields that were edited
type CalcStore = Record<string, Partial<CalcState>>;

const readStore = (): CalcStore => getJsonSetting<CalcStore>("reading_calcs", {});

export const readCalc = (id: string): CalcState => ({
	...DEFAULTS,
	...readStore()[id],
});

export const writeCalc = (
	id: string,
	field: keyof CalcState,
	value: number,
): void => {
	const store = readStore();
	store[id] = { ...store[id], [field]: value };
	setSetting("reading_calcs", JSON.stringify(store));
	window.dispatchEvent(new Event(CALC_EVENT));
};

interface CalcProjection {
	pagesLeft: number;
	daysAtPace: number;
	pagesNeeded: number;
	paceDate: Date | null;
	targetDate: Date | null;
}

const inDays = (n: number): Date => {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() + n);
	return d;
};

export const project = (s: CalcState): CalcProjection => {
	const pagesLeft = Math.max(s.totalPages - s.currentPage, 0);
	const daysAtPace = s.pagesPerDay > 0 ? Math.ceil(pagesLeft / s.pagesPerDay) : 0;
	const pagesNeeded = s.days > 0 ? Math.ceil(pagesLeft / s.days) : 0;
	return {
		pagesLeft,
		daysAtPace,
		pagesNeeded,
		paceDate: daysAtPace > 0 ? inDays(daysAtPace) : null,
		targetDate: pagesNeeded > 0 ? inDays(s.days) : null,
	};
};
