import type { Theme } from "../../services/theme";
import { nearestTone } from "./geometry";

// Each part of the app has its own colour: a glass in the Cathedral, a pigment
// in the Scriptorium.

export type SectionKey =
	| "finance"
	| "investments"
	| "books"
	| "watchlist"
	| "training"
	| "goals"
	| "travels"
	| "health";

/** stained glass, and the lighter tint the same glass gives text */
export const GLASS: Record<SectionKey, [string, string]> = {
	finance: ["#1f6b45", "#6cc496"],
	investments: ["#a87410", "#e2b64a"],
	books: ["#8e1a2e", "#e2687f"],
	watchlist: ["#1d4e89", "#74a8e0"],
	training: ["#9a4415", "#e5925a"],
	goals: ["#5b2a86", "#ad86dc"],
	travels: ["#11616b", "#5bbcc6"],
	health: ["#6e1d48", "#d672a6"],
};

/** pigments on vellum; Investments is laid in gold leaf */
export const PIGMENT: Record<SectionKey, string> = {
	finance: "#3a7458",
	investments: "gold",
	books: "#a8301f",
	watchlist: "#2b4a8b",
	training: "#a0601a",
	goals: "#6e2a62",
	travels: "#2f6a8a",
	health: "#a33a55",
};

export const PIGMENT_TEXT: Record<SectionKey, string> = { ...PIGMENT, investments: "#9a7420" };

/** what the day ring paints sleep and the fast with */
export const RING = {
	cathedral: { sleep: "#2a2466", fast: "#5b2a86", clear: "#9a968a" },
	scriptorium: { sleep: "#1b2f5c", fast: "#b08a2e", clear: "#7a5c3a" },
};

/** the colours a planner activity can take, per theme */
export const TONES: Record<Theme, string[]> = {
	cathedral: [...Object.values(GLASS).map(([g]) => g), RING.cathedral.clear],
	scriptorium: [
		"#3a7458",
		"#9a7420",
		"#a8301f",
		"#2b4a8b",
		"#a0601a",
		"#6e2a62",
		"#2f6a8a",
		"#a33a55",
		RING.scriptorium.clear,
	],
};

/** an activity keeps the colour it was given, told in this theme's own material */
export const toneFor = (theme: Theme, hex: string): string => {
	const tones = TONES[theme];
	const own = tones.find((t) => t.toLowerCase() === hex.toLowerCase());
	if (own) return own;
	const clear = tones[tones.length - 1];
	return nearestTone(hex, tones.slice(0, -1), clear);
};

/** a colour picked by hand (a budget group): the deep glass for a pane, its
 *  light tint for a dot or a word; pigments serve for both on vellum */
export const pickedTone = (theme: Theme, hex: string, light = false): string => {
	const tone = toneFor(theme, hex);
	if (theme === "scriptorium" || !light) return tone;
	return Object.values(GLASS).find(([deep]) => deep === tone)?.[1] ?? tone;
};

/** a grey matches no glass or pigment: it's told as clear glass, or bare vellum */
export const isClearTone = (theme: Theme, tone: string): boolean => tone === RING[theme].clear;
