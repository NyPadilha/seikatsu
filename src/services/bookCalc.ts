// Reading-pace calculators. Their values live in localStorage (also read by the
// Home reading list) and the calendar projects their finish dates.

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

const key = (id: string, field: keyof CalcState) => `calc-${id}-${field}`;

export const readCalc = (id: string): CalcState => {
	const out = { ...DEFAULTS };
	try {
		for (const field of Object.keys(DEFAULTS) as (keyof CalcState)[]) {
			const raw = localStorage.getItem(key(id, field));
			if (raw !== null) out[field] = Number(raw);
		}
	} catch {
		// defaults
	}
	return out;
};

export const writeCalc = (
	id: string,
	field: keyof CalcState,
	value: number,
): void => {
	try {
		localStorage.setItem(key(id, field), String(value));
	} catch {
		// value stays in memory only
	}
	window.dispatchEvent(new Event(CALC_EVENT));
};

export interface CalcProjection {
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
