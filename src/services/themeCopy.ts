import type { ThemeName } from "./theme";

export type PortalKey =
	| "anime"
	| "books"
	| "finance"
	| "travels"
	| "training"
	| "goals"
	| "health";

export interface TimeMetrics {
	hours: number;
	dayPct: number;
	weekDay: number;
	weekPct: number;
	monthDay: number;
	monthDays: number;
	monthPct: number;
}

export interface HorizonRow {
	key: string;
	label: string;
	value: string;
	pct: number;
	tone: "gold" | "muted" | "purple";
}

export interface ThemeCopy {
	desk: string;
	brand: string;
	badge: (year: number) => string;
	tagline: string;
	yearLabel: string;
	yearValue: (day: number, total: number) => string;
	income: string;
	expense: string;
	balance: string;
	virtues: { title: string; tag: string; labels: Record<string, string> };
	reading: { title: string; empty: string };
	horizons: { title: string; rows: (m: TimeMetrics) => HorizonRow[] };
	portals: {
		title: string;
		hint: string;
		sub: Record<PortalKey, string>;
		anime: (n: number) => string;
	};
	horologion: {
		title: string;
		sub: string;
		list: string;
		add: string;
		centerTop: string;
		hourSuffix: string;
		hourName: (minutes: number) => string;
		addTitle: string;
		settingsTitle: string;
	};
	cycle: {
		title: string;
		sub: string;
		days: string[];
		tag: (value: "rest" | string, dayIdx: number) => string;
	};
	goals: {
		title: string;
		badge: string;
		tagline: string;
		stats: { want: string; have: string; deficit: string; achieved: string };
		setup: { title: string; sub: string };
		short: { title: string; unit: string };
		annual: { title: string; unit: string };
		buy: string;
		sell: string;
	};
}

// page names shown in the title bar next to the brand ("Scriptorium • Goals")
const PAGE_NAMES: Record<string, string> = {
	"/goals": "Goals",
};

export const deskLabel = (copy: ThemeCopy, pathname: string): string => {
	const page = PAGE_NAMES[pathname];
	return page ? `${copy.brand} • ${page}` : copy.desk;
};

const ROMAN: [number, string][] = [
	[1000, "M"],
	[900, "CM"],
	[500, "D"],
	[400, "CD"],
	[100, "C"],
	[90, "XC"],
	[50, "L"],
	[40, "XL"],
	[10, "X"],
	[9, "IX"],
	[5, "V"],
	[4, "IV"],
	[1, "I"],
];

export const toRoman = (value: number): string => {
	let n = value;
	let out = "";
	for (const [v, s] of ROMAN) {
		while (n >= v) {
			out += s;
			n -= v;
		}
	}
	return out;
};

const nearestMark = (minutes: number) => Math.round(minutes / 180) % 8;

const CANONICAL = [
	"Vigil",
	"Matins",
	"Lauds",
	"Terce",
	"Sext",
	"Nones",
	"Vespers",
	"Compline",
];
const PHASES = [
	"LUNA ZENITH",
	"ASTRAL DRIFT",
	"AURORA RISE",
	"SOLIS DAWN",
	"SOLIS ZENITH",
	"SOLIS ASCEND",
	"TWILIGHT ARC",
	"NOX DESCENT",
];

const pct = (v: number) => `${Math.round(v * 100)}%`;

const orthodox: ThemeCopy = {
	desk: "Scriptorium Desktop",
	brand: "Scriptorium",
	badge: (year) => `Anno Domini ${toRoman(year)}`,
	tagline: "Classic Vita • Liturgy of Time & Focus",
	yearLabel: "Redeemed Year",
	yearValue: (day, total) => `${day} / ${total}`,
	income: "Tribute (Income)",
	expense: "Tithe (Expense)",
	balance: "Treasury (Balance)",
	virtues: {
		title: "Canon of Virtues",
		tag: "VITA",
		labels: {
			soul: "Soul (Anima)",
			body: "Body (Corpus)",
			mind: "Mind (Mens)",
			intellect: "Intellect (Ratio)",
			logic: "Logic (Dialectica)",
			aim: "Aim (Telos)",
		},
	},
	reading: { title: "Reading Canon", empty: "No book in progress" },
	horizons: {
		title: "Temporal Horizons",
		rows: (m) => [
			{
				key: "day",
				label: "Day Pass",
				value: `${m.hours} / 24 hrs`,
				pct: m.dayPct,
				tone: "gold",
			},
			{
				key: "week",
				label: "Week Fast",
				value: `${m.weekDay} / 7 days`,
				pct: m.weekPct,
				tone: "muted",
			},
			{
				key: "month",
				label: "Month Moon",
				value: `${m.monthDay} / ${m.monthDays} days`,
				pct: m.monthPct,
				tone: "gold",
			},
		],
	},
	portals: {
		title: "Scriptorium Portals",
		hint: "Depart to deeper chambers",
		sub: {
			anime: "",
			books: "Russian Classics & Valete",
			finance: "Treasury & Balances",
			travels: "Pilgrimages & Routes",
			training: "Ascetic Discipline",
			goals: "Telos & Milestones",
			health: "Fasting & Vigor",
		},
		anime: (n) => `${n} in season`,
	},
	horologion: {
		title: "The Horologion (Daily Order)",
		sub: "Harmonizing Sleep, Fasting, Intellect & Labor",
		list: "Daily Ordinal",
		add: "Add Canonical Hour",
		centerTop: "XXIV",
		hourSuffix: "",
		hourName: (min) => `${CANONICAL[nearestMark(min)]} Hour`,
		addTitle: "Add Canonical Hour",
		settingsTitle: "Sleep & Fasting",
	},
	cycle: {
		title: "Hebdomad Training Cycle",
		sub: "Discipline of the Temple",
		days: [
			"Dominica (Sun)",
			"Feria II (Mon)",
			"Feria III (Tue)",
			"Feria IV (Wed)",
			"Feria V (Thu)",
			"Feria VI (Fri)",
			"Sabbatum (Sat)",
		],
		tag: (value, dayIdx) => {
			if (value === "rest") return dayIdx === 6 ? "Rest Sabbath" : "Rest Fast";
			return value === "Abs" ? "Core Vigor" : value;
		},
	},
	goals: {
		title: "Goals & Ascetic Telos",
		badge: "Setup • Milestones • Commerce",
		tagline: "Discipline of material stewardship and spiritual vows",
		stats: {
			want: "Total Vowed (Want)",
			have: "Treasury Secured (Have)",
			deficit: "Remaining Deficit",
			achieved: "Achieved Relics",
		},
		setup: { title: "Setup Stewardship", sub: "Hardware & Sanctuary Station" },
		short: { title: "Short Term Goals", unit: "Completed" },
		annual: { title: "Annual Vows & Goals", unit: "Achieved" },
		buy: "Buy List",
		sell: "Sell List",
	},
};

const psychedelic: ThemeCopy = {
	desk: "Septagramma Desktop",
	brand: "Septagramma",
	badge: () => "7-Ray Architecture",
	tagline: "Sacred Geometry • Classical Dialectics • Continuum of Time",
	yearLabel: "Cosmic Solar Arc",
	yearValue: (day, total) => `${day} / ${total} Days`,
	income: "Inflow",
	expense: "Outflow",
	balance: "Net Vessel",
	virtues: {
		title: "Faculties of Mind",
		tag: "7 RAYS",
		labels: {
			soul: "Soul / Spirit",
			body: "Body / Somatic",
			mind: "Mind / Psyche",
			intellect: "Intellect / Reason",
			logic: "Logic / Calculus",
			aim: "Aim / Destiny Focus",
		},
	},
	reading: { title: "The 7th Order", empty: "No book in progress" },
	horizons: {
		title: "Chronos Continuum",
		rows: (m) => [
			{
				key: "day",
				label: `Day: ${m.hours} / 24 hrs`,
				value: pct(m.dayPct),
				pct: m.dayPct,
				tone: "gold",
			},
			{
				key: "month",
				label: `Month: ${m.monthDay} / ${m.monthDays}`,
				value: pct(m.monthPct),
				pct: m.monthPct,
				tone: "purple",
			},
		],
	},
	portals: {
		title: "Planetary Spheres (Portals)",
		hint: "Non-Euclidean Realms of Exploration",
		sub: {
			anime: "",
			books: "Classics & Valete",
			finance: "Inflow & Balance",
			travels: "Odysseys & Lands",
			training: "Somatic Vessel",
			goals: "Aims & Visions",
			health: "Fasting & Renewal",
		},
		anime: (n) => `${n} in rotation`,
	},
	horologion: {
		title: "Astrolabe 24h Rhythms",
		sub: "Orbital Sleep, Fasting Continuum & Intellectual Focus",
		list: "Harmonic Hours",
		add: "New Sequence",
		centerTop: "HEPTA 24H",
		hourSuffix: "h",
		hourName: (min) => PHASES[nearestMark(min)],
		addTitle: "New Sequence",
		settingsTitle: "Sleep & Fasting",
	},
	cycle: {
		title: "7-Day Somatic Cycle",
		sub: "Planetary Days & Physical Alchemistry",
		days: ["Sun ☉", "Mon ☽", "Tue ♂", "Wed ☿", "Thu ♃", "Fri ♀", "Sat ♄"],
		tag: (value) => {
			if (value === "rest") return "Rest Day";
			return value === "Abs" ? "Core Pillar" : value;
		},
	},
	goals: {
		title: "Goals & Telos Continuum",
		badge: "7-Ray Hardware • Milestones • Transmutation",
		tagline: "Alchemical vessel progression & celestial deadlines",
		stats: {
			want: "Vowed Want",
			have: "Vessel Secured (Have)",
			deficit: "Astral Delta",
			achieved: "Transmuted Items",
		},
		setup: {
			title: "Setup Sanctuary & Hardware",
			sub: "Instruments of the Continuum",
		},
		short: { title: "Short Term Goals", unit: "Completed" },
		annual: { title: "Annual Goals & Horizons", unit: "Transmuted" },
		buy: "Buy List",
		sell: "Sell List",
	},
};

export const themeCopy = (theme: ThemeName): ThemeCopy =>
	theme === "psychedelic" ? psychedelic : orthodox;
