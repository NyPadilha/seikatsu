import { WEEKDAYS } from "./dates";

// Every label and title the pages show, in one place.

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

interface HorizonRow {
	key: string;
	label: string;
	value: string;
	pct: number;
	tone: "accent" | "muted";
}

interface PanelFacts {
	sessions: number;
	restDays: number[];
	today: number;
}

interface PanelStat {
	label: string;
	value: string;
	tone: "accent" | "plain";
}

const plural = (n: number, one: string, many: string) =>
	`${n} ${n === 1 ? one : many}`;

export const COPY = {
	brand: "Seikatsu",
	yearLabel: "Year",
	yearValue: (day: number, total: number) => `${day} / ${total}`,
	income: "Income",
	expense: "Expenses",
	balance: "Balance",
	virtues: {
		title: "Skills",
		labels: {
			soul: "Soul",
			body: "Body",
			mind: "Mind",
			intellect: "Intellect",
			logic: "Logic",
			aim: "Aim",
		} as Record<string, string>,
	},
	reading: { title: "Reading", empty: "No book in progress" },
	horizons: {
		title: "Progress",
		rows: (m: TimeMetrics): HorizonRow[] => [
			{
				key: "day",
				label: "Day",
				value: `${m.hours} / 24`,
				pct: m.dayPct,
				tone: "accent",
			},
			{
				key: "week",
				label: "Week",
				value: `${m.weekDay} / 7`,
				pct: m.weekPct,
				tone: "muted",
			},
			{
				key: "month",
				label: "Month",
				value: `${m.monthDay} / ${m.monthDays}`,
				pct: m.monthPct,
				tone: "accent",
			},
		],
	},
	portals: {
		title: "Navigate",
		anime: (n: number) => `${n} in season`,
	},
	horologion: {
		title: "Daily Planner",
		list: "Activities",
		add: "Add Activity",
		centerTop: "24h",
		addTitle: "Add Activity",
		settingsTitle: "Sleep & Fasting",
	},
	cycle: {
		title: "Week Planner",
		days: WEEKDAYS,
		tag: (value: string) => (value === "rest" ? "Rest" : value),
	},
	goals: {
		title: "Goals",
		stats: {
			want: "Total Want",
			have: "Total Have",
			deficit: "Remaining",
			achieved: "Owned",
		},
		setup: { title: "Setup" },
		short: { title: "Short Term Goals", unit: "Completed" },
		annual: { title: "Annual Goals", unit: "Completed" },
		buy: "Buy List",
		sell: "Sell List",
	},
	training: {
		title: "Training",
		panel: {
			title: "This Week",
			stats: ({ sessions, restDays }: PanelFacts): PanelStat[] => [
				{
					label: "Weekly Target",
					value: plural(sessions, "Session", "Sessions"),
					tone: "accent",
				},
				{
					label: "Rest Days",
					value: restDays.length
						? restDays.map((d) => WEEKDAYS[d]).join(", ")
						: "None",
					tone: "plain",
				},
			],
		},
		sens: {
			title: "Sensitivity Calculator",
			ratio: "Ratio",
			valorant: "Valorant Sensitivity",
			dpi: "Mouse DPI",
			edpi: "Valorant eDPI",
			cs2: "CS2 Sensitivity",
			cs2Edpi: "CS2 eDPI",
		},
	},
	books: {
		title: "Books",
		calc: {
			codex: "Book",
			tag: (n: number) => `Calculator ${n}`,
		},
		calendar: { title: "Reading Calendar" },
		list: { title: "Book List" },
	},
	health: {
		title: "Health",
		bmiNote: (category: string) => category,
		weightTitle: "Weight & BMI",
		bioTitle: "BioAge",
		bioLegend: "Biological Age",
		metricsTitle: "Body Metrics",
		metricsCount: (n: number) => plural(n, "entry", "entries"),
		bioHistoryTitle: "BioAge History",
		bioHistoryCount: (n: number) => plural(n, "test", "tests"),
		refTitle: "BioAge Reference",
	},
	anime: {
		title: "Watchlist",
		alone: "Alone",
		together: "Together",
		season: "Season",
		days: WEEKDAYS,
		finished: {
			title: "Finished Airing",
			count: (n: number) => String(n),
		},
		incoming: {
			title: "New Season",
			count: (n: number) => String(n),
		},
	},
	finance: {
		incomeNote: "Using this month's income:",
		ideal: { title: "Ideal Allocation" },
		actual: { title: "This Month" },
		budget: { title: "Budget Allocation" },
		yearly: { title: "Income vs Expenses", net: "Net Saved" },
	},
	accounts: { desk: "Accounts" },
	daily: {
		desk: "Daily",
		income: "Income",
		expense: "Expenses",
		balance: "Balance",
	},
	assets: {
		desk: "Financial Assets",
		assets: "Assets",
		liabilities: "Liabilities",
		netWorth: "Net Worth",
		land: "Land & Plots",
		solvency: { title: "No Debts" },
	},
	debts: {
		desk: "Debts",
		reimbursable: "Total to receive:",
		settled: "All loans settled",
	},
	retire: {
		desk: "Retire Planner",
		patrimonyNote: (perMonth: string) => `Yields ${perMonth} per month.`,
	},
	investments: {
		desk: "Investments",
		globalTotal: "Total:",
		chartsTitle: "Charts",
	},
	firstAllocation: {
		desk: "First Allocation",
		params: "Settings",
		leftover: "Leftover:",
	},
	invAssets: {
		desk: "Assets",
		earningsTotal: "Total:",
		papers: { count: (n: number) => plural(n, "paper", "papers") },
	},
	cashFlow: { period: "Period" },
	trades: { filtered: (n: number) => plural(n, "trade", "trades") },
	travels: { desk: "Travels" },
};
