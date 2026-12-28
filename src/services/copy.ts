import { WEEKDAYS } from "./dates";

// Every label and title the pages show, in one place.

const plural = (n: number, one: string, many: string) =>
	`${n} ${n === 1 ? one : many}`;

export const COPY = {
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
			title: "Finished airing",
			count: (n: number) => String(n),
		},
		incoming: {
			title: "New season",
			count: (n: number) => String(n),
		},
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
		netWorth: "Net worth",
		land: "Land & plots",
		solvency: { title: "No debts" },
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
		termsTitle: "Term targets",
		termsHint: "Set the term targets to split your cash",
		cashToInvest: "Cash to invest",
		chartsTitle: "Charts",
	},
	invAssets: {
		desk: "Assets",
		earningsTotal: "Received",
		papers: { count: (n: number) => plural(n, "paper", "papers") },
	},
	cashFlow: { period: "Period" },
	trades: { filtered: (n: number) => plural(n, "trade", "trades") },
	travels: { desk: "Travels" },
};
