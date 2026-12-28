import type React from "react";
import { useState } from "react";
import { useBox } from "../../hooks/useBox";
import { useTheme } from "../../hooks/useTheme";
import { COPY } from "../../services/copy";
import { BMI_LIMITS, bmiCategory, formatDate } from "../../services/healthHelper";
import type { BodyMetric } from "../../types/IHealth";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = 86_400_000;
const dayOf = (iso: string) => new Date(`${iso}T00:00:00`).getTime();
const one = (v: number) => String(Math.round(v * 10) / 10);

// the weight scale ends on whole steps, about six of them
const kgScale = (lo: number, hi: number) => {
	const step = [0.5, 1, 2, 5, 10, 20].find((s) => (hi - lo + 1) / s <= 6) ?? 50;
	return { step, min: Math.floor((lo - 0.5) / step) * step, max: Math.ceil((hi + 0.5) / step) * step };
};

// the bands the BMI falls in, by the same limits the stats and the table use
const BANDS = [
	{ name: "underweight", from: Number.NEGATIVE_INFINITY, to: BMI_LIMITS.under },
	{ name: "overweight", from: BMI_LIMITS.over, to: BMI_LIMITS.obese },
	{ name: "obese", from: BMI_LIMITS.obese, to: Number.POSITIVE_INFINITY },
];

interface ChartsProps {
	metrics: BodyMetric[];
}

/**
 * The weight across the measurements: straight lines between the days actually
 * weighed, the days laid out as they fell, so a gap of months looks like months,
 * and the time since the last one shows too. With one height throughout, the BMI
 * is the same line in other units: its scale stands on the right, and the limit
 * where a band begins is drawn where it falls. Nothing is smoothed or invented.
 */
const HealthCharts: React.FC<ChartsProps> = ({ metrics }) => {
	const scriptorium = useTheme() === "scriptorium";
	const { ref, w, h } = useBox();
	const [lit, setLit] = useState<number | null>(null);

	// oldest first, and only the measurements that carry a weight
	const points = [...metrics]
		.reverse()
		.filter((m) => m.weight_kg !== null)
		.map((m) => ({ ...m, t: dayOf(m.date), kg: m.weight_kg as number }));
	const drawn = points.length > 1 && w > 0 && h > 0;

	// one height in every measurement: the BMI is the weight over its square
	const heights = new Set(points.map((p) => p.height_cm));
	const only = heights.size === 1 ? [...heights][0] : null;
	const sq = only ? (only / 100) ** 2 : null;

	const kgs = points.map((p) => p.kg);
	const { step, min, max } = kgScale(Math.min(...kgs), Math.max(...kgs));

	const now = new Date();
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
	const t0 = points[0]?.t ?? today;
	const last = points[points.length - 1]?.t ?? today;
	const t1 = Math.max(last, today);

	const x0 = 46;
	const x1 = Math.max(x0 + 160, w - (sq ? 50 : 12));
	const pad = 14;
	const top = 30;
	const base = Math.max(top + 80, h - 36);
	const x = (t: number) => x0 + pad + ((t - t0) / Math.max(DAY, t1 - t0)) * (x1 - x0 - 2 * pad);
	const y = (kg: number) => base - ((kg - min) / (max - min)) * (base - top);

	const kgTicks: number[] = [];
	for (let v = min; v <= max + 1e-9; v += step) kgTicks.push(Math.round(v * 10) / 10);

	// the BMI scale, at round values within the weight scale's reach
	const bmiTicks: number[] = [];
	if (sq) {
		const lo = min / sq;
		const hi = max / sq;
		const bs = [0.5, 1, 2, 5].find((s) => (hi - lo) / s <= 6) ?? 10;
		for (let b = Math.ceil(lo / bs) * bs; b <= hi + 1e-9; b += bs) bmiTicks.push(Math.round(b * 10) / 10);
	}

	// the first of each month in the range, thinned to keep their names apart
	const months: number[] = [];
	for (let d = new Date(new Date(t0).getFullYear(), new Date(t0).getMonth() + 1, 1); d.getTime() <= t1; d.setMonth(d.getMonth() + 1))
		months.push(d.getTime());
	const room = Math.max(1, Math.floor((x1 - x0) / 64));
	const every = Math.ceil(months.length / room) || 1;
	const shownMonths = months.filter((_, i) => i % every === 0);
	const monthName = (t: number, i: number) => {
		const d = new Date(t);
		const name = d.getMonth() === 0 || i === 0 ? `${MONTHS[d.getMonth()]} ${d.getFullYear()}` : MONTHS[d.getMonth()];
		return scriptorium ? name : name.toUpperCase();
	};

	const quiet = Math.round((today - last) / DAY);
	const sinceRoom = x(today) - x(last);
	const lastDate = new Date(last);

	const latest = points[points.length - 1];
	const p = lit === null ? null : points[lit];
	const before = lit === null || lit === 0 ? null : points[lit - 1];
	const change = p && before ? Math.round((p.kg - before.kg) * 10) / 10 : null;
	const band = (bmi: number | null) => (bmi ? bmiCategory(bmi).label.toLowerCase() : "none");

	return (
		<section className="hl-card hl-chart">
			<div className="hl-chart-head">
				<div className="hl-card-title">
					<h2>{COPY.health.weightTitle}</h2>
				</div>
				{only && points.length > 1 && <span className="hl-chart-note">BMI at {only} cm</span>}
			</div>

			<div className={`hl-plot${points.length > 1 ? "" : " is-empty"}`} ref={ref}>
				{points.length < 2 && <p className="hl-empty">Log at least two measurements to see the course.</p>}

				{drawn && (
					<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Weight across the measurements">
						{sq &&
							BANDS.map((b) => {
								const lo = Math.max(min, b.from * sq);
								const hi = Math.min(max, b.to * sq);
								return (
									hi > lo && (
										<rect
											key={b.name}
											x={x0}
											y={y(hi)}
											width={x1 - x0}
											height={y(lo) - y(hi)}
											className={`hl-wash is-${b.name}`}
										/>
									)
								);
							})}

						{kgTicks.map((v) => (
							<g key={v}>
								<line x1={x0 - 6} y1={y(v)} x2={x1} y2={y(v)} className={v === min ? "yr-base" : "yr-rule"} />
								<text x={x0 - 12} y={y(v) + 5} className="yr-scale">
									{v}
								</text>
							</g>
						))}
						<text x={x0 - 12} y={top - 16} className="yr-scale is-unit">
							{scriptorium ? "kg" : "KG"}
						</text>

						{sq && (
							<>
								{bmiTicks.map((b) => (
									<g key={b}>
										<line x1={x1} y1={y(b * sq)} x2={x1 + 5} y2={y(b * sq)} className="hl-bmi-tick" />
										<text x={x1 + 10} y={y(b * sq) + 5} className="yr-scale is-bmi">
											{b}
										</text>
									</g>
								))}
								<text x={x1 + 10} y={top - 16} className="yr-scale is-bmi is-unit">
									BMI
								</text>
								{[
									{ at: BMI_LIMITS.under, name: "underweight", text: `underweight below BMI ${BMI_LIMITS.under}` },
									{ at: BMI_LIMITS.over, name: "overweight", text: `overweight from BMI ${BMI_LIMITS.over}` },
									{ at: BMI_LIMITS.obese, name: "obese", text: `obese from BMI ${BMI_LIMITS.obese}` },
								]
									.filter((l) => l.at * sq > min && l.at * sq < max)
									.map((l) => (
										<g key={l.name} className={`is-${l.name}`}>
											<line x1={x0} y1={y(l.at * sq)} x2={x1} y2={y(l.at * sq)} className="hl-limit" />
											<text
												x={x1 - 10}
												y={l.name === "underweight" ? y(l.at * sq) + 17 : y(l.at * sq) - 7}
												className="hl-limit-label"
											>
												{l.text}
											</text>
										</g>
									))}
							</>
						)}

						{shownMonths.map((t, i) => (
							<text key={t} x={x(t)} y={base + 24} className="yr-month">
								{monthName(t, i)}
							</text>
						))}

						{/* today, and the stretch since the last weighing when it has gone long */}
						{today > last && (
							<>
								<line x1={x(today)} y1={top - 4} x2={x(today)} y2={base} className="hl-today" />
								<text x={x(today) - 6} y={top - 16} className="hl-today-label">
									today
								</text>
							</>
						)}
						{quiet >= 14 && sinceRoom > 150 && (
							<text x={(x(last) + x(today)) / 2} y={base - 14} className="yr-nothing">
								nothing logged since {lastDate.getDate()} {MONTHS[lastDate.getMonth()]}
							</text>
						)}

						{p && <line x1={x(p.t)} y1={top - 6} x2={x(p.t)} y2={base} className="yr-guide" />}

						<polyline
							points={points.map((q) => `${x(q.t).toFixed(1)},${y(q.kg).toFixed(1)}`).join(" ")}
							className="yr-line is-weight"
						/>
						{points.map((q, i) => {
							const px = x(q.t);
							const py = y(q.kg);
							const r = i === lit ? 6.5 : 5;
							const cls = `yr-point is-weight${q === latest ? " is-latest" : ""}`;
							return scriptorium ? (
								<circle key={q.id} cx={px} cy={py} r={r - 1.5} className={cls} />
							) : (
								<path key={q.id} d={`M${px} ${py - r} L${px + r} ${py} L${px} ${py + r} L${px - r} ${py} Z`} className={cls} />
							);
						})}

						<text
							x={x(latest.t)}
							y={y(latest.kg) - 13}
							className={`hl-latest${x(latest.t) > x1 - 40 ? " is-end" : ""}`}
						>
							{one(latest.kg)} kg
						</text>

						{points.map((q, i) => {
							const left = i === 0 ? x0 : (x(points[i - 1].t) + x(q.t)) / 2;
							const right = i === points.length - 1 ? x1 : (x(q.t) + x(points[i + 1].t)) / 2;
							return (
								<rect
									key={q.id}
									x={left}
									y={top - 6}
									width={Math.max(1, right - left)}
									height={base - top + 6}
									className="yr-hit"
									onMouseEnter={() => setLit(i)}
									onMouseLeave={() => setLit(null)}
								/>
							);
						})}
					</svg>
				)}

				{drawn && p && (
					<div className="yr-note" style={{ left: Math.min(Math.max(x(p.t), x0 + 150), x1 - 150), top: -6 }}>
						<b>{formatDate(p.date)}</b>
						<span>{one(p.kg)} kg</span>
						{change !== null && before && (
							<span className="is-change">
								{change > 0 ? "+" : change < 0 ? "−" : "±"}
								{one(Math.abs(change))} kg since {formatDate(before.date).slice(0, 5)}
							</span>
						)}
						{p.bmi !== null && <span className={`is-${band(p.bmi)}`}>BMI {p.bmi}</span>}
						{p.waist_cm !== null && <span>waist {p.waist_cm} cm</span>}
					</div>
				)}
			</div>
		</section>
	);
};

export default HealthCharts;
