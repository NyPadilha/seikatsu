/** biome-ignore-all lint/a11y/noSvgWithoutTitle: <explanation> */
import { Plus, X } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
	createPlannerBlock,
	deletePlannerBlock,
	getAllPlannerBlocks,
	getPlannerSettings,
	type PlannerBlock,
	type PlannerSettings,
	savePlannerSettings,
} from "../services/db/planner";

// ─── SVG constants ────────────────────────────────────────────────────────────

const CX = 170;
const CY = 170;
const OUTER_R = 118;
const OUTER_W = 26;
const INNER_R = 82;
const INNER_W = 20;

const polar = (r: number, angleDeg: number) => {
	const rad = ((angleDeg - 90) * Math.PI) / 180;
	return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
};

// startMin + durationMin → clockwise SVG arc path (stroke-only)
const arcPath = (r: number, startMin: number, durationMin: number): string => {
	if (durationMin <= 0) return "";
	if (durationMin >= 1440) {
		const a = polar(r, 0);
		const b = polar(r, 180);
		return `M ${a.x} ${a.y} A ${r} ${r} 0 1 1 ${b.x} ${b.y} A ${r} ${r} 0 1 1 ${a.x} ${a.y}`;
	}
	const startAngle = (startMin / 1440) * 360;
	const endAngle = ((startMin + durationMin) / 1440) * 360;
	const s = polar(r, startAngle);
	const e = polar(r, endAngle % 360);
	const large = durationMin > 720 ? 1 : 0;
	return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
};

// ─── Time helpers ─────────────────────────────────────────────────────────────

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

const FASTING_DUR_OPTS = Array.from({ length: 7 }, (_, i) => {
	const hours = i + 12; // 12 → 18
	return {
		value: hours * 60,
		label: `${hours}h`,
	};
});

// ─── Colour presets ───────────────────────────────────────────────────────────

const BLOCK_COLORS = [
	"#E8B931",
	"#3b82f6",
	"#f97316",
	"#008043",
	"#a855f7",
	"#06b6d4",
	"#ef4444",
	"#ec4899",
];

const SLEEP_COLOR = "#5b6af0";
const FASTING_COLOR = "#f97316";
const TRACK_COLOR = "#2a2a2a";

// ─── Hour tick data ───────────────────────────────────────────────────────────

const HOUR_TICKS = Array.from({ length: 24 }, (_, i) => {
	const angle = (i / 24) * 360;
	const isCardinal = i % 6 === 0;
	const r1 = OUTER_R + OUTER_W / 2 + 3;
	const r2 = r1 + (isCardinal ? 9 : 5);
	return {
		angle,
		isCardinal,
		hour: i,
		p1: polar(r1, angle),
		p2: polar(r2, angle),
	};
});

const CARDINAL_LABELS = [0, 6, 12, 18].map((h) => {
	const angle = (h / 24) * 360;
	const rLabel = OUTER_R + OUTER_W / 2 + 22;
	const p = polar(rLabel, angle);
	return { h, p };
});

// ─── Component ────────────────────────────────────────────────────────────────

const DailyPlanner: React.FC = () => {
	const [settings, setSettings] = useState<PlannerSettings>({
		sleep_start: 1380,
		sleep_minutes: 480,
		fasting_start: 1200,
		fasting_minutes: 960,
	});
	const [blocks, setBlocks] = useState<PlannerBlock[]>([]);
	const [loading, setLoading] = useState(true);

	// add-block modal
	const [showAdd, setShowAdd] = useState(false);
	const [newLabel, setNewLabel] = useState("");
	const [newColor, setNewColor] = useState(BLOCK_COLORS[0]);
	const [newStart, setNewStart] = useState(540); // 09:00
	const [newEnd, setNewEnd] = useState(600); // 10:00
	const labelInputRef = useRef<HTMLInputElement>(null);

	// live clock
	const now = new Date();
	const nowMin = now.getHours() * 60 + now.getMinutes();
	const nowAngle = (nowMin / 1440) * 360;
	const nowOuter = polar(OUTER_R + OUTER_W / 2, nowAngle);
	const nowInner = polar(OUTER_R - OUTER_W / 2 - 2, nowAngle);

	const load = async () => {
		const [s, b] = await Promise.all([
			getPlannerSettings(),
			getAllPlannerBlocks(),
		]);
		setSettings(s);
		setBlocks(b);
		setLoading(false);
	};

	useEffect(() => {
		load();
	}, []);

	const updateSettings = async (next: PlannerSettings) => {
		setSettings(next);
		await savePlannerSettings(next);
	};

	const openAddModal = () => {
		setNewLabel("");
		setNewColor(BLOCK_COLORS[0]);
		setNewStart(540);
		setNewEnd(600);
		setShowAdd(true);
		setTimeout(() => labelInputRef.current?.focus(), 50);
	};

	const closeAddModal = () => setShowAdd(false);

	const handleAddBlock = async () => {
		if (!newLabel.trim() || newEnd <= newStart) return;
		await createPlannerBlock({
			label: newLabel.trim(),
			color: newColor,
			start_minutes: newStart,
			end_minutes: newEnd,
		});
		closeAddModal();
		load();
	};

	const handleDeleteBlock = async (id: number) => {
		await deletePlannerBlock(id);
		load();
	};

	if (loading) return null;

	return (
		<div className="daily-planner">
			{showAdd && (
				<div className="home-modal-backdrop" onClick={closeAddModal}>
					<div className="home-modal" onClick={(e) => e.stopPropagation()}>
						<button
							type="button"
							className="home-modal-close"
							onClick={closeAddModal}
						>
							<X size={14} />
						</button>
						<h2>Add Activity</h2>

						<label>
							<span>Label</span>
							<input
								ref={labelInputRef}
								type="text"
								placeholder="e.g. Workout"
								value={newLabel}
								onChange={(e) => setNewLabel(e.target.value)}
								onKeyDown={(e) => e.key === "Enter" && handleAddBlock()}
							/>
						</label>

						<div>
							<span
								style={{
									fontSize: 10,
									fontWeight: 600,
									color: "var(--text-neutral-tertiary)",
									textTransform: "uppercase",
									letterSpacing: "0.08em",
									display: "block",
									marginBottom: 6,
								}}
							>
								Color
							</span>
							<div className="dp-color-swatches">
								{BLOCK_COLORS.map((c) => (
									<button
										key={c}
										type="button"
										className={`dp-swatch${newColor === c ? " selected" : ""}`}
										style={{ background: c }}
										onClick={() => setNewColor(c)}
									/>
								))}
							</div>
						</div>

						<div className="home-modal-row">
							<label>
								<span>Start</span>
								<select
									value={newStart}
									onChange={(e) => setNewStart(Number(e.target.value))}
								>
									{TIME_OPTS.map((o) => (
										<option key={o.value} value={o.value}>
											{o.label}
										</option>
									))}
								</select>
							</label>
							<label>
								<span>End</span>
								<select
									value={newEnd}
									onChange={(e) => setNewEnd(Number(e.target.value))}
								>
									{TIME_OPTS.map((o) => (
										<option key={o.value} value={o.value}>
											{o.label}
										</option>
									))}
								</select>
							</label>
						</div>

						{newStart >= newEnd && newLabel.trim() && (
							<span style={{ fontSize: 11, color: "#ef4444" }}>
								End time must be after start time
							</span>
						)}

						<button
							type="button"
							className="home-modal-save"
							onClick={handleAddBlock}
							disabled={!newLabel.trim() || newEnd <= newStart}
						>
							Add Activity
						</button>
					</div>
				</div>
			)}
			<h2>Daily Planner</h2>
				<div className="daily-planner-inner">
					{/* ── SVG Ring Chart ── */}
					<div className="dp-chart-wrap">
						<svg viewBox="0 0 340 340" width="420" height="420">
							{/* outer background track */}
							<circle
								cx={CX}
								cy={CY}
								r={OUTER_R}
								fill="none"
								stroke={TRACK_COLOR}
								strokeWidth={OUTER_W}
							/>

							{/* sleep arc */}
							<path
								d={arcPath(
									OUTER_R,
									settings.sleep_start,
									settings.sleep_minutes,
								)}
								fill="none"
								stroke={SLEEP_COLOR}
								strokeWidth={OUTER_W}
								strokeLinecap="butt"
							/>

							{/* activity block arcs */}
							{blocks.map((b) => (
								<path
									key={b.id}
									d={arcPath(
										OUTER_R,
										b.start_minutes,
										b.end_minutes - b.start_minutes,
									)}
									fill="none"
									stroke={b.color}
									strokeWidth={OUTER_W}
									strokeLinecap="butt"
								/>
							))}

							{/* inner fasting arc */}
							<path
								d={arcPath(
									INNER_R,
									settings.fasting_start,
									settings.fasting_minutes,
								)}
								fill="none"
								stroke={FASTING_COLOR}
								strokeWidth={INNER_W}
								strokeLinecap="round"
								opacity={0.85}
							/>

							{/* hour ticks */}
							{HOUR_TICKS.map(({ hour, p1, p2, isCardinal }) => (
								<line
									key={hour}
									x1={p1.x}
									y1={p1.y}
									x2={p2.x}
									y2={p2.y}
									stroke={isCardinal ? "#666" : "#333"}
									strokeWidth={isCardinal ? 1.5 : 1}
								/>
							))}

							{/* cardinal hour labels */}
							{CARDINAL_LABELS.map(({ h, p }) => (
								<text
									key={h}
									x={p.x}
									y={p.y}
									textAnchor="middle"
									dominantBaseline="middle"
									fontSize={9}
									fill="#666"
									fontFamily="Inter Variable, sans-serif"
								>
									{h.toString().padStart(2, "0")}
								</text>
							))}

							{/* current time indicator */}
							<line
								x1={nowInner.x}
								y1={nowInner.y}
								x2={nowOuter.x}
								y2={nowOuter.y}
								stroke="#fff"
								strokeWidth={1.5}
								opacity={0.6}
							/>

							{/* legend in center */}
							<text
								x={CX}
								y={CY - 10}
								textAnchor="middle"
								fontSize={9}
								fill="#666"
								fontFamily="Inter Variable, sans-serif"
							>
								24h
							</text>
							<text
								x={CX}
								y={CY + 4}
								textAnchor="middle"
								fontSize={9}
								fill="#666"
								fontFamily="Inter Variable, sans-serif"
							>
								clock
							</text>
						</svg>

						{/* legend below chart */}
						<div className="dp-legend">
							<span className="dp-legend-item">
								<span
									className="dp-legend-dot"
									style={{ background: SLEEP_COLOR }}
								/>
								Sleep
							</span>
							<span className="dp-legend-item">
								<span
									className="dp-legend-dot"
									style={{ background: FASTING_COLOR }}
								/>
								Fasting
							</span>
							{blocks.map((b) => (
								<span key={b.id} className="dp-legend-item">
									<span
										className="dp-legend-dot"
										style={{ background: b.color }}
									/>
									{b.label}
								</span>
							))}
						</div>
					</div>

					<div className="dp-settings">
						<div className="dp-settings-left">
							{/* Sleep */}
							<div className="dp-section">
								<div
									className="dp-section-title"
									style={{ color: SLEEP_COLOR }}
								>
									Sleep
								</div>
								<div className="dp-row">
									<label>
										<span>Start</span>
										<select
											className="dp-select"
											value={settings.sleep_start}
											onChange={(e) =>
												updateSettings({
													...settings,
													sleep_start: Number(e.target.value),
												})
											}
										>
											{TIME_OPTS.map((o) => (
												<option key={o.value} value={o.value}>
													{o.label}
												</option>
											))}
										</select>
									</label>
									<label>
										<span>Duration</span>
										<select
											className="dp-select"
											value={settings.sleep_minutes}
											onChange={(e) =>
												updateSettings({
													...settings,
													sleep_minutes: Number(e.target.value),
												})
											}
										>
											{SLEEP_DUR_OPTS.map((o) => (
												<option key={o.value} value={o.value}>
													{o.label}
												</option>
											))}
										</select>
									</label>
								</div>
								<div className="dp-time-hint">
									{fmtMin(settings.sleep_start)} →{" "}
									{fmtMin(
										(settings.sleep_start + settings.sleep_minutes) % 1440,
									)}
								</div>
							</div>

							{/* Fasting */}
							<div className="dp-section">
								<div
									className="dp-section-title"
									style={{ color: FASTING_COLOR }}
								>
									Fasting
								</div>
								<div className="dp-row">
									<label>
										<span>Start</span>
										<select
											className="dp-select"
											value={settings.fasting_start}
											onChange={(e) =>
												updateSettings({
													...settings,
													fasting_start: Number(e.target.value),
												})
											}
										>
											{TIME_OPTS.map((o) => (
												<option key={o.value} value={o.value}>
													{o.label}
												</option>
											))}
										</select>
									</label>
									<label>
										<span>Duration</span>
										<select
											className="dp-select"
											value={settings.fasting_minutes}
											onChange={(e) =>
												updateSettings({
													...settings,
													fasting_minutes: Number(e.target.value),
												})
											}
										>
											{FASTING_DUR_OPTS.map((o) => (
												<option key={o.value} value={o.value}>
													{o.label}
												</option>
											))}
										</select>
									</label>
								</div>
								<div className="dp-time-hint">
									{fmtMin(settings.fasting_start)} →{" "}
									{fmtMin(
										(settings.fasting_start + settings.fasting_minutes) % 1440,
									)}
								</div>
							</div>
						</div>

						<div className="dp-settings-right">
							{/* Activity Blocks */}
							<div className="dp-section">
								<div className="dp-section-header">
									<div className="dp-section-title">Activities</div>
									<button
										type="button"
										className="dp-add-btn"
										onClick={openAddModal}
									>
										<Plus size={12} />
									</button>
								</div>

								{/* block list */}
								<div className="dp-block-list">
									{blocks.map((b) => (
										<div key={b.id} className="dp-block-item">
											<span
												className="dp-block-dot"
												style={{ background: b.color }}
											/>
											<span className="dp-block-label">{b.label}</span>
											<span className="dp-block-time">
												{fmtMin(b.start_minutes)}–{fmtMin(b.end_minutes)}
											</span>
											<button
												type="button"
												className="dp-block-del"
												onClick={() => handleDeleteBlock(b.id)}
											>
												<X size={11} />
											</button>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>
		</div>
	);
};

export default DailyPlanner;
