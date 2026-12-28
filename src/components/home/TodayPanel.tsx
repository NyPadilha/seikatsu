import { Plus, X } from "lucide-react";
import type React from "react";
import type { PlannerMode } from "../../services/db/planner";
import type { Theme } from "../../services/theme";
import { RING, toneFor } from "../art/palette";
import type { HourRow } from "./usePlanner";
import { hhmm } from "./words";

interface TodayPanelProps {
	theme: Theme;
	rows: HourRow[];
	mode: PlannerMode;
	todayMode: PlannerMode;
	onMode: (mode: PlannerMode) => void;
	onAdd: () => void;
	onEditRhythm: () => void;
	onRemove: (id: number) => void;
}

const MODES: { value: PlannerMode; label: string }[] = [
	{ value: "weekday", label: "Weekday" },
	{ value: "weekend", label: "Weekend" },
];

const ManiculeMark = () => (
	<span className="manicule" aria-hidden="true">
		&#9758;
	</span>
);

// The day's hours, top to bottom. Hours already gone fade; the editing tools
// stay quiet until the hand comes near.
const TodayPanel: React.FC<TodayPanelProps> = ({
	theme,
	rows,
	mode,
	todayMode,
	onMode,
	onAdd,
	onEditRhythm,
	onRemove,
}) => {
	const swatch = (r: HourRow) => {
		if (r.kind === "block" && r.color) return toneFor(theme, r.color);
		if (r.kind === "sleep") return RING[theme].sleep;
		if (r.kind === "fast-start" || r.kind === "fast-end") return RING[theme].fast;
		return null;
	};

	return (
		<div className="hm-hours">
			<div className="hm-heading">
				<h3>{mode !== todayMode ? `A ${mode === "weekday" ? "weekday" : "weekend day"}` : theme === "scriptorium" ? "The hours" : "Today"}</h3>
				<div className="hm-tools">
					{MODES.map((m) => (
						<button
							key={m.value}
							type="button"
							className={mode === m.value ? "is-on" : ""}
							aria-pressed={mode === m.value}
							onClick={() => onMode(m.value)}
						>
							{m.label}
						</button>
					))}
					<span className="hm-tools-sep" />
					<button type="button" onClick={onEditRhythm} title="Edit sleep & fasting">
						Sleep &amp; fast
					</button>
					<button type="button" onClick={onAdd} title="Add an activity">
						<Plus size={13} strokeWidth={2.2} />
						Add
					</button>
				</div>
			</div>

			<ul>
				{rows.map((r) => {
					const tone = swatch(r);
					return (
						<li
							key={r.key}
							className={`hm-hour${r.past ? " is-past" : ""}${r.now ? " is-now" : ""}`}
						>
							<b>{hhmm(r.min)}</b>
							<span className="hm-hour-label">
								{r.now && <ManiculeMark />}
								{tone && <i className="hm-tone" style={{ background: tone }} />}
								{r.label}
							</span>
							<small>{r.note}</small>
							{r.blockId !== undefined && (
								<button
									type="button"
									className="hm-hour-remove"
									onClick={() => onRemove(r.blockId as number)}
									aria-label={`Remove ${r.label}`}
									title="Remove"
								>
									<X size={13} />
								</button>
							)}
						</li>
					);
				})}
			</ul>
		</div>
	);
};

export default TodayPanel;
