// ─── BioAge scoring ───────────────────────────────────────────────────────────

export const AGE_BRACKETS = [
	{ label: "Teen", midpoint: 17 },
	{ label: "20s",  midpoint: 25 },
	{ label: "30s",  midpoint: 35 },
	{ label: "40s",  midpoint: 45 },
	{ label: "50s",  midpoint: 55 },
	{ label: "60s",  midpoint: 65 },
	{ label: "70s",  midpoint: 72 },
];

// W/H Ratio — lower is better (younger)
export const scoreWHRatio = (ratio: number): number => {
	if (ratio <= 0.50) return 0;
	if (ratio <= 0.51) return 1;
	if (ratio <= 0.52) return 2;
	if (ratio <= 0.53) return 3;
	if (ratio <= 0.54) return 4;
	if (ratio <= 0.55) return 5;
	return 6;
};

// Sit & Reach (cm) — higher is better (younger)
export const scoreSitReach = (cm: number): number => {
	if (cm >= 48) return 0;
	if (cm >= 43) return 1;
	if (cm >= 38) return 2;
	if (cm >= 33) return 3;
	if (cm >= 28) return 4;
	if (cm >= 23) return 5;
	return 6;
};

// Reaction time (ms) — lower is better (younger)
export const scoreReaction = (ms: number): number => {
	if (ms <= 220) return 0;
	if (ms <= 300) return 1;
	if (ms <= 310) return 2;
	if (ms <= 330) return 3;
	if (ms <= 350) return 4;
	if (ms <= 400) return 5;
	return 6;
};

// One leg balance (sec) — higher is better (younger)
export const scoreOneLeg = (sec: number): number => {
	if (sec >= 60) return 0;
	if (sec >= 50) return 1;
	if (sec >= 40) return 2;
	if (sec >= 30) return 3;
	if (sec >= 20) return 4;
	if (sec >= 10) return 5;
	return 6;
};

// Push ups — higher is better (younger)
export const scorePushUps = (count: number): number => {
	if (count >= 35) return 0;
	if (count >= 30) return 1;
	if (count >= 25) return 2;
	if (count >= 20) return 3;
	if (count >= 15) return 4;
	if (count >= 10) return 5;
	return 6;
};

export const estimateBioAge = (
	whRatio: number | null,
	sitReach: number | null,
	reaction: number | null,
	oneLeg: number | null,
	pushUps: number | null,
): number | null => {
	const scores: number[] = [];
	if (whRatio !== null)  scores.push(scoreWHRatio(whRatio));
	if (sitReach !== null) scores.push(scoreSitReach(sitReach));
	if (reaction !== null) scores.push(scoreReaction(reaction));
	if (oneLeg !== null)   scores.push(scoreOneLeg(oneLeg));
	if (pushUps !== null)  scores.push(scorePushUps(pushUps));
	if (scores.length === 0) return null;
	const avgIdx = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
	return AGE_BRACKETS[avgIdx]?.midpoint ?? null;
};

// ─── General helpers ──────────────────────────────────────────────────────────

export const todayStr = (): string => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const calcBMI = (weight: number, height: number): number =>
	Number.parseFloat((weight / ((height / 100) ** 2)).toFixed(1));

export const bmiCategory = (bmi: number): { label: string; color: string } => {
	if (bmi < 18.5) return { label: "Underweight", color: "#3b82f6" };
	if (bmi < 24)   return { label: "Normal",       color: "#008043" };
	if (bmi < 30)   return { label: "Overweight",   color: "#f97316" };
	return               { label: "Obese",          color: "#ef4444" };
};

export const fmt = (v: number | null, unit = "") =>
	v !== null ? `${v}${unit}` : "—";

export const formatDate = (d: string) => {
	const [y, m, day] = d.split("-");
	return `${day}/${m}/${y}`;
};
