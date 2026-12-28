import type React from "react";
import { useId } from "react";
import { chamfer, leadNet, pointed, quarries, tudor } from "./geometry";

/** an id safe to use inside url(#…) */
export const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, "");

// ── Cathedral ────────────────────────────────────────────────────────────────

/** a small rose window: the Cathedral's home mark */
export const RoseMark: React.FC<{ size?: number }> = ({ size = 20 }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="rose-mark">
		<circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1.4" />
		{Array.from({ length: 8 }, (_, k) => {
			const a = (k / 8) * Math.PI * 2;
			return (
				<circle
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed ornament
					key={k}
					cx={12 + Math.cos(a) * 6}
					cy={12 + Math.sin(a) * 6}
					r="2.6"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.1"
				/>
			);
		})}
		<circle cx="12" cy="12" r="2" fill="currentColor" />
	</svg>
);

/** dressed stone with chamfered corners and a fine inner line */
export const stonePanel = (c = 20) => (w: number, h: number) => (
	<>
		<path d={chamfer(w, h, c, 1)} className="stone-face" />
		<path d={chamfer(w, h, c - 4, 7)} className="stone-line" />
	</>
);

/** a low Tudor arch for the week's days */
export const tudorCell = (w: number, h: number) => (
	<>
		<path d={tudor(w, h, 34, 1)} className="cell-face" />
		<path d={tudor(w, h, 34, 6)} className="cell-line" />
	</>
);

/** a pointed tab marking the page you're on */
export const archTab = (w: number, h: number) => (
	<>
		<path d={pointed(w, h + 2, 1, 0.9).d} className="tab-face" />
		<rect x="0" y={h - 3} width={w} height="3" className="tab-sill" />
	</>
);

interface GlassProps {
	w: number;
	h: number;
	color: string;
	step?: number;
	seed?: number;
}

/** glass filling a w×h box: one colour, quarries of uneven tint, and their leads */
export const Glass: React.FC<GlassProps> = ({ w, h, color, step = 24, seed = 1 }) => (
	<g>
		<rect width={w} height={h} fill={color} />
		{quarries(w, h, step, seed).map((q) => (
			<path key={q.d} d={q.d} fill={q.fill} />
		))}
		<path d={leadNet(w, h, step)} className="lead" />
		<rect width={w} height={h} className="glass-dim" />
	</g>
);

// ── Scriptorium ──────────────────────────────────────────────────────────────

/**
 * An illuminated initial: a pigment ground with white penwork and a gold-leaf
 * letter, or, for gold, a burnished gold ground with a lapis letter.
 */
export const Initial: React.FC<{ letter: string; pigment: string; size: number }> = ({
	letter,
	pigment,
	size,
}) => {
	const id = useSvgId();
	const gold = pigment === "gold";
	const dots: React.ReactNode[] = [];
	for (let k = 0; k < 4; k++) {
		const p = 9 + k * 27;
		for (const [x, y] of [
			[p, 7],
			[p, 93],
			[7, p],
			[93, p],
		])
			dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />);
	}
	return (
		<svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="initial">
			<defs>
				<linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor="#8a6618" />
					<stop offset=".3" stopColor="#e8c766" />
					<stop offset=".5" stopColor="#a8822a" />
					<stop offset=".72" stopColor="#f2d67c" />
					<stop offset="1" stopColor="#8f6c1c" />
				</linearGradient>
				<filter id={`${id}f`}>
					<feTurbulence baseFrequency="1.4" numOctaves="2" seed={letter.charCodeAt(0)} />
					<feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .05  0 0 0 -1.4 1" />
					<feComposite in2="SourceGraphic" operator="in" />
					<feBlend in2="SourceGraphic" mode="multiply" />
				</filter>
			</defs>
			<rect
				x="2"
				y="2"
				width="96"
				height="96"
				fill={gold ? `url(#${id}g)` : pigment}
				filter={gold ? `url(#${id}f)` : undefined}
				stroke="#6b4e14"
				strokeWidth="2"
			/>
			<rect x="12" y="12" width="76" height="76" fill="none" stroke={gold ? "#6b4e14" : "#e9d9b0"} strokeWidth="1" opacity=".7" />
			<g fill={gold ? "#6b4e14" : "#efe3c4"} opacity=".85">
				{dots}
			</g>
			<text
				x="50"
				y="76"
				textAnchor="middle"
				fontFamily="IM Fell English"
				fontSize="74"
				fill={gold ? "#2b4a8b" : `url(#${id}g)`}
				filter={gold ? undefined : `url(#${id}f)`}
				stroke={gold ? "#1b2f5c" : "#6b4e14"}
				strokeWidth="1.2"
			>
				{letter}
			</text>
		</svg>
	);
};

/** a standing goose facing left, drawn like a drollery in the margin */
export const Goose: React.FC<{ size?: number; className?: string }> = ({ size = 96, className }) => {
	const line = "#2a1f16";
	const beak = "#a8301f";
	const lw = 3.4;
	return (
		<svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true" className={className}>
			<path
				d="M48 46 C52 36 70 33 74 45 C77 56 72 72 74 88 C76 102 92 110 112 108 C140 104 168 110 188 115 L184 128 C178 150 150 164 116 164 C90 164 70 152 66 134 C63 118 60 100 58 84 C57 72 58 62 52 58 Z"
				fill="#f1e6ca"
				stroke={line}
				strokeWidth={lw}
				strokeLinejoin="round"
			/>
			<path
				d="M92 124 C110 110 150 110 178 121 C162 136 128 146 101 142 C92 140 88 132 92 124 Z"
				fill="#e0d0ab"
				stroke={line}
				strokeWidth={lw * 0.8}
				strokeLinejoin="round"
			/>
			<path
				d="M108 131 C126 125 148 123 166 124 M112 138 C128 133 146 131 158 131"
				fill="none"
				stroke={line}
				strokeWidth={lw * 0.5}
				strokeLinecap="round"
			/>
			<path d="M30 52 L49 45 L53 57 Z" fill={beak} stroke={line} strokeWidth={lw * 0.8} strokeLinejoin="round" />
			<circle cx="61" cy="47" r="2.6" fill={line} />
			<path d="M112 163 L110 184 M128 162 L131 184" stroke={beak} strokeWidth={lw * 1.3} strokeLinecap="round" />
			<path
				d="M99 187 L111 183 L119 188 Z M123 187 L134 183 L143 188 Z"
				fill={beak}
				stroke={line}
				strokeWidth={lw * 0.6}
				strokeLinejoin="round"
			/>
		</svg>
	);
};
