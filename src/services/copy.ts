import { WEEKDAYS } from "./dates";

// Every label and title the pages show, in one place.

export type PortalKey =
	| "anime"
	| "books"
	| "finance"
	| "investments"
	| "travels"
	| "training"
	| "goals"
	| "health";

const plural = (n: number, one: string, many: string) =>
	`${n} ${n === 1 ? one : many}`;

export const COPY = {
	brand: "Seikatsu",
	yearLabel: "Year",
	yearValue: (day: number, total: number) => `${day} / ${total}`,
	income: "Income",
	expense: "Expenses",
	balance: "Balance",
	booksMonth: "Books this month",
	reading: { title: "Reading", empty: "No book in progress" },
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
	training: { title: "Training" },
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
		metricsTitle: "Body Metrics",
		metricsCount: (n: number) => plural(n, "entry", "entries"),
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
		termsTitle: "Term Targets",
		termsHint: "Set the term targets to split your cash",
		cashToInvest: "Cash to invest",
		chartsTitle: "Charts",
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
