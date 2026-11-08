/** biome-ignore-all lint/a11y/noStaticElementInteractions: backdrop click closes the modal */
/** biome-ignore-all lint/a11y/useKeyWithClickEvents: backdrop click closes the modal */
/** biome-ignore-all lint/a11y/noLabelWithoutControl: the <select> inside each label is rendered by timeSelect() */
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNow } from "../../hooks/useNow";
import {
	createPlannerBlock,
	deletePlannerBlock,
	getAllPlannerBlocks,
	getPlannerSettings,
	type PlannerBlock,
	type PlannerMode,
	type PlannerSettings,
	savePlannerSettings,
} from "../../services/db/planner";
import { icon } from "../../services/icons";
import { COPY } from "../../services/copy";

// ─── ring geometry (256px box, taken from the design) ────────────────────────

const C = 128;

const GEO: { trackR: number; trackW: number; fastR: number; fastW: number; thin: number[]; dottedR: number | null; } = {
	trackR: 117.76,
	trackW: 15.36,
	fastR: 87.04,
	fastW: 11.52,
	thin: [125.44, 110.08],
	dottedR: null,
};

const polar = (r: number, angleDeg: number) => {
	const rad = ((angleDeg - 90) * Math.PI) / 180;
	return { x: C + r * Math.cos(rad), y: C + r * Math.sin(rad) };
};

const arcPath = (r: number, startMin: number, durationMin: number): string => {
	if (durationMin <= 0) return "";
	if (durationMin >= 1440) {
		const a = polar(r, 0);
		const b = polar(r, 180);
		return `M ${a.x} ${a.y} A ${r} ${r} 0 1 1 ${b.x} ${b.y} A ${r} ${r} 0 1 1 ${a.x} ${a.y}`;
	}
	const s = polar(r, (startMin / 1440) * 360);
	const e = polar(r, (((startMin + durationMin) / 1440) * 360) % 360);
	return `M ${s.x} ${s.y} A ${r} ${r} 0 ${durationMin > 720 ? 1 : 0} 1 ${e.x} ${e.y}`;
};

// ─── time helpers ────────────────────────────────────────────────────────────

const fmtMin = (min: number): string => {
	const h = Math.floor(min / 60) % 24;
	const m = min % 60;
	return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
};

const TIME_OPTS = Array.from({ length: 96 }, (_, i) => ({
	value: i * 15,
	label: fmtMin(i * 15),
}));

const SLEEP_DUR_OPTS = Array.from({ length: 9 }, (_, i) => ({
	value: (i + 1) * 60,
	label: `${i + 1}h`,
}));

const FASTING_DUR_OPTS = Array.from({ length: 7 }, (_, i) => ({
	value: (i + 12) * 60,
	label: `${i + 12}h`,
}));

const BLOCK_COLORS: string[] = [
	"#10b981",
	"#d9d9d9",
	"#818cf8",
	"#fb7185",
	"#3b82f6",
	"#f5f5f5",
	"#c2572b",
	"#a855f7",
];

const DEFAULT_SETTINGS: PlannerSettings = {
	sleep_start: 1380,
	sleep_minutes: 480,
	fasting_start: 1200,
	fasting_minutes: 960,
};

const hours = (min: number) => `${min / 60}h`;

const modeFor = (date: Date): PlannerMode =>
	date.getDay() === 0 || date.getDay() === 6 ? "weekend" : "weekday";

const MODES: { value: PlannerMode; label: string }[] = [
	{ value: "weekday", label: "Weekday" },
	{ value: "weekend", label: "Weekend" },
];

// ─── component ───────────────────────────────────────────────────────────────

const Horologion: React.FC = () => {
	const copy = COPY;
	const geo = GEO;
	const now = useNow(30_000);
	const todayMode = modeFor(now);
	const [mode, setMode] = useState<PlannerMode>(todayMode);

	const [settings, setSettings] = useState<PlannerSettings>(DEFAULT_SETTINGS);
	const [blocks, setBlocks] = useState<PlannerBlock[]>([]);
	const [loading, setLoading] = useState(true);

	const [showAdd, setShowAdd] = useState(false);
	const [showSettings, setShowSettings] = useState(false);
	const [newLabel, setNewLabel] = useState("");
	const [newColor, setNewColor] = useState(BLOCK_COLORS[0]);
	const [newStart, setNewStart] = useState(540);
	const [newEnd, setNewEnd] = useState(600);
	const labelRef = useRef<HTMLInputElement>(null);

	const load = async (m: PlannerMode = mode) => {
		const [s, b] = await Promise.all([
			getPlannerSettings(m),
			getAllPlannerBlocks(m),
		]);
		setSettings(s);
		setBlocks(b);
		setLoading(false);
	};

	useEffect(() => {
		load(mode);
	}, [mode]);

	// follow the calendar: switch by itself when the day crosses into / out of the weekend
	useEffect(() => {
		setMode(todayMode);
	}, [todayMode]);

	const isToday = mode === todayMode;

	const sorted = useMemo(
		() => [...blocks].sort((a, b) => a.start_minutes - b.start_minutes),
		[blocks],
	);

	const nowMin = now.getHours() * 60 + now.getMinutes();
	const nowAngle = (nowMin / 1440) * 360;
	const markOuter = polar(geo.trackR + geo.trackW / 2, nowAngle);
	const markInner = polar(geo.trackR - geo.trackW / 2, nowAngle);

	const updateSettings = async (next: PlannerSettings) => {
		setSettings(next);
		await savePlannerSettings(mode, next);
	};

	const openAdd = () => {
		setNewLabel("");
		setNewColor(BLOCK_COLORS[0]);
		setNewStart(540);
		setNewEnd(600);
		setShowAdd(true);
		window.setTimeout(() => labelRef.current?.focus(), 50);
	};

	const addBlock = async () => {
		if (!newLabel.trim() || newEnd <= newStart) return;
		await createPlannerBlock({
			label: newLabel.trim(),
			color: newColor,
			start_minutes: newStart,
			end_minutes: newEnd,
			mode,
		});
		setShowAdd(false);
		load();
	};

	const removeBlock = async (id: number) => {
		await deletePlannerBlock(id);
		load();
	};

	if (loading) return null;

	const sleepEnd = (settings.sleep_start + settings.sleep_minutes) % 1440;
	const fastEnd = (settings.fasting_start + settings.fasting_minutes) % 1440;

	const timeSelect = (
		value: number,
		onChange: (v: number) => void,
		options: { value: number; label: string }[] = TIME_OPTS,
	) => (
		<select
			className="hm-field"
			value={value}
			onChange={(e) => onChange(Number(e.target.value))}
		>
			{options.map((o) => (
				<option key={o.value} value={o.value}>
					{o.label}
				</option>
			))}
		</select>
	);

	return (
		<section className="hm-card is-raised hm-horologion">
			<div className="hm-horologion-head">
				<div className="hm-horologion-title">
					<h2>{copy.horologion.title}</h2>
					<div className="hm-mode" role="tablist">
						{MODES.map((m) => (
							<button
								key={m.value}
								type="button"
								role="tab"
								aria-selected={mode === m.value}
								className={mode === m.value ? "is-active" : ""}
								onClick={() => setMode(m.value)}
							>
								{m.label}
							</button>
						))}
					</div>
				</div>
				<div className="hm-chips">
					<button
						type="button"
						className="hm-chip is-sleep"
						onClick={() => setShowSettings(true)}
						title="Edit sleep & fasting"
					>
						<i />
						<span>Sleep:</span>
						<b>
							{fmtMin(settings.sleep_start)} → {fmtMin(sleepEnd)} (
							{hours(settings.sleep_minutes)})
						</b>
					</button>
					<button
						type="button"
						className="hm-chip is-fasting"
						onClick={() => setShowSettings(true)}
						title="Edit sleep & fasting"
					>
						<i />
						<span>Fasting:</span>
						<b>
							{fmtMin(settings.fasting_start)} → {fmtMin(fastEnd)} (
							{hours(settings.fasting_minutes)})
						</b>
					</button>
				</div>
			</div>

			<div className="hm-horologion-body">
				<div className="hm-ring-col">
					<div className="hm-ring">
						<svg viewBox="0 0 256 256" width="256" height="256" role="img">
							<title>24 hour rhythm ring</title>
							{geo.thin.map((r) => (
								<circle key={r} cx={C} cy={C} r={r} className="hm-ring-thin" />
							))}
							<circle
								cx={C}
								cy={C}
								r={geo.trackR}
								strokeWidth={geo.trackW}
								className="hm-ring-track"
							/>
							{geo.dottedR && (
								<circle
									cx={C}
									cy={C}
									r={geo.dottedR}
									className="hm-ring-dotted"
								/>
							)}
							<path
								d={arcPath(
									geo.trackR,
									settings.sleep_start,
									settings.sleep_minutes,
								)}
								strokeWidth={geo.trackW}
								className="hm-ring-sleep"
							/>
							{blocks.map((b) => (
								<path
									key={b.id}
									d={arcPath(
										geo.trackR,
										b.start_minutes,
										b.end_minutes - b.start_minutes,
									)}
									strokeWidth={geo.trackW}
									stroke={b.color}
									fill="none"
								/>
							))}
							<path
								d={arcPath(
									geo.fastR,
									settings.fasting_start,
									settings.fasting_minutes,
								)}
								strokeWidth={geo.fastW}
								className="hm-ring-fasting"
							/>
							{isToday && (
								<line
									x1={markInner.x}
									y1={markInner.y}
									x2={markOuter.x}
									y2={markOuter.y}
									className="hm-ring-now"
								/>
							)}
						</svg>
						<div className="hm-ring-center">
							<span className="hm-ring-top">{copy.horologion.centerTop}</span>
							<span className="hm-ring-time">{fmtMin(nowMin)}</span>
						</div>
						<span className="hm-hour is-top">
							00
						</span>
						<span className="hm-hour is-right">
							06
						</span>
						<span className="hm-hour is-bottom">
							12
						</span>
						<span className="hm-hour is-left">
							18
						</span>
					</div>
					<div className="hm-legend">
						<span>
							<i className="is-sleep" />
							Sleep
						</span>
						<span>
							<i className="is-fasting" />
							Fasting
						</span>
						{sorted.map((b) => (
							<span key={b.id}>
								<i style={{ background: b.color }} />
								{b.label}
							</span>
						))}
					</div>
				</div>

				<div className="hm-ordinal">
					<div className="hm-ordinal-head">
						<span>{copy.horologion.list}</span>
						<button type="button" onClick={openAdd}>
							<img src={icon("plus")} alt="" />
							{copy.horologion.add}
						</button>
					</div>
					<ul>
						{sorted.map((b) => {
							const active =
								isToday && nowMin >= b.start_minutes && nowMin < b.end_minutes;
							return (
								<li key={b.id} className={active ? "is-active" : ""}>
									<span className="hm-ordinal-label">
										<i style={{ background: b.color }} />
										{b.label}
									</span>
									<span className="hm-ordinal-time">
										{fmtMin(b.start_minutes)} — {fmtMin(b.end_minutes)}
										<button
											type="button"
											onClick={() => removeBlock(b.id)}
											aria-label={`Remove ${b.label}`}
										>
											<img src={icon("close")} alt="" />
										</button>
									</span>
								</li>
							);
						})}
					</ul>
				</div>
			</div>

			{showAdd && (
				<div className="hm-modal-backdrop" onClick={() => setShowAdd(false)}>
					<div className="hm-modal" onClick={(e) => e.stopPropagation()}>
						<h3>
							{copy.horologion.addTitle} · {mode === "weekday" ? "Weekday" : "Weekend"}
						</h3>
						<label>
							<span>Label</span>
							<input
								ref={labelRef}
								type="text"
								placeholder="e.g. Deep Labor"
								value={newLabel}
								onChange={(e) => setNewLabel(e.target.value)}
								onKeyDown={(e) => e.key === "Enter" && addBlock()}
							/>
						</label>
						<div className="hm-modal-field">
							<span>Color</span>
							<div className="hm-swatches">
								{BLOCK_COLORS.map((c) => (
									<button
										key={c}
										type="button"
										className={newColor === c ? "is-selected" : ""}
										style={{ background: c }}
										onClick={() => setNewColor(c)}
										aria-label={c}
									/>
								))}
							</div>
						</div>
						<div className="hm-modal-row">
							<label>
								<span>Start</span>
								{timeSelect(newStart, setNewStart)}
							</label>
							<label>
								<span>End</span>
								{timeSelect(newEnd, setNewEnd)}
							</label>
						</div>
						{newLabel.trim() && newEnd <= newStart && (
							<p className="hm-modal-error">End time must be after start time</p>
						)}
						<div className="hm-modal-actions">
							<button type="button" onClick={() => setShowAdd(false)}>
								Cancel
							</button>
							<button
								type="button"
								className="is-primary"
								onClick={addBlock}
								disabled={!newLabel.trim() || newEnd <= newStart}
							>
								Save
							</button>
						</div>
					</div>
				</div>
			)}

			{showSettings && (
				<div className="hm-modal-backdrop" onClick={() => setShowSettings(false)}>
					<div className="hm-modal" onClick={(e) => e.stopPropagation()}>
						<h3>
							{copy.horologion.settingsTitle} · {mode === "weekday" ? "Weekday" : "Weekend"}
						</h3>
						<div className="hm-modal-field">
							<span>Sleep</span>
							<div className="hm-modal-row">
								<label>
									<span>Start</span>
									{timeSelect(settings.sleep_start, (v) =>
										updateSettings({ ...settings, sleep_start: v }),
									)}
								</label>
								<label>
									<span>Duration</span>
									{timeSelect(
										settings.sleep_minutes,
										(v) => updateSettings({ ...settings, sleep_minutes: v }),
										SLEEP_DUR_OPTS,
									)}
								</label>
							</div>
						</div>
						<div className="hm-modal-field">
							<span>Fasting</span>
							<div className="hm-modal-row">
								<label>
									<span>Start</span>
									{timeSelect(settings.fasting_start, (v) =>
										updateSettings({ ...settings, fasting_start: v }),
									)}
								</label>
								<label>
									<span>Duration</span>
									{timeSelect(
										settings.fasting_minutes,
										(v) => updateSettings({ ...settings, fasting_minutes: v }),
										FASTING_DUR_OPTS,
									)}
								</label>
							</div>
						</div>
						<div className="hm-modal-actions">
							<button
								type="button"
								className="is-primary"
								onClick={() => setShowSettings(false)}
							>
								Done
							</button>
						</div>
					</div>
				</div>
			)}
		</section>
	);
};

export default Horologion;
