import type { AccountType } from "../types/IFinance";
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

export interface PanelFacts {
	sessions: number;
	restDays: number[];
	today: number;
}

export interface PanelStat {
	label: string;
	value: string;
	tone: "gold" | "green" | "plain" | "purple";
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
	training: {
		title: string;
		badge: string;
		tagline: string;
		panel: {
			title: string;
			quote: string;
			stats: (facts: PanelFacts) => PanelStat[];
			split: { label: string; value: string; note: string };
		};
		sens: {
			title: string;
			sub: string;
			ratio: string;
			valorant: string;
			dpi: string;
			edpi: string;
			cs2: string;
			cs2Edpi: string;
		};
	};
	books: {
		title: string;
		badge: string;
		tagline: string;
		calc: { codex: string; tag: (n: number) => string };
		calendar: { title: string; sub: string };
		list: { title: string };
	};
	health: {
		page: string;
		title: string;
		badge: string;
		tagline: string;
		bmiNote: (category: string) => string;
		weightTitle: string;
		bioTitle: string;
		bioLegend: string;
		metricsTitle: string;
		metricsCount: (n: number) => string;
		bioHistoryTitle: string;
		bioHistoryCount: (n: number) => string;
		refTitle: string;
		refSub: string;
	};
	anime: {
		title: string;
		badge: string;
		tagline: string;
		alone: string;
		together: string;
		season: string;
		days: string[];
		finished: { title: string; count: (n: number) => string };
		incoming: { title: string; count: (n: number) => string };
	};
	finance: {
		incomeNote: string;
		rateNote: string;
		ideal: { title: string; tag: string; sub: string };
		actual: { title: string; tag: string; sub: (month: string) => string };
		budget: { title: string; sub: string };
		yearly: { title: string; sub: string; net: string };
	};
	accounts: {
		desk: string;
		flavor: Record<AccountType, string>;
	};
	daily: {
		desk: string;
		income: string;
		expense: string;
		balance: string;
		footer: string;
	};
	assets: {
		desk: string;
		assets: string;
		liabilities: string;
		netWorth: string;
		land: string;
		solvency: { title: string; quote?: string; lines: string[] };
	};
	debts: {
		desk: string;
		reimbursable: string;
		settled: string;
	};
	retire: {
		desk: string;
		goalsSub: string;
		simpleSub: string;
		simpleNote: string;
		patrimonySub: string;
		patrimonyNote: (perMonth: string) => string;
	};
	investments: {
		desk: string;
		globalTotal: string;
		chartsTitle: string;
	};
	firstAllocation: {
		desk: string;
		tag: string;
		params: string;
		tickersSub: string;
		planSub: string;
		leftover: string;
	};
	invAssets: {
		desk: string;
		reallocSub: string;
		categories: Record<string, string>;
		earningsTotal: string;
		papers: { count: (n: number) => string };
	};
	cashFlow: { tag: string; chartTag: string; period: string };
	holdings: { fixedTag: string; cryptoTag: string };
	trades: { tag: string; filtered: (n: number) => string };
	travels: { desk: string; tag: string; plansTag: string };
}

const plural = (n: number, one: string, many: string) =>
	`${n} ${n === 1 ? one : many}`;

const joinNames = (names: string[]) =>
	names.length ? names.join(" & ") : "None";

const PLANETS = [
	{ name: "Sun", glyph: "☉", mood: "Radiant" },
	{ name: "Moon", glyph: "☽", mood: "Reflective" },
	{ name: "Mars", glyph: "♂", mood: "Dynamic" },
	{ name: "Mercury", glyph: "☿", mood: "Agile" },
	{ name: "Jupiter", glyph: "♃", mood: "Expansive" },
	{ name: "Venus", glyph: "♀", mood: "Harmonic" },
	{ name: "Saturn", glyph: "♄", mood: "Disciplined" },
];

// page names shown in the title bar next to the brand ("Scriptorium • Goals")
const PAGE_NAMES: Record<string, string | ((copy: ThemeCopy) => string)> = {
	"/goals": "Goals",
	"/training": "Training",
	"/books": "Books & Canon",
	"/health": (copy) => copy.health.page,
	"/animelist": "Anime Chronicles",
	"/finance": "Finance",
	"/investments": (copy) => copy.investments.desk,
	"/first-allocation": (copy) => copy.firstAllocation.desk,
	"/assets": (copy) => copy.invAssets.desk,
	"/travels": (copy) => copy.travels.desk,
	"/personal-finance": (copy) => copy.accounts.desk,
};

export const deskLabel = (
	copy: ThemeCopy,
	pathname: string,
	search = "",
): string => {
	// the personal finance hub shows one tab at a time, each with its own name
	if (pathname === "/personal-finance") {
		const tab = new URLSearchParams(search).get("tab");
		if (tab === "daily") return `${copy.brand} • ${copy.daily.desk}`;
		if (tab === "financial-assets") return `${copy.brand} • ${copy.assets.desk}`;
		if (tab === "debts") return `${copy.brand} • ${copy.debts.desk}`;
		if (tab === "retire") return `${copy.brand} • ${copy.retire.desk}`;
	}
	const page = PAGE_NAMES[pathname];
	if (!page) return copy.desk;
	return `${copy.brand} • ${typeof page === "function" ? page(copy) : page}`;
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
	training: {
		title: "Ascetic Training & Somatic Discipline",
		badge: "Corpus Sanctum • Rigor",
		tagline:
			"Physical mortification of flesh, isometric holds, kinetic vigor and sensory precision",
		panel: {
			title: "Ascesis of the Body",
			quote:
				"The body is a temple of contemplation and endurance. Regular discipline of isometric strain, push-ups and tendon resilience fortifies the scholar against torpor.",
			stats: ({ sessions, restDays }) => [
				{
					label: "Weekly Target",
					value: plural(sessions, "Session", "Sessions"),
					tone: "gold",
				},
				{ label: "Current Vigor", value: "Optimal", tone: "green" },
				{
					label: "Rest Protocol",
					value: joinNames(
						restDays.map((d) => orthodox.cycle.days[d].replace(/ \(.*\)$/, "")),
					),
					tone: "plain",
				},
			],
			split: {
				label: "Training Split",
				value: "Upper / Lower / Core",
				note: "Orthodox Canon",
			},
		},
		sens: {
			title: "Sensitivity Calculator",
			sub: "Kinaesthetic Tactical Calibration (Valorant → CS2)",
			ratio: "Standard Ratio",
			valorant: "Valorant Sensitivity",
			dpi: "Mouse DPI",
			edpi: "Valorant eDPI",
			cs2: "CS2 Sensitivity",
			cs2Edpi: "CS2 eDPI",
		},
	},
	books: {
		title: "Patristic & Classical Reading Canon",
		badge: "Dostoevsky • Valete • Scholasticism",
		tagline:
			"Daily lectio divina, temporal pagination pacing, and chronicled codices",
		calc: {
			codex: "Selected Codex",
			tag: (n) => `Codex ${n === 1 ? "I" : "II"}`,
		},
		calendar: {
			title: "Liturgical Reading Calendar",
			sub: "Projection of Completion Dates",
		},
		list: { title: "Book List & Canon" },
	},
	health: {
		page: "Health & Vigor",
		title: "Health, Fasting & Somatic Longevity",
		badge: "Biometrics • Biological Age • Vigor",
		tagline:
			"Preservation of the physical temple through rigorous biological audit and ascetic temperance",
		bmiNote: (category) => `${category} Stature`,
		weightTitle: "Weight & BMI Over Time",
		bioTitle: "BioAge Over Time",
		bioLegend: "Biological Age (Years)",
		metricsTitle: "Body Metrics History",
		metricsCount: (n) => `${n} Entries Logged`,
		bioHistoryTitle: "BioAge Test History",
		bioHistoryCount: (n) => `${n} Evaluations`,
		refTitle: "BioAge Reference Normative Scale",
		refSub: "Standard Clinical Physiological Brackets",
	},
	anime: {
		title: "Anime Chronicles & Airing Accord",
		badge: "Solo Vigil • Confraternity",
		tagline:
			"Weekly broadcast schedule, unwatched episode tallies, and seasonal archives",
		alone: "Alone (Solo Vigil)",
		together: "Together (Confraternity)",
		season: "Active Season",
		days: [
			"Sunday (Dominica)",
			"Monday (Feria II)",
			"Tuesday (Feria III)",
			"Wednesday (Feria IV)",
			"Thursday (Feria V)",
			"Friday (Feria VI)",
			"Saturday (Sabbatum)",
		],
		finished: {
			title: "Finished Airing (Completed Works)",
			count: (n) => `${n} Chronicled Masterpieces`,
		},
		incoming: {
			title: "New Season (Incoming Works)",
			count: (n) => `${n} Awaited Chronicles`,
		},
	},
	finance: {
		incomeNote: "Using this month's recorded income:",
		rateNote: "Commercial",
		ideal: {
			title: "Ideal Allocation",
			tag: "Target Rule",
			sub: "Theoretical distribution formulated for sustainable capital growth and disciplined stewardship.",
		},
		actual: {
			title: "This Month Actual",
			tag: "Active Flow",
			sub: (month) =>
				`Realized cash outflow based on recorded transactions and ledger receipts for ${month}.`,
		},
		budget: {
			title: "Budget Allocation",
			sub: "Adjust the slider targets to rebalance your ideal allocation chart in real time.",
		},
		yearly: {
			title: "Income vs Expenses",
			sub: "Historical monthly trajectory and fiscal surplus margin throughout the calendar year.",
			net: "Net Saved",
		},
	},
	accounts: {
		desk: "Thesauri et Rationes",
		flavor: {
			cash: "Liquid Tender",
			bank: "Checking Ledger",
			credit: "Revolving Obligation",
			investment: "Equities & FIIs",
			wallet: "Cold Reserve",
		},
	},
	daily: {
		desk: "Diarium Rationum",
		income: "Income",
		expense: "Expenses",
		balance: "Balance",
		footer: "Ledger balance reconciled with canonical accounts",
	},
	assets: {
		desk: "Patrimonium & Libra",
		assets: "Assets (Patrimonium)",
		liabilities: "Liabilities (Obligationes)",
		netWorth: "Net Worth (Patrimonium Purum)",
		land: "Land & Plots",
		solvency: {
			title: "Zero Debt Solvency",
			quote:
				"“The rich ruleth over the poor, and the borrower is servant to the lender.” — Proverbs 22:7.",
			lines: ["Your balance sheet operates unburdened by external debt covenants."],
		},
	},
	debts: {
		desk: "Debita et Credita",
		reimbursable: "Total reimbursable sum:",
		settled: "All recorded loans settled in full",
	},
	retire: {
		desk: "Provisio Otii",
		goalsSub: "Goals & monthly maintenance cost for post-active sovereignty.",
		simpleSub: "Safety multiplier benchmark buffer for emergency drawdown.",
		simpleNote: "Provides a four-month liquid buffer against market volatility.",
		patrimonySub:
			"Capital required for perpetual passive cash generation without capital decay.",
		patrimonyNote: (perMonth) =>
			`Yields perpetual ${perMonth}/mo living dividends forever.`,
	},
	investments: {
		desk: "Speculatio et Investitio",
		globalTotal: "Global Liquid Portfolio Total:",
		chartsTitle: "Portfolio Charts & Visual Breakdown",
	},
	firstAllocation: {
		desk: "Prima Distributio",
		tag: "Equal weighted purchase order optimizer",
		params: "Parameters",
		tickersSub:
			"Designate the equity tickers to allocate capital across. Prices are synchronized from exchange market feeds.",
		planSub:
			"Exact quantities and financial outlay computed to minimize residual cash.",
		leftover: "Residual Uninvested Cash (Leftover):",
	},
	invAssets: {
		desk: "Instrumenta & Reallocatio",
		reallocSub: "Target percentage alignment and corrective capital delta recommendations",
		earningsTotal: "Total Mensis:",
		papers: { count: (n) => `Universal Securities: ${n} Registered` },
		categories: {
			"BR Stocks": "BR Stocks (Bolsa de Valores)",
			FIIs: "FIIs (Fundos Imobiliários)",
			BDRs: "BDRs (Recibos Globais)",
			ETFs: "ETFs (Fundos de Índice)",
			"US Stocks": "US Stocks (Mercado Global)",
		},
	},
	cashFlow: {
		tag: "Annalis Fluentia Monetae",
		chartTag: "Fluctuatio Annua",
		period: "Period",
	},
	holdings: { fixedTag: "Reditus Stabilis", cryptoTag: "Moneta Digitalis" },
	trades: {
		tag: "Acta Emptorum et Venditorum",
		filtered: (n) => `Filtered: ${n} Operations`,
	},
	travels: {
		desk: "Peregrinatio & Mappa",
		tag: "Tabula Peregrinationis",
		plansTag: "Tabula Expeditionum",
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
	training: {
		title: "Somatic Vessel & Kinaesthetic Tuning",
		badge: "7-Ray Somatics • Tactical Optics",
		tagline:
			"Alchemical discipline of isometric tension, kinetic resilience and aim calibration",
		panel: {
			title: "7-Ray Somatic Synthesis",
			quote:
				"The physical vessel mirrors the heptagonal ray. Balance between fast twitch velocity, isometric tension and optical responsiveness keeps the neuromuscular cortex heightened.",
			stats: ({ sessions, today }) => {
				const planet = PLANETS[today];
				return [
					{
						label: "Harmonic Load",
						value: plural(sessions, "Day", "Days"),
						tone: "gold",
					},
					{ label: "Neuromuscular State", value: "Primed", tone: "green" },
					{
						label: "Planetary Day",
						value: `${planet.name} (${planet.glyph}) ${planet.mood}`,
						tone: "purple",
					},
				];
			},
			split: {
				label: "Heptagram Alignment",
				value: "Upper • Lower • Kinetic",
				note: "7-Fold Order",
			},
		},
		sens: {
			title: "Tactical Sensitivity Calculator",
			sub: "Optical Sensor Calibration (Valorant → CS2)",
			ratio: "Harmonic Coefficient",
			valorant: "Valorant Sensitivity",
			dpi: "Mouse DPI",
			edpi: "Valorant eDPI",
			cs2: "CS2 Sensitivity",
			cs2Edpi: "CS2 eDPI",
		},
	},
	books: {
		title: "Esoteric Literature & Classical Dialectics",
		badge: "Heptagonal Reading Arc • Valete Brasil • Philosophy",
		tagline:
			"Alchemical reading pace, dual book completion coordinates, and archived codices",
		calc: {
			codex: "Selected Volume",
			tag: (n) => `Ray ${n === 1 ? "I" : "II"}`,
		},
		calendar: {
			title: "Celestial Reading Calendar",
			sub: "Projected Horizon of Thought",
		},
		list: { title: "Book List & Archived Codices" },
	},
	health: {
		page: "Health",
		title: "Biological Resonance & Longevity",
		badge: "Somatic Vessel • BioAge Audit • Cellular Chronos",
		tagline:
			"Alchemical preservation of physiological youth, neuro-visceral tone and cellular homeostasis",
		bmiNote: (category) =>
			category === "Normal" ? "Harmonic Range" : `${category} Range`,
		weightTitle: "Weight & BMI Continuum",
		bioTitle: "BioAge Chronos Over Time",
		bioLegend: "Cellular Age (Years)",
		metricsTitle: "Body Metrics History",
		metricsCount: (n) => `${n} Observations`,
		bioHistoryTitle: "BioAge Evaluation History",
		bioHistoryCount: (n) => `${n} Tests`,
		refTitle: "BioAge Normative Continuum Grid",
		refSub: "Alchemical Reference Curves",
	},
	anime: {
		title: "Anime Chronicles & Celestial Broadcast",
		badge: "Alone (Solo) • Together (Kinship)",
		tagline:
			"7-Ray diurnal schedule, unwatched episode trackers and seasonal chronos",
		alone: "Alone (Solo Vigil)",
		together: "Together (Kinship)",
		season: "Active Orbit",
		days: [
			"Sunday (Sun ☉)",
			"Monday (Moon ☽)",
			"Tuesday (Mars ♂)",
			"Wednesday (Mercury ☿)",
			"Thursday (Jupiter ♃)",
			"Friday (Venus ♀)",
			"Saturday (Saturn ♄)",
		],
		finished: {
			title: "Finished Airing (Archived Sagas)",
			count: (n) => `${n} Celestial Chronicles`,
		},
		incoming: {
			title: "New Season (Next Orbit)",
			count: (n) => `${n} Incoming Sagas`,
		},
	},
	finance: {
		incomeNote: "Using this month's cosmic inflow:",
		rateNote: "Rate",
		ideal: {
			title: "Ideal Allocation",
			tag: "Heptagram Law",
			sub: "Geometrical harmony of resource deployment for sovereignty and expansion.",
		},
		actual: {
			title: "This Month Actual",
			tag: "Active Arc",
			sub: (month) =>
				`Observed flow manifestation materialized in ${month} transactions.`,
		},
		budget: {
			title: "Budget Allocation",
			sub: "Modulate energetic allocations across sovereign channels.",
		},
		yearly: {
			title: "Income vs Expenses",
			sub: "Sacred resonance between celestial inflow and terrestrial expenditure across the solar cycle.",
			net: "Net Surplus",
		},
	},
	accounts: {
		desk: "Prismatic Reserves",
		flavor: {
			cash: "Physical Current",
			bank: "Liquid Node",
			credit: "Obligation Loop",
			investment: "Prismatic Equities",
			wallet: "Celestial Holdings",
		},
	},
	daily: {
		desk: "Diurnal Chronicles",
		income: "Inflow",
		expense: "Outflow",
		balance: "Surplus",
		footer: "Celestial balances harmonized across nodes",
	},
	assets: {
		desk: "Cosmic Balance Sheet",
		assets: "Assets (Manifested Energy)",
		liabilities: "Liabilities (Entropic Weight)",
		netWorth: "Net Worth (Astral Surplus)",
		land: "Land & Planetary Ground",
		solvency: {
			title: "Unburdened Astral Orbit",
			lines: [
				"Zero encumbrances detected across terrestrial frequencies.",
				"Your spiritual and material vessel operates in complete sovereign equilibrium.",
			],
		},
	},
	debts: {
		desk: "Karmic Flow & Tributes",
		reimbursable: "Total reimbursable stream:",
		settled: "Harmonized & fully compensated",
	},
	retire: {
		desk: "Astral Transcendence Planner",
		goalsSub: "Goals & monthly maintenance cost for perpetual sovereignty.",
		simpleSub: "Safety multiplier buffer against astral ebb.",
		simpleNote: "Four-month defensive cash barrier.",
		patrimonySub: "Geometric threshold for perpetual self-sustaining yields.",
		patrimonyNote: (perMonth) =>
			`Perpetual ${perMonth}/mo flow without principal depletion.`,
	},
	investments: {
		desk: "Prismatic Capital Engine",
		globalTotal: "Global Liquid Portfolio Total:",
		chartsTitle: "Portfolio Charts & Visual Breakdown",
	},
	firstAllocation: {
		desk: "Prima Allocatio Harmonica",
		tag: "Equal harmonic purchase order engine",
		params: "Constants",
		tickersSub:
			"Celestial assets configured for proportional capital manifestation.",
		planSub: "Exact quantities calculated to harmonize budget utilization.",
		leftover: "Residual Cosmic Dust (Leftover):",
	},
	invAssets: {
		desk: "Prismatic Instrument Matrix",
		reallocSub: "Target percentage alignment and celestial delta adjustments",
		earningsTotal: "Monthly Influx:",
		papers: { count: (n) => `Universal Securities: ${n} Astral Assets` },
		categories: {
			"BR Stocks": "BR Stocks (B3 Ground)",
			FIIs: "FIIs (Real Estate Streams)",
			BDRs: "BDRs (Global Receipts)",
			ETFs: "ETFs (Cosmic Indexes)",
			"US Stocks": "US Stocks (Global S&P Arc)",
		},
	},
	cashFlow: {
		tag: "Chronos Astral Harvest",
		chartTag: "Astral Flux Trajectory",
		period: "Temporal Horizon",
	},
	holdings: { fixedTag: "Eternal Anchor", cryptoTag: "Digital Ether" },
	trades: {
		tag: "Transmutation Matrix",
		filtered: (n) => `Ledger Count: ${n} Swaps`,
	},
	travels: {
		desk: "Astral Voyaging",
		tag: "Cosmic Voyage Register",
		plansTag: "Astral Itineraries",
	},
};

export const themeCopy = (theme: ThemeName): ThemeCopy =>
	theme === "psychedelic" ? psychedelic : orthodox;
