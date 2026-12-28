import type React from "react";
import type { PlannerBlock, PlannerSettings } from "../../services/db/planner";
import type { Theme } from "../../services/theme";
import { pt, sector } from "../art/geometry";
import { RING, toneFor } from "../art/palette";
import { hhmm } from "./words";

interface DayRingProps {
	theme: Theme;
	settings: PlannerSettings;
	blocks: PlannerBlock[];
	/** minutes after midnight; null when the ring shows a day other than today */
	nowMin: number | null;
	/** a word under the time: what the hour is for */
	state: string;
}

const f = (n: number) => Number(n.toFixed(1));

// the 24 hours, and the eight roundels of the rose's heart
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const ROUNDELS = [0, 1, 2, 3, 4, 5, 6, 7];

// Cathedral: a rose window that keeps time. Hours already gone are unlit, the
// current one glows, and the beads round the rim go dark as the day is spent.
const RoseWindow: React.FC<Omit<DayRingProps, "theme">> = ({ settings, blocks, nowMin, state }) => {
	const cx = 220;
	const cy = 220;
	const tone = RING.cathedral;
	const live = nowMin !== null;
	const now = nowMin ?? 0;
	const hour = Math.floor(now / 60);
	const fastEnd = settings.fasting_start + settings.fasting_minutes;
	const sleepEnd = settings.sleep_start + settings.sleep_minutes;

	return (
		<svg className="day-ring is-rose" viewBox="0 0 440 440" role="img">
			<title>{live ? `The day so far, ${hhmm(now)}` : "The day's plan"}</title>
			<circle cx={cx} cy={cy} r="214" className="rose-stone" />
			{HOURS.map((i) => {
				const [x, y] = pt(cx, cy, 200, i * 60 + 30);
				const gone = live && i * 60 + 30 < now;
				return (
					<g key={`bead${i}`}>
						<circle cx={f(x)} cy={f(y)} r={i % 6 === 0 ? 12 : 10} className="rose-bead" />
						<circle cx={f(x)} cy={f(y)} r={i % 6 === 0 ? 5.5 : 4.5} fill={gone ? "#5a4a26" : "#d9a72e"} />
					</g>
				);
			})}
			{HOURS.map((i) => (
				<path
					key={`pane${i}`}
					d={sector(cx, cy, 128, 186, i * 60, i * 60 + 60)}
					fill={i % 2 ? "#1d2737" : "#243042"}
					className="rose-lead"
				/>
			))}
			<path d={sector(cx, cy, 128, 186, settings.sleep_start, sleepEnd)} fill={tone.sleep} className="rose-lead" />
			{blocks.map((b) => (
				<path
					key={b.id}
					d={sector(cx, cy, 128, 186, b.start_minutes, b.end_minutes)}
					fill={toneFor("cathedral", b.color)}
					className="rose-lead"
				/>
			))}
			<path d={sector(cx, cy, 110, 124, settings.fasting_start, fastEnd)} fill={tone.fast} className="rose-lead is-thin" />
			{live && now > 0 && <path d={sector(cx, cy, 108, 188, 0, now)} className="rose-spent" />}
			{live && (
				<path d={sector(cx, cy, 128, 186, hour * 60, hour * 60 + 60)} className="rose-lit rose-lead" />
			)}
			{HOURS.map((i) => {
				const [x1, y1] = pt(cx, cy, 128, i * 60);
				const [x2, y2] = pt(cx, cy, 186, i * 60);
				return <line key={`mull${i}`} x1={f(x1)} y1={f(y1)} x2={f(x2)} y2={f(y2)} className="rose-mullion" />;
			})}
			<circle cx={cx} cy={cy} r="106" className="rose-inner" />
			{ROUNDELS.map((i) => {
				const [x, y] = pt(cx, cy, 76, i * 180);
				return (
					<circle
						key={`roundel${i}`}
						cx={f(x)}
						cy={f(y)}
						r="25"
						fill={i % 2 ? "#8e1a2e" : "#a87410"}
						className="rose-roundel"
					/>
				);
			})}
			<circle cx={cx} cy={cy} r="50" className="rose-boss" />
			<text x={cx} y={cy + 4} className="rose-time">
				{live ? hhmm(now) : "24h"}
			</text>
			<text x={cx} y={cy + 26} className="rose-state">
				{state}
			</text>
		</svg>
	);
};

const NUMERALS: [string, number, "middle" | "start" | "end"][] = [
	["0", 0, "middle"],
	["VI", 360, "start"],
	["XII", 720, "middle"],
	["XVIII", 1080, "end"],
];

// Scriptorium: a horologium drawn on the page. The hours already spent are
// washed back into the vellum; the hand points at now.
const Horologium: React.FC<Omit<DayRingProps, "theme">> = ({ settings, blocks, nowMin, state }) => {
	const c = 135;
	const tone = RING.scriptorium;
	const live = nowMin !== null;
	const now = nowMin ?? 0;
	const fastEnd = settings.fasting_start + settings.fasting_minutes;
	const sleepEnd = settings.sleep_start + settings.sleep_minutes;
	const [nx, ny] = pt(c, c, 106, now);

	return (
		<svg className="day-ring is-dial" viewBox="-60 -20 390 326" role="img">
			<title>{live ? `The day so far, ${hhmm(now)}` : "The day's plan"}</title>
			<circle cx={c} cy={c} r="128" className="dial-ink" strokeWidth="1.3" />
			<circle cx={c} cy={c} r="122" className="dial-ink" strokeWidth=".6" />
			{HOURS.map((h) => {
				const [x1, y1] = pt(c, c, 122, h * 60);
				const [x2, y2] = pt(c, c, h % 6 ? 116 : 107, h * 60);
				return (
					<line
						key={`tick${h}`}
						x1={f(x1)}
						y1={f(y1)}
						x2={f(x2)}
						y2={f(y2)}
						className="dial-ink"
						strokeWidth={h % 6 ? 0.7 : 1.5}
					/>
				);
			})}
			<path d={sector(c, c, 82, 102, settings.sleep_start, sleepEnd)} fill={tone.sleep} opacity=".9" />
			{blocks.map((b) => (
				<path
					key={b.id}
					d={sector(c, c, 82, 102, b.start_minutes, b.end_minutes)}
					fill={toneFor("scriptorium", b.color)}
					opacity=".9"
				/>
			))}
			<path d={sector(c, c, 70, 76, settings.fasting_start, fastEnd)} fill={tone.fast} />
			{live && now > 0 && <path d={sector(c, c, 66, 106, 0, now)} className="dial-spent" />}
			{NUMERALS.map(([t, m, anchor]) => {
				const [x, y] = pt(c, c, 136, m);
				return (
					<text key={t} x={f(x)} y={f(y + 6)} textAnchor={anchor} className="dial-numeral">
						{t}
					</text>
				);
			})}
			{live && <line x1={c} y1={c} x2={f(nx)} y2={f(ny)} className="dial-hand" />}
			<circle cx={c} cy={c} r="5" className="dial-pin" />
			<text x={c} y="172" className="dial-time">
				{live ? hhmm(now) : "24h"}
			</text>
			<text x={c} y="192" className="dial-state">
				{state}
			</text>
		</svg>
	);
};

const DayRing: React.FC<DayRingProps> = ({ theme, ...rest }) =>
	theme === "cathedral" ? <RoseWindow {...rest} /> : <Horologium {...rest} />;

export default DayRing;
