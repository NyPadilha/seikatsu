import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { brlInputToCents } from "../../services/formats";
import type { RetireGoal } from "../../types/IFinance";

interface RetireGoalModalProps {
	goal?: RetireGoal;
	onSave: (data: Omit<RetireGoal, "id">) => Promise<void>;
	onClose: () => void;
}

const RetireGoalModal: React.FC<RetireGoalModalProps> = ({
	goal,
	onSave,
	onClose,
}) => {
	const [name, setName] = useState(goal?.name ?? "");
	const [costInput, setCostInput] = useState(
		goal ? (goal.monthly_cost_cents / 100).toFixed(2) : "",
	);

	const handleSave = async () => {
		if (!name.trim() || !costInput) return;
		const monthly_cost_cents = brlInputToCents(costInput);
		if (monthly_cost_cents <= 0) return;
		await onSave({
			name: name.trim(),
			monthly_cost_cents,
		});
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Retire Goal</h2>

				<label>
					<span>Goal Name</span>
					<input
						type="text"
						placeholder="e.g. Beach house, Travel fund"
						value={name}
						onChange={(e) => setName(e.target.value)}
						autoFocus
					/>
				</label>

				<label>
					<span>Monthly Cost (R$)</span>
					<input
						type="number"
						step="0.01"
						placeholder="0.00"
						value={costInput}
						onChange={(e) => setCostInput(e.target.value)}
					/>
				</label>

				<button
					type="button"
					className="dy-modal-save"
					onClick={handleSave}
				>
					{goal ? "Update" : "Add"}
				</button>
			</div>
		</div>
	);
};

export default RetireGoalModal;
