// ─── General helpers ──────────────────────────────────────────────────────────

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
