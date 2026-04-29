import { Minus, Plus } from "lucide-react";
import type React from "react";
import { updateSkillLevel, updateSkillMaxLevel } from "../services/db/home";
import type { Skill } from "../types/IHome";

const SkillRow: React.FC<{ skill: Skill; onUpdate: () => void }> = ({
	skill,
	onUpdate,
}) => {
	const pct = skill.max_level > 0 ? (skill.level / skill.max_level) * 100 : 0;

	const levelUp = async () => {
		if (skill.level < skill.max_level) {
			await updateSkillLevel(skill.id, skill.level + 1);
			onUpdate();
		}
	};

	const levelDown = async () => {
		if (skill.level > 0) {
			await updateSkillLevel(skill.id, skill.level - 1);
			onUpdate();
		}
	};

	const handleMaxChange = async (val: string) => {
		const n = Number.parseInt(val);
		if (!Number.isNaN(n) && n >= skill.level && n > 0) {
			await updateSkillMaxLevel(skill.id, n);
			onUpdate();
		}
	};

	return (
		<div className="skill-row">
			<span className="skill-name">{skill.name}</span>
			<div className="skill-bar-wrap">
				<div className="skill-bar">
					<div className="skill-bar-fill" style={{ width: `${pct}%` }} />
				</div>
				<span className="skill-level">{skill.level}</span>
			</div>
			<div className="skill-controls">
				<button
					type="button"
					className="skill-btn"
					onClick={levelDown}
					disabled={skill.level === 0}
				>
					<Minus size={10} />
				</button>
				<input
					type="number"
					className="skill-max-input"
					defaultValue={skill.max_level}
					min={1}
					onBlur={(e) => handleMaxChange(e.target.value)}
					title="Max level"
				/>
				<button
					type="button"
					className="skill-btn"
					onClick={levelUp}
					disabled={skill.level >= skill.max_level}
				>
					<Plus size={10} />
				</button>
			</div>
		</div>
	);
};

export default SkillRow;
