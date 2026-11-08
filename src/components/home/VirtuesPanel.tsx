import type React from "react";
import { updateSkillLevel, updateSkillMaxLevel } from "../../services/db/home";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";
import type { Skill } from "../../types/IHome";

interface VirtueRowProps {
	skill: Skill;
	label: string;
	onChange: () => void;
}

const VirtueRow: React.FC<VirtueRowProps> = ({ skill, label, onChange }) => {
	const pct = skill.max_level > 0 ? (skill.level / skill.max_level) * 100 : 0;

	const step = async (delta: number) => {
		const next = skill.level + delta;
		if (next < 0 || next > skill.max_level) return;
		await updateSkillLevel(skill.id, next);
		onChange();
	};

	const changeMax = async (value: string) => {
		const n = Number.parseInt(value, 10);
		if (Number.isNaN(n) || n < skill.level || n < 1 || n === skill.max_level)
			return;
		await updateSkillMaxLevel(skill.id, n);
		onChange();
	};

	return (
		<div className="hm-virtue" data-skill={skill.name.toLowerCase()}>
			<div className="hm-virtue-head">
				<span className="hm-virtue-name">{label}</span>
				<span className="hm-virtue-level">
					<b>{skill.level}</b>
					<span className="hm-virtue-max">
						/
						<input
							key={skill.max_level}
							type="number"
							min={1}
							defaultValue={skill.max_level}
							onBlur={(e) => changeMax(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") e.currentTarget.blur();
							}}
							title="Max level"
						/>
					</span>
				</span>
			</div>
			<div className="hm-virtue-controls">
				<button
					type="button"
					className="hm-step"
					onClick={() => step(-1)}
					disabled={skill.level === 0}
					aria-label={`Decrease ${skill.name}`}
				>
					-
				</button>
				<div className="hm-track">
					<div className="hm-fill" style={{ width: `${pct}%` }} />
				</div>
				<button
					type="button"
					className="hm-step"
					onClick={() => step(1)}
					disabled={skill.level >= skill.max_level}
					aria-label={`Increase ${skill.name}`}
				>
					+
				</button>
			</div>
		</div>
	);
};

interface VirtuesPanelProps {
	skills: Skill[];
	onChange: () => void;
}

const VirtuesPanel: React.FC<VirtuesPanelProps> = ({ skills, onChange }) => {
	const theme = useTheme();
	const copy = themeCopy(theme);

	return (
		<section className="hm-card is-raised hm-virtues">
			<div className="hm-card-head">
				<div className="hm-card-title">
					<img src={themeAsset(theme, "virtues")} alt="" />
					<h2>{copy.virtues.title}</h2>
				</div>
				<span className="hm-card-tag">{copy.virtues.tag}</span>
			</div>
			<div className="hm-virtue-list">
				{skills.map((s) => (
					<VirtueRow
						key={s.id}
						skill={s}
						label={copy.virtues.labels[s.name.toLowerCase()] ?? s.name}
						onChange={onChange}
					/>
				))}
			</div>
		</section>
	);
};

export default VirtuesPanel;
