import type { Theme } from "../../services/theme";
import { GLASS, PIGMENT_TEXT, type SectionKey } from "../art/palette";

// The colours the Investments wheels and lines are told in: the section glasses
// in the Cathedral, their pigments on vellum.

/** whole reais, for the middle of a wheel and the marks of a scale */
export const reais = (cents: number) => `R$ ${Math.round(cents / 100).toLocaleString("pt-BR")}`;

// panes are handed out gold first, in this order; the wallet's three classes
// keep their own glass on every wheel they appear in
const ORDER: SectionKey[] = ["investments", "watchlist", "books", "finance", "goals", "training", "travels", "health"];
const NAMED: Record<string, SectionKey> = {
	"Fixed Income": "watchlist",
	"Variable Assets": "investments",
	Crypto: "goals",
};

/** a pane's deep glass (or pigment), and the lighter tint it gives a mark */
export const paneTone = (theme: Theme, name: string, i: number) => {
	const key = NAMED[name] ?? ORDER[i % ORDER.length];
	return theme === "scriptorium"
		? { pane: PIGMENT_TEXT[key], mark: PIGMENT_TEXT[key] }
		: { pane: GLASS[key][0], mark: GLASS[key][1] };
};

/** the inks of a line chart */
export const LINE: Record<Theme, Record<"gold" | "in" | "out" | "plain" | "blue" | "warm" | "purple", string>> = {
	cathedral: {
		gold: GLASS.investments[1],
		in: GLASS.finance[1],
		out: GLASS.books[1],
		plain: "#8f8b82",
		blue: GLASS.watchlist[1],
		warm: GLASS.training[1],
		purple: GLASS.goals[1],
	},
	scriptorium: {
		gold: PIGMENT_TEXT.investments,
		in: PIGMENT_TEXT.finance,
		out: PIGMENT_TEXT.books,
		plain: "#7a6448",
		blue: PIGMENT_TEXT.watchlist,
		warm: PIGMENT_TEXT.health,
		purple: PIGMENT_TEXT.goals,
	},
};

/** a month's place in time, counted in months: "2026-11" and "2026-12" are one apart */
export const monthOrdinal = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return y * 12 + m - 1;
};

/** "Nov 26" */
export const shortMonth = (ym: string) => {
	const [y, m] = ym.split("-").map(Number);
	return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
};
