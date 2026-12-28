import type React from "react";
import { useMemo, useState } from "react";
import { useBox } from "../../hooks/useBox";
import { useTheme } from "../../hooks/useTheme";
import { centsToBrl } from "../../services/formats";
import { leadNet, quarryLayers } from "../art/geometry";
import { useSvgId } from "../art/Ornaments";
import { reais } from "./tones";

export interface TrendSeries {
	key: string;
	name: string;
	values: number[]; // cents, one for each label
	tone: string;
	strong?: boolean; // the line the chart is about: heavier, its points marked
	dashed?: boolean; // a yardstick to measure it by
}

interface TrendChartProps {
	title: string;
	aside?: string; // a word beside the title: the period it covers
	labels: string[];
	// where each label stands in time (months counted from any start); left out, they are evenly spaced
	at?: number[];
	series: TrendSeries[];
	// the ground between two of the lines: kept where the first runs above
	band?: { over: string; under: string };
	className?: string;
}

const STEPS = [
	10000, 20000, 25000, 50000, 100000, 200000, 250000, 500000, 1000000, 2000000, 2500000, 5000000, 10000000,
	20000000, 25000000, 50000000, 100000000,
];

// a scale that ends on round figures, in five steps or fewer; it starts from zero
// unless the lines all sit far above it, where zero would only press them together
const scaleFor = (lo: number, hi: number) => {
	const step = STEPS.find((s) => Math.max(hi - lo, 1) / s <= 5) ?? 250000000;
	return { step, min: Math.floor(lo / step) * step, max: Math.max(Math.ceil(hi / step) * step, step) };
};

type Pt = [number, number];
const poly = (pts: Pt[]) => `M${pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L")} Z `;

// the ground between two lines, cut where they cross: kept, or lost
const ground = (xs: number[], over: number[], under: number[], y: (v: number) => number) => {
	let kept = "";
	let lost = "";
	for (let k = 0; k + 1 < xs.length; k++) {
		const [xa, xb] = [xs[k], xs[k + 1]];
		const da = over[k] - under[k];
		const db = over[k + 1] - under[k + 1];
		if (da * db >= 0) {
			const p = poly([
				[xa, y(over[k])],
				[xb, y(over[k + 1])],
				[xb, y(under[k + 1])],
				[xa, y(under[k])],
			]);
			if (da + db >= 0) kept += p;
			else lost += p;
		} else {
			const t = da / (da - db);
			const xm = xa + t * (xb - xa);
			const ym = y(over[k] + t * (over[k + 1] - over[k]));
			const pa = poly([
				[xa, y(over[k])],
				[xm, ym],
				[xa, y(under[k])],
			]);
			const pb = poly([
				[xm, ym],
				[xb, y(over[k + 1])],
				[xb, y(under[k + 1])],
			]);
			if (da > 0) {
				kept += pa;
				lost += pb;
			} else {
				lost += pa;
				kept += pb;
			}
		}
	}
	return { kept, lost };
};

const toneVar = (tone: string) => ({ "--tone": tone }) as React.CSSProperties;

/**
 * Lines from month to month, straight: a curve would invent the days between.
 * The ground between two of them (what the portfolio made over what was put
 * in) is glass in the Cathedral and pen hatching on vellum; pointing at a
 * month names every figure it holds.
 */
const TrendChart: React.FC<TrendChartProps> = ({ title, aside, labels, at, series, band, className }) => {
	const theme = useTheme();
	const id = useSvgId();
	const { ref, w, h } = useBox();
	const [lit, setLit] = useState<number | null>(null);
	const scriptorium = theme === "scriptorium";

	const n = labels.length;
	const x0 = 96;
	const x1 = Math.max(x0 + 120, w - 24);
	const top = 34;
	const base = Math.max(top + 60, h - 40);
	const pos = at && at.length === n ? at : labels.map((_, i) => i);
	const span = n > 1 ? pos[n - 1] - pos[0] : 0;
	const pad = 40;
	const cx = (i: number) => (span > 0 ? x0 + pad + ((pos[i] - pos[0]) / span) * (x1 - x0 - 2 * pad) : (x0 + x1) / 2);
	const all = series.flatMap((s) => s.values);
	const lo = Math.min(...all);
	const hi = Math.max(...all);
	const { step, min, max } = scaleFor(lo > 0 && lo > (hi - lo) / 2 ? lo : Math.min(0, lo), Math.max(0, hi));
	const y = (v: number) => base - ((v - min) / (max - min)) * (base - top);

	const ticks: number[] = [];
	for (let v = min; v <= max; v += step) ticks.push(v);

	const xs = labels.map((_, i) => cx(i));
	const over = band && series.find((s) => s.key === band.over);
	const under = band && series.find((s) => s.key === band.under);
	const { kept, lost } = over && under ? ground(xs, over.values, under.values, y) : { kept: "", lost: "" };

	const glass = useMemo(() => (w > 0 && h > 0 ? quarryLayers(w, h, 12, 5) : []), [w, h]);
	const leads = useMemo(() => (w > 0 && h > 0 ? leadNet(w, h, 12) : ""), [w, h]);

	// month names thin out when they would crowd each other
	const gaps = xs.slice(1).map((v, i) => v - xs[i]);
	const every = gaps.length ? Math.max(1, Math.ceil(70 / Math.max(Math.min(...gaps), 1))) : 1;
	// the hit band of a month runs halfway to its neighbours
	const edge = (i: number) => (i <= 0 ? x0 : i >= n ? x1 : (xs[i - 1] + xs[i]) / 2);
	// a tick for every month the chart spans, so the months without a record show as gaps
	const months = at && span > 0 && span <= 60 ? Array.from({ length: span + 1 }, (_, k) => k) : [];
	const strong = series.find((s) => s.strong);
	const last = n - 1;

	const point = (px: number, py: number, key: string) =>
		scriptorium ? (
			<circle key={key} cx={px} cy={py} r={3.5} className="tc-point" />
		) : (
			<path key={key} d={`M${px} ${py - 5} L${px + 5} ${py} L${px} ${py + 5} L${px - 5} ${py} Z`} className="tc-point" />
		);

	return (
		<section className={`iv-panel tc-chart${className ? ` ${className}` : ""}`}>
			<header className="tc-head">
				<h2 className="iv-heading">{title}</h2>
				{aside && <em className="tc-aside">{aside}</em>}
				<ul className="tc-keys">
					{series.map((s) => (
						<li
							key={s.key}
							className={s.strong ? "is-strong" : s.dashed ? "is-dashed" : undefined}
							style={toneVar(s.tone)}
						>
							<i />
							{s.name}
						</li>
					))}
				</ul>
			</header>

			<div className="tc-plot" ref={ref}>
				{w > 0 && (
					<svg
						width={w}
						height={h}
						viewBox={`0 0 ${w} ${h}`}
						role="img"
						aria-label={`${title}: ${series.map((s) => s.name).join(", ")}, month by month`}
					>
						<defs>
							<clipPath id={`${id}k`}>
								<path d={kept || "M0 0Z"} />
							</clipPath>
							<clipPath id={`${id}l`}>
								<path d={lost || "M0 0Z"} />
							</clipPath>
							{scriptorium && (
								<>
									<pattern id={`${id}hk`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
										<line x1="0" y1="0" x2="0" y2="5" stroke="#3a7458" strokeWidth=".8" opacity=".7" />
									</pattern>
									<pattern id={`${id}hl`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
										<line x1="0" y1="0" x2="0" y2="5" stroke="#a8301f" strokeWidth=".8" opacity=".75" />
									</pattern>
								</>
							)}
						</defs>

						{ticks.map((v) => (
							<g key={v}>
								<line x1={x0 - 10} y1={y(v)} x2={x1} y2={y(v)} className={v === 0 ? "yr-base" : "yr-rule"} />
								<text x={x0 - 18} y={y(v) + 5} className="yr-scale">
									{v < 0 ? `−${reais(-v)}` : reais(v)}
								</text>
							</g>
						))}

						{scriptorium ? (
							<>
								<g clipPath={`url(#${id}k)`}>
									<rect width={w} height={h} className="yr-wash is-in" />
									<rect width={w} height={h} fill={`url(#${id}hk)`} />
								</g>
								<g clipPath={`url(#${id}l)`}>
									<rect width={w} height={h} className="yr-wash is-out" />
									<rect width={w} height={h} fill={`url(#${id}hl)`} />
								</g>
							</>
						) : (
							[
								["k", "is-in"],
								["l", "is-out"],
							].map(([k, cls]) => (
								<g key={k} clipPath={`url(#${id}${k})`} className="yr-glass tc-glass">
									<rect width={w} height={h} className={`yr-pane ${cls}`} />
									{glass.map((q) => (
										<path key={q.fill} d={q.d} fill={q.fill} />
									))}
									<path d={leads} className="yr-net" />
								</g>
							))
						)}

						{lit !== null && <line x1={cx(lit)} y1={top - 14} x2={cx(lit)} y2={base} className="yr-guide" />}

						{/* the yardsticks first, the line that matters over them */}
						{[...series]
							.sort((a, b) => Number(Boolean(a.strong)) - Number(Boolean(b.strong)))
							.map((s) => (
								<polyline
									key={s.key}
									points={s.values.map((v, i) => `${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
									className={`yr-line tc-line${s.strong ? " is-strong" : ""}${s.dashed ? " is-dashed" : ""}`}
									style={toneVar(s.tone)}
								/>
							))}

						{strong && (
							<g style={toneVar(strong.tone)}>
								{strong.values.map((v, i) => point(cx(i), y(v), `${i}`))}
								{n > 0 && (
									<text x={Math.min(cx(last), x1 - 46)} y={y(strong.values[last]) - 14} className="tc-end">
										{reais(strong.values[last])}
									</text>
								)}
							</g>
						)}

						{months.map((k) => {
							const mx = x0 + pad + (k / span) * (x1 - x0 - 2 * pad);
							return <line key={k} x1={mx} y1={base} x2={mx} y2={base + 6} className="tc-tick" />;
						})}

						{labels.map((label, i) =>
							(last - i) % every === 0 ? (
								<text key={label} x={cx(i)} y={base + 26} className={`yr-month${i === lit ? " is-now" : ""}`}>
									{scriptorium ? label : label.toUpperCase()}
								</text>
							) : null,
						)}

						{labels.map((label, i) => (
							<rect
								key={label}
								x={edge(i)}
								y={top - 14}
								width={edge(i + 1) - edge(i)}
								height={base - top + 14}
								className="yr-hit"
								onMouseEnter={() => setLit(i)}
								onMouseLeave={() => setLit(null)}
							/>
						))}
					</svg>
				)}

				{lit !== null && (
					<div
						className={`yr-note tc-note${cx(lit) > (x0 + x1) / 2 ? " is-left" : ""}`}
						style={{ left: cx(lit) + (cx(lit) > (x0 + x1) / 2 ? -16 : 16), top: top - 14 }}
					>
						<b>{labels[lit]}</b>
						{series.map((s) => (
							<span key={s.key} style={toneVar(s.tone)}>
								<i />
								{s.name}
								<strong>{centsToBrl(s.values[lit])}</strong>
							</span>
						))}
					</div>
				)}
			</div>
		</section>
	);
};

export default TrendChart;
