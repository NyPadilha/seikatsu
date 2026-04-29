import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createHabit, deleteHabit, updateHabit } from "../services/db/home";
import type { Habit, HabitWithLog } from "../types/IHome";

interface HabitSettingsModalProps {
	habits: HabitWithLog[];
	onSave: () => void;
	onClose: () => void;
}

const HabitSettingsModal: React.FC<HabitSettingsModalProps> = ({
	habits,
	onSave,
	onClose,
}) => {
	const [newName, setNewName] = useState("");
	const [newIcon, setNewIcon] = useState("✓");
	const [newFreq, setNewFreq] = useState<"daily" | "weekly">("daily");
	const [newTarget, setNewTarget] = useState("1");
	const [newUnit, setNewUnit] = useState("");

	const handleAdd = async () => {
		if (!newName.trim()) return;
		await createHabit({
			name: newName.trim(),
			icon: newIcon.trim() || "✓",
			frequency: newFreq,
			target_count: Number.parseInt(newTarget) || 1,
			unit: newUnit.trim() || null,
			sort_order: habits.length,
		});
		setNewName("");
		setNewIcon("✓");
		setNewTarget("1");
		setNewUnit("");
		onSave();
	};

	const handleDelete = async (id: number) => {
		await deleteHabit(id);
		onSave();
	};

	const handleUpdateTarget = async (habit: Habit, val: string) => {
		const n = Number.parseInt(val);
		if (!Number.isNaN(n) && n > 0)
			await updateHabit(habit.id, { target_count: n });
		onSave();
	};

	return (
		<div className="home-modal-backdrop" onClick={onClose}>
			<div className="home-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="home-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2>Habit Settings</h2>

				{/* existing habits */}
				<div className="habit-settings-list">
					{habits.map((h) => (
						<div key={h.id} className="habit-setting-row">
							<span className="hs-icon">{h.icon}</span>
							<span className="hs-name">{h.name}</span>
							<span className="hs-freq">{h.frequency}</span>
							<input
								type="number"
								className="hs-target"
								defaultValue={h.target_count}
								min={1}
								onBlur={(e) => handleUpdateTarget(h, e.target.value)}
							/>
							<span className="hs-unit">{h.unit ?? "—"}</span>
							<button
								type="button"
								className="hs-delete"
								onClick={() => handleDelete(h.id)}
							>
								<X size={11} />
							</button>
						</div>
					))}
				</div>

				{/* add new */}
				<div className="habit-add-form">
					<h3>Add Habit</h3>
					<div className="home-modal-row">
						<label>
							<span>Icon</span>
							<input
								type="text"
								value={newIcon}
								onChange={(e) => setNewIcon(e.target.value)}
								style={{ width: 60 }}
							/>
						</label>
						<label style={{ flex: 3 }}>
							<span>Name</span>
							<input
								type="text"
								value={newName}
								onChange={(e) => setNewName(e.target.value)}
								placeholder="Habit name"
							/>
						</label>
					</div>
					<div className="home-modal-row">
						<label>
							<span>Frequency</span>
							<select
								value={newFreq}
								onChange={(e) =>
									setNewFreq(e.target.value as "daily" | "weekly")
								}
							>
								<option value="daily">Daily</option>
								<option value="weekly">Weekly</option>
							</select>
						</label>
						<label>
							<span>Target</span>
							<input
								type="number"
								min={1}
								value={newTarget}
								onChange={(e) => setNewTarget(e.target.value)}
							/>
						</label>
						<label>
							<span>Unit</span>
							<input
								type="text"
								value={newUnit}
								onChange={(e) => setNewUnit(e.target.value)}
								placeholder="pages"
							/>
						</label>
					</div>
					<button
						type="button"
						className="home-modal-save"
						onClick={handleAdd}
						disabled={!newName.trim()}
					>
						Add Habit
					</button>
				</div>
			</div>
		</div>
	);
};

export default HabitSettingsModal;
