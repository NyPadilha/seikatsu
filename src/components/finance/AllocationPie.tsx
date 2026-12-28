import type React from "react";
import { useState } from "react";
import { useTheme } from "../../hooks/useTheme";
import { centsToBrl } from "../../services/formats";
import { leadNet, pt, quarryLayers, slice } from "../art/geometry";
import { useSvgId } from "../art/Ornaments";

export interface PieDatum {
	name: string;
	value: number; // cents
	tone: string; // a deep glass or a pigment, already told in the theme's material
	blank?: boolean; // money no group took: clear glass, or bare vellum
}

interface AllocationPieProps {
	title: string;
	data: PieDatum[];
	hub: string; // what the middle says, "R$ 2.650"
	hubNote: string; // and under it, "planned"
	note?: string; // a line under the title
	// which pane is lit, when the page keeps it (a key beside the wheel lights it too)
	lit?: number | null;
	onLight?: (k: number | null) => void;
}

interface Part extends PieDatum {
	f0: number;
	f1: number;
	share: number;
}

const C = 150;

// one sheet of quarries and leads for every pane: the glass is cut once
const QUARRIES = quarryLayers(300, 300, 16, 7);
const LEADS = leadNet(300, 300, 16);

const at = (r: number, f: number) => pt(C, C, r, f * 1440);
const middle = (p: Part, r: number) => at(r, (p.f0 + p.f1) / 2);
const pct = (p: Part) => `${Math.round(p.share * 100)}%`;

// a word too long for the hub is drawn narrower rather than spilling onto the glass
const fit = (s: string, max: number, em: number) =>
	s.length * em > max ? { textLength: max, lengthAdjust: "spacingAndGlyphs" as const } : {};

// a band between two circles, for clipping the glass to the ring
const ring = (r1: number, r2: number) =>
	`M${C - r2} ${C} a${r2} ${r2} 0 1 0 ${2 * r2} 0 a${r2} ${r2} 0 1 0 ${-2 * r2} 0 Z ` +
	`M${C - r1} ${C} a${r1} ${r1} 0 1 0 ${2 * r1} 0 a${r1} ${r1} 0 1 0 ${-2 * r1} 0 Z`;

interface DrawProps {
	id: string;
	parts: Part[];
	lit: number | null;
	top: string;
	sub: string;
	small: boolean;
	onLight: (k: number | null) => void;
}

// the panes answer to the pointer: the one under it names itself in the middle
const Hits: React.FC<{ parts: Part[]; r1: number; r2: number; onLight: (k: number | null) => void }> = ({
	parts,
	r1,
	r2,
	onLight,
}) => (
	<>
		{parts.map((p, k) => (
			<path
				key={p.name}
				d={slice(C, C, r1, r2, p.f0, p.f1)}
				className="pie-hit"
				onMouseEnter={() => onLight(k)}
				onMouseLeave={() => onLight(null)}
			/>
		))}
	</>
);

/**
 * A rose window: each group a pane of its glass between the leads, the
 * month's untouched money in clear grisaille, a ring of stone bosses round it.
 */
const RoseWindow: React.FC<DrawProps> = ({ id, parts, lit, top, sub, small, onLight }) => (
	<>
		<defs>
			<clipPath id={`${id}r`}>
				<path d={ring(54, 130)} clipRule="evenodd" />
			</clipPath>
		</defs>
		<circle cx={C} cy={C} r={148} className="rose-stone" />
		{parts.length === 0 && <path d={ring(54, 130)} className="rose-dark" fillRule="evenodd" />}
		{parts.map((p) => (
			<path key={p.name} d={slice(C, C, 54, 130, p.f0, p.f1)} fill={p.blank ? "#6f7477" : p.tone} />
		))}
		<g clipPath={`url(#${id}r)`} className="rose-glass">
			{QUARRIES.map((q) => (
				<path key={q.fill} d={q.d} fill={q.fill} />
			))}
			<path d={LEADS} className="rose-net" />
		</g>
		{lit !== null && parts[lit] && (
			<path d={slice(C, C, 54, 130, parts[lit].f0, parts[lit].f1)} className="rose-lit" />
		)}
		{parts.length > 1 &&
			parts.map((p) => {
				const [x1, y1] = at(54, p.f0);
				const [x2, y2] = at(130, p.f0);
				return <line key={p.name} x1={x1} y1={y1} x2={x2} y2={y2} className="rose-lead" />;
			})}
		<circle cx={C} cy={C} r={130} className="rose-came" />
		{Array.from({ length: 24 }, (_, i) => {
			const [x, y] = pt(C, C, 139, i * 60);
			// biome-ignore lint/suspicious/noArrayIndexKey: a fixed ring of bosses
			return <circle key={i} cx={x} cy={y} r={5} className="rose-boss" />;
		})}
		<circle cx={C} cy={C} r={54} className="rose-hub" />
		{parts.map((p) => {
			if (p.share <= 0.05) return null;
			const [x, y] = middle(p, 92);
			return (
				<text key={p.name} x={x} y={y + 6} className="rose-pct">
					{pct(p)}
				</text>
			);
		})}
		<text x={C} y={C + 3} className={`rose-hub-top${small ? " is-small" : ""}`} {...fit(top, 98, small ? 8.6 : 10)}>
			{top}
		</text>
		<text x={C} y={C + 22} className="rose-hub-sub" {...fit(sub, 94, 6.2)}>
			{sub}
		</text>
		<Hits parts={parts} r1={54} r2={130} onLight={onLight} />
	</>
);

/**
 * A volvelle, the paper wheel of old manuscripts: a ring of ticks counted to a
 * hundred, the shares coloured by hand, and the untouched money left as bare,
 * hatched vellum.
 */
const Volvelle: React.FC<DrawProps> = ({ id, parts, lit, top, sub, small, onLight }) => (
	<>
		<defs>
			<pattern id={`${id}h`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
				<line x1="0" y1="0" x2="0" y2="6" stroke="#2a1f16" strokeWidth=".7" opacity=".55" />
			</pattern>
			<pattern id={`${id}w`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
				<line x1="0" y1="0" x2="0" y2="4" stroke="#000" strokeWidth=".6" opacity=".14" />
			</pattern>
		</defs>
		<circle cx={C} cy={C} r={146} className="vv-rim" />
		<circle cx={C} cy={C} r={128} className="vv-face" />
		{Array.from({ length: 100 }, (_, i) => {
			const len = i % 25 === 0 ? 12 : i % 5 === 0 ? 8 : 4;
			const [x1, y1] = pt(C, C, 128, i * 14.4);
			const [x2, y2] = pt(C, C, 128 + len, i * 14.4);
			return (
				<line
					// biome-ignore lint/suspicious/noArrayIndexKey: a fixed ring of ticks
					key={i}
					x1={x1}
					y1={y1}
					x2={x2}
					y2={y2}
					className={i % 5 ? "vv-tick" : "vv-tick is-five"}
				/>
			);
		})}
		{[0, 25, 50, 75].map((n) => {
			const [x, y] = pt(C, C, 136, n * 14.4 + 40);
			return (
				<text key={n} x={x} y={y + 4} className="vv-count">
					{n}
				</text>
			);
		})}
		{parts.map((p) => {
			const d = slice(C, C, 44, 122, p.f0, p.f1);
			return p.blank ? (
				<path key={p.name} d={d} fill={`url(#${id}h)`} className="vv-edge" />
			) : (
				<g key={p.name}>
					<path d={d} fill={p.tone} opacity=".9" />
					<path d={d} fill={`url(#${id}w)`} />
					<path d={d} fill="none" className="vv-edge" />
				</g>
			);
		})}
		{lit !== null && parts[lit] && (
			<path d={slice(C, C, 44, 122, parts[lit].f0, parts[lit].f1)} className="vv-lit" />
		)}
		<circle cx={C} cy={C} r={44} className="vv-hub" />
		<circle cx={C} cy={C} r={40} className="vv-hub-line" />
		{parts.map((p) => {
			if (p.share <= 0.05) return null;
			const [x, y] = middle(p, 84);
			return (
				<text key={p.name} x={x} y={y + 6} className={`vv-pct${p.blank ? " is-blank" : ""}`}>
					{pct(p)}
				</text>
			);
		})}
		<text x={C} y={C + 2} className={`vv-hub-top${small ? " is-small" : ""}`} {...fit(top, 80, small ? 8.2 : 9.6)}>
			{top}
		</text>
		<text x={C} y={C + 20} className="vv-hub-sub" {...fit(sub, 76, 6.2)}>
			{sub}
		</text>
		<Hits parts={parts} r1={44} r2={122} onLight={onLight} />
	</>
);

const AllocationPie: React.FC<AllocationPieProps> = ({ title, data, hub, hubNote, note, lit: held, onLight }) => {
	const theme = useTheme();
	const id = useSvgId();
	const [own, setOwn] = useState<number | null>(null);
	const lit = held === undefined ? own : held;
	const light = onLight ?? setOwn;

	const total = data.reduce((s, d) => s + Math.max(d.value, 0), 0);
	let f = 0;
	const parts: Part[] = [];
	if (total > 0)
		for (const d of data) {
			if (d.value <= 0) continue;
			const share = d.value / total;
			parts.push({ ...d, f0: f, f1: f + share, share });
			f += share;
		}

	const shown = lit === null ? null : parts[lit];
	const draw: DrawProps = {
		id,
		parts,
		lit,
		top: shown ? centsToBrl(shown.value) : hub,
		sub: shown ? shown.name : hubNote,
		small: Boolean(shown),
		onLight: light,
	};

	return (
		<figure className="fn-pie">
			<figcaption>
				{title}
				{note && <small>{note}</small>}
			</figcaption>
			<svg viewBox="0 0 300 300" role="img" aria-label={`${title}: ${parts.map((p) => `${p.name} ${pct(p)}`).join(", ")}`}>
				{theme === "scriptorium" ? <Volvelle {...draw} /> : <RoseWindow {...draw} />}
			</svg>
		</figure>
	);
};

export default AllocationPie;
