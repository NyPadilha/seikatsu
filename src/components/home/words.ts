// Small numbers and spans of time written out, the way a page would say them.

const ONES = [
	"zero",
	"one",
	"two",
	"three",
	"four",
	"five",
	"six",
	"seven",
	"eight",
	"nine",
	"ten",
	"eleven",
	"twelve",
	"thirteen",
	"fourteen",
	"fifteen",
	"sixteen",
	"seventeen",
	"eighteen",
	"nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** 0–99 in words; anything else as digits */
export const spell = (n: number): string => {
	if (!Number.isInteger(n) || n < 0 || n > 99) return fmtCount(n);
	if (n < 20) return ONES[n];
	const o = n % 10;
	return o ? `${TENS[Math.floor(n / 10)]}-${ONES[o]}` : TENS[Math.floor(n / 10)];
};

/** a count that may hold a half (a magazine counts as half a book): 28.5 -> "28½" */
export const fmtCount = (n: number): string => {
	const whole = Math.floor(n);
	return n - whole >= 0.5 ? `${whole}½` : String(whole);
};

/** 106 -> "one hour and forty-six minutes" */
export const duration = (min: number): string => {
	const h = Math.floor(min / 60);
	const m = Math.round(min % 60);
	const hs = h ? `${spell(h)} hour${h === 1 ? "" : "s"}` : "";
	const ms = m ? `${spell(m)} minute${m === 1 ? "" : "s"}` : "";
	if (hs && ms) return `${hs} and ${ms}`;
	return hs || ms || "no time";
};

/** minutes after midnight as "07:30" */
export const hhmm = (min: number): string => {
	const m = ((Math.round(min) % 1440) + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** 1 -> "1st", 22 -> "22nd" */
export const ordinal = (n: number): string => {
	const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
	return `${n}${s}`;
};

/** capitalise the first letter */
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
