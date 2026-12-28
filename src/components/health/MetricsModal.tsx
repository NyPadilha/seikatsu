import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { upsertBodyMetric } from "../../services/db/health";
import { bmiCategory, calcBMI } from "../../services/healthHelper";
import type { BodyMetric } from "../../types/IHealth";
import { toDateStr } from "../../services/dates";

interface MetricsModalProps {
	latest: BodyMetric | null;
	onSave: () => void;
	onClose: () => void;
}

const MetricsModal: React.FC<MetricsModalProps> = ({
	latest,
	onSave,
	onClose,
}) => {
	const [date, setDate] = useState(toDateStr());
	const [weight, setWeight] = useState(String(latest?.weight_kg ?? ""));
	const [height, setHeight] = useState(String(latest?.height_cm ?? ""));
	const [waist, setWaist] = useState(String(latest?.waist_cm ?? ""));

	const weightNum = Number.parseFloat(weight) || null;
	const heightNum = Number.parseFloat(height) || null;
	const bmi = weightNum && heightNum ? calcBMI(weightNum, heightNum) : null;

	const handleSave = async () => {
		await upsertBodyMetric({
			date,
			weight_kg: weightNum,
			height_cm: heightNum,
			waist_cm: Number.parseFloat(waist) || null,
			bmi,
		});
		onSave();
		onClose();
	};

	return (
		<div className="hl-modal-backdrop" onClick={onClose}>
			<div className="hl-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="hl-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2>Log Body Metrics</h2>

				<label>
					<span>Date</span>
					<input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				</label>

				<div className="hl-modal-row">
					<label>
						<span>Weight (kg)</span>
						<input
							type="number"
							step="0.1"
							placeholder="70.0"
							value={weight}
							onChange={(e) => setWeight(e.target.value)}
							autoFocus
						/>
					</label>
					<label>
						<span>Height (cm)</span>
						<input
							type="number"
							step="0.1"
							placeholder="175"
							value={height}
							onChange={(e) => setHeight(e.target.value)}
						/>
					</label>
				</div>

				<label>
					<span>Waist Circumference (cm)</span>
					<input
						type="number"
						step="0.1"
						placeholder="80"
						value={waist}
						onChange={(e) => setWaist(e.target.value)}
					/>
				</label>

				{bmi && (
					<div className="bmi-preview">
						<span>BMI: </span>
						<strong className={`is-${bmiCategory(bmi).label.toLowerCase()}`}>
							{bmi} — {bmiCategory(bmi).label}
						</strong>
					</div>
				)}

				<button
					type="button"
					className="hl-modal-save"
					onClick={handleSave}
				>
					Save
				</button>
			</div>
		</div>
	);
};

export default MetricsModal;
