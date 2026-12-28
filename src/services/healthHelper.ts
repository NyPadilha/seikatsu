// ─── General helpers ──────────────────────────────────────────────────────────

export const calcBMI = (weight: number, height: number): number =>
	Number.parseFloat((weight / ((height / 100) ** 2)).toFixed(1));

// each band takes its colour from the theme (health.scss), by its label
export const bmiCategory = (bmi: number): { label: string } => {
	if (bmi < 18.5) return { label: "Underweight" };
	if (bmi < 24) return { label: "Normal" };
	if (bmi < 30) return { label: "Overweight" };
	return { label: "Obese" };
};

export const fmt = (v: number | null, unit = "") =>
	v !== null ? `${v}${unit}` : "—";

export const formatDate = (d: string) => {
	const [y, m, day] = d.split("-");
	return `${day}/${m}/${y}`;
};
