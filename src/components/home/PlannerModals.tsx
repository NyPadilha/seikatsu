/** biome-ignore-all lint/a11y/noLabelWithoutControl: the <select> inside each label is rendered by TimeSelect */
import type React from "react";
import { useEffect, useRef, useState } from "react";
import type { PlannerMode, PlannerSettings } from "../../services/db/planner";
import type { Theme } from "../../services/theme";
import { TONES } from "../art/palette";
import { hhmm } from "./words";

const TIME_OPTS = Array.from({ length: 96 }, (_, i) => ({ value: i * 15, label: hhmm(i * 15) }));
const SLEEP_OPTS = Array.from({ length: 9 }, (_, i) => ({ value: (i + 1) * 60, label: `${i + 1}h` }));
const FAST_OPTS = Array.from({ length: 7 }, (_, i) => ({ value: (i + 12) * 60, label: `${i + 12}h` }));

const TimeSelect: React.FC<{
	value: number;
	onChange: (v: number) => void;
	options?: { value: number; label: string }[];
}> = ({ value, onChange, options = TIME_OPTS }) => (
	<select className="hm-field" value={value} onChange={(e) => onChange(Number(e.target.value))}>
		{options.map((o) => (
			<option key={o.value} value={o.value}>
				{o.label}
			</option>
		))}
	</select>
);

const modeName = (mode: PlannerMode) => (mode === "weekday" ? "Weekday" : "Weekend");

const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
	title,
	onClose,
	children,
}) => (
	<div className="hm-modal-backdrop" onClick={onClose}>
		<div className="hm-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
			<h3>{title}</h3>
			{children}
		</div>
	</div>
);

interface AddActivityProps {
	theme: Theme;
	mode: PlannerMode;
	onSave: (block: { label: string; color: string; start_minutes: number; end_minutes: number }) => void;
	onClose: () => void;
}

export const AddActivity: React.FC<AddActivityProps> = ({ theme, mode, onSave, onClose }) => {
	const tones = TONES[theme];
	const [label, setLabel] = useState("");
	const [color, setColor] = useState(tones[0]);
	const [start, setStart] = useState(540);
	const [end, setEnd] = useState(600);
	const ref = useRef<HTMLInputElement>(null);
	const valid = label.trim() !== "" && end > start;

	useEffect(() => {
		ref.current?.focus();
	}, []);

	const save = () => {
		if (valid) onSave({ label: label.trim(), color, start_minutes: start, end_minutes: end });
	};

	return (
		<Sheet title={`Add an activity · ${modeName(mode)}`} onClose={onClose}>
			<label>
				<span>Label</span>
				<input
					ref={ref}
					type="text"
					placeholder="e.g. Deep work"
					value={label}
					onChange={(e) => setLabel(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && save()}
				/>
			</label>
			<div className="hm-modal-field">
				<span>Color</span>
				<div className="hm-swatches">
					{tones.map((c) => (
						<button
							key={c}
							type="button"
							className={color === c ? "is-selected" : ""}
							style={{ background: c }}
							onClick={() => setColor(c)}
							aria-label={c}
						/>
					))}
				</div>
			</div>
			<div className="hm-modal-row">
				<label>
					<span>Start</span>
					<TimeSelect value={start} onChange={setStart} />
				</label>
				<label>
					<span>End</span>
					<TimeSelect value={end} onChange={setEnd} />
				</label>
			</div>
			{label.trim() && end <= start && <p className="hm-modal-error">The end must come after the start</p>}
			<div className="hm-modal-actions">
				<button type="button" onClick={onClose}>
					Cancel
				</button>
				<button type="button" className="is-primary" onClick={save} disabled={!valid}>
					Save
				</button>
			</div>
		</Sheet>
	);
};

interface RhythmProps {
	mode: PlannerMode;
	settings: PlannerSettings;
	onChange: (next: PlannerSettings) => void;
	onClose: () => void;
}

export const SleepAndFast: React.FC<RhythmProps> = ({ mode, settings, onChange, onClose }) => (
	<Sheet title={`Sleep & fasting · ${modeName(mode)}`} onClose={onClose}>
		<div className="hm-modal-field">
			<span>Sleep</span>
			<div className="hm-modal-row">
				<label>
					<span>Start</span>
					<TimeSelect value={settings.sleep_start} onChange={(v) => onChange({ ...settings, sleep_start: v })} />
				</label>
				<label>
					<span>Duration</span>
					<TimeSelect
						value={settings.sleep_minutes}
						onChange={(v) => onChange({ ...settings, sleep_minutes: v })}
						options={SLEEP_OPTS}
					/>
				</label>
			</div>
		</div>
		<div className="hm-modal-field">
			<span>Fasting</span>
			<div className="hm-modal-row">
				<label>
					<span>Start</span>
					<TimeSelect
						value={settings.fasting_start}
						onChange={(v) => onChange({ ...settings, fasting_start: v })}
					/>
				</label>
				<label>
					<span>Duration</span>
					<TimeSelect
						value={settings.fasting_minutes}
						onChange={(v) => onChange({ ...settings, fasting_minutes: v })}
						options={FAST_OPTS}
					/>
				</label>
			</div>
		</div>
		<div className="hm-modal-actions">
			<button type="button" className="is-primary" onClick={onClose}>
				Done
			</button>
		</div>
	</Sheet>
);
