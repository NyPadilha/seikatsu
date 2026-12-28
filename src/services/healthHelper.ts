// ─── General helpers ──────────────────────────────────────────────────────────

export const calcBMI = (weight: number, height: number): number =>
	Number.parseFloat((weight / ((height / 100) ** 2)).toFixed(1));

// where one BMI band ends and the next begins (the chart draws them too)
export const BMI_LIMITS = { under: 18.5, over: 24, obese: 30 } as const;

// each band takes its colour from the theme (health.scss), by its label
export const bmiCategory = (bmi: number): { label: string } => {
	if (bmi < BMI_LIMITS.under) return { label: "Underweight" };
	if (bmi < BMI_LIMITS.over) return { label: "Normal" };
	if (bmi < BMI_LIMITS.obese) return { label: "Overweight" };
	return { label: "Obese" };
};

export const fmt = (v: number | null, unit = "") =>
	v !== null ? `${v}${unit}` : "—";

export const formatDate = (d: string) => {
	const [y, m, day] = d.split("-");
	return `${day}/${m}/${y}`;
};
