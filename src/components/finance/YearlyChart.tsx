import type React from "react";
import { useMemo, useState } from "react";
import { useBox } from "../../hooks/useBox";
import { useTheme } from "../../hooks/useTheme";
import { centsToBrl } from "../../services/formats";
import type { MonthlyChartData } from "../../types/IFinance";
import { leadNet, quarryLayers } from "../art/geometry";
import { useSvgId } from "../art/Ornaments";

const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

// a scale that ends on a round figure, in five steps or fewer
const scaleFor = (top: number) => {
	if (top <= 0) return { step: 100000, max: 400000 };
	const steps = [10000, 20000, 25000, 50000, 100000, 200000, 250000, 500000, 1000000, 2000000, 2500000, 5000000];
	const step = steps.find((s) => top / s <= 5) ?? 10000000;
	return { step, max: Math.ceil(top / step) * step };
};

const reais = (cents: number) => `R$ ${Math.round(cents / 100).toLocaleString("pt-BR")}`;

interface YearlyChartProps {
	year: number;
	data: MonthlyChartData[];
}

/**
 * The year as two lines, income and expenses, straight from month to month: a
 * curve would invent the days between. What lies between them is what was kept
 * (green) or overspent (red): glass in the Cathedral, pen hatching on vellum.
 * The lines start at the first month with anything recorded.
 */
const YearlyChart: React.FC<YearlyChartProps> = ({ year, data }) => {
	const theme = useTheme();
	const id = useSvgId();
	const { ref, w, h } = useBox();
	const [lit, setLit] = useState<number | null>(null);

	const inflow = data.reduce((s, d) => s + d.income, 0);
	const outflow = data.reduce((s, d) => s + d.expense, 0);
	const net = inflow - outflow;

	const today = new Date();
	const now = year === today.getFullYear() ? today.getMonth() : year < today.getFullYear() ? 11 : -1;
	const recorded = data.map((d) => d.income > 0 || d.expense > 0);
	const first = recorded.indexOf(true);
	const end = first < 0 ? -1 : Math.max(now, recorded.lastIndexOf(true));
	const span = first < 0 ? [] : data.slice(first, end + 1).map((d, k) => ({ ...d, i: first + k }));

	const x0 = 88;
	const x1 = Math.max(x0 + 120, w - 14);
	// room above the highest point for its label, and above that for the month note
	const top = 60;
	const base = Math.max(top + 60, h - 44);
	const gw = (x1 - x0) / 12;
	const cx = (i: number) => x0 + gw * i + gw / 2;
	const { step, max } = scaleFor(Math.max(0, ...span.map((d) => Math.max(d.income, d.expense))));
	const y = (c: number) => base - (c / max) * (base - top);

	// the ground between the two lines, cut where they cross
	const { kept, lost } = (() => {
		let kept = "";
		let lost = "";
		const poly = (pts: [number, number][]) => `M${pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L")} Z `;
		for (let k = 0; k + 1 < span.length; k++) {
			const a = span[k];
			const b = span[k + 1];
			const xa = cx(a.i);
			const xb = cx(b.i);
			const da = a.income - a.expense;
			const db = b.income - b.expense;
			if (da * db >= 0) {
				const p = poly([
					[xa, y(a.income)],
					[xb, y(b.income)],
					[xb, y(b.expense)],
					[xa, y(a.expense)],
				]);
				if (da + db >= 0) kept += p;
				else lost += p;
			} else {
				const t = da / (da - db);
				const xm = xa + t * (xb - xa);
				const ym = y(a.income + t * (b.income - a.income));
				const pa = poly([
					[xa, y(a.income)],
					[xm, ym],
					[xa, y(a.expense)],
				]);
				const pb = poly([
					[xm, ym],
					[xb, y(b.income)],
					[xb, y(b.expense)],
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
	})();

	const glass = useMemo(() => (w > 0 && h > 0 ? quarryLayers(w, h, 12, 3) : []), [w, h]);
	const leads = useMemo(() => (w > 0 && h > 0 ? leadNet(w, h, 12) : ""), [w, h]);

	const line = (key: "income" | "expense") =>
		span.map((d) => `${cx(d.i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");

	const deficits = span.filter((d) => d.expense > d.income);
	const worst = deficits.reduce<(typeof span)[number] | null>(
		(m, d) => (!m || d.expense - d.income > m.expense - m.income ? d : m),
		null,
	);

	const ticks: number[] = [];
	for (let v = 0; v <= max; v += step) ticks.push(v);

	const scriptorium = theme === "scriptorium";
	const litMonth = lit === null ? null : data[lit];

	return (
		<section className="fn-panel fn-year">
			<div className="fn-year-head">
				<h3 className="fn-heading">The year {year}</h3>
				<div className="fn-keys">
					<span className="is-in">
						<i />
						Income
					</span>
					<span className="is-out">
						<i />
						Expenses
					</span>
				</div>
				<div className="fn-totals">
					<span>
						In <strong className="is-income">{centsToBrl(inflow)}</strong>
					</span>
					<span>
						Out <strong className="is-expense">{centsToBrl(outflow)}</strong>
					</span>
					<span>
						Net{" "}
						<strong className={net < 0 ? "is-expense" : undefined}>
							{net < 0 ? "−" : ""}
							{centsToBrl(Math.abs(net))}
						</strong>
					</span>
				</div>
			</div>

			<div className="fn-year-plot" ref={ref}>
				{w > 0 && (
					<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Income and expenses through ${year}`}>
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
								<line x1={x0 - 10} y1={y(v)} x2={x1} y2={y(v)} className={v ? "yr-rule" : "yr-base"} />
								<text x={x0 - 18} y={y(v) + 5} className="yr-scale">
									{reais(v)}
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
								<g key={k} clipPath={`url(#${id}${k})`} className="yr-glass">
									<rect width={w} height={h} className={`yr-pane ${cls}`} />
									{glass.map((q) => (
										<path key={q.fill} d={q.d} fill={q.fill} />
									))}
									<path d={leads} className="yr-net" />
								</g>
							))
						)}

						{lit !== null && (
							<line x1={cx(lit)} y1={top - 10} x2={cx(lit)} y2={base} className="yr-guide" />
						)}

						{span.length > 0 && (
							<>
								<polyline points={line("income")} className="yr-line is-in" />
								<polyline points={line("expense")} className="yr-line is-out" />
							</>
						)}
						{span.map((d) =>
							(["income", "expense"] as const).map((key) => {
								const px = cx(d.i);
								const py = y(d[key]);
								const cls = `yr-point ${key === "income" ? "is-in" : "is-out"}`;
								return scriptorium ? (
									<circle key={`${d.i}${key}`} cx={px} cy={py} r={3.5} className={cls} />
								) : (
									<path
										key={`${d.i}${key}`}
										d={`M${px} ${py - 5} L${px + 5} ${py} L${px} ${py + 5} L${px - 5} ${py} Z`}
										className={cls}
									/>
								);
							}),
						)}

						{deficits.map((d) => {
							const long = scriptorium && d === worst;
							const text = long
								? `☞ ${centsToBrl(d.expense - d.income)} more out than in`
								: `−${centsToBrl(d.expense - d.income)}`;
							const half = text.length * 3.6;
							// the line's first month has only empty months to its left:
							// the label goes there, clear of the line climbing away
							const lead = d.i === first && span.length > 1;
							const px = lead
								? Math.max(cx(d.i) - 12, x0 + 2 * half)
								: Math.min(Math.max(cx(d.i), x0 + half), x1 - half);
							return (
								<text
									key={d.i}
									x={px}
									y={lead ? y(d.expense) + 5 : y(d.expense) - 12}
									className={`yr-deficit${lead ? " is-lead" : ""}`}
								>
									{text}
								</text>
							);
						})}

						{data.map((d, i) => (
							<g key={d.month}>
								<text
									x={cx(i)}
									y={base + 24}
									className={`yr-month${i === now ? " is-now" : ""}${now >= 0 && i > now ? " is-later" : ""}`}
								>
									{scriptorium ? d.month : d.month.toUpperCase()}
								</text>
								{i === now && (
									<text x={cx(i)} y={base + 41} className="yr-sofar">
										so far
									</text>
								)}
							</g>
						))}

						{first !== 0 && (
							<text
								x={first < 0 ? (x0 + x1) / 2 : cx((first - 1) / 2)}
								y={base - 22}
								className="yr-nothing"
							>
								{first < 0 ? "nothing recorded this year" : "nothing recorded yet"}
							</text>
						)}

						{span.map((d) => (
							<rect
								key={d.i}
								x={cx(d.i) - gw / 2}
								y={top - 10}
								width={gw}
								height={base - top + 10}
								className="yr-hit"
								onMouseEnter={() => setLit(d.i)}
								onMouseLeave={() => setLit(null)}
							/>
						))}
					</svg>
				)}

				{litMonth && lit !== null && (
					<div
						className="yr-note"
						style={{ left: Math.min(Math.max(cx(lit), x0 + 110), x1 - 110), top: 0 }}
					>
						<b>{MONTHS[lit]}</b>
						<span className="is-income">in {centsToBrl(litMonth.income)}</span>
						<span className="is-expense">out {centsToBrl(litMonth.expense)}</span>
					</div>
				)}
			</div>
		</section>
	);
};

export default YearlyChart;
