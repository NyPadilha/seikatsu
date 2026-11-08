import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { upsertBioAgeLog } from "../../services/db/health";
import { estimateBioAge } from "../../services/healthHelper";
import { toDateStr } from "../../services/dates";

interface BioAgeModalProps {
	onSave: () => void;
	onClose: () => void;
}

const BioAgeModal: React.FC<BioAgeModalProps> = ({ onSave, onClose }) => {
	const [date, setDate] = useState(toDateStr());
	const [waist, setWaist] = useState("");
	const [height, setHeight] = useState("");
	const [sitReach, setSitReach] = useState("");
	const [reaction, setReaction] = useState("");
	const [pushUps, setPushUps] = useState("");

	const waistNum = Number.parseFloat(waist) || null;
	const heightNum = Number.parseFloat(height) || null;
	const whRatio =
		waistNum && heightNum
			? Number.parseFloat((waistNum / heightNum).toFixed(3))
			: null;
	const sitNum = Number.parseFloat(sitReach) || null;
	const reactNum = Number.parseInt(reaction, 10) || null;
	const pushNum = Number.parseInt(pushUps, 10) || null;

	const estimated = estimateBioAge(whRatio, sitNum, reactNum, pushNum);

	const handleSave = async () => {
		await upsertBioAgeLog({
			date,
			wh_ratio: whRatio,
			sit_reach_cm: sitNum,
			reaction_ms: reactNum,
			push_ups: pushNum,
			estimated_age: estimated,
		});
		onSave();
		onClose();
	};

	return (
		<div className="hl-modal-backdrop" onClick={onClose}>
			<div className="hl-modal wide" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="hl-modal-close" onClick={onClose}>
					<X size={14} />
				</button>
				<h2>BioAge Test</h2>

				<label>
					<span>Date</span>
					<input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
					/>
				</label>

				<div className="bioage-section-title">W/H Ratio (calculated)</div>
				<div className="hl-modal-row">
					<label>
						<span>Waist (cm)</span>
						<input
							type="number"
							step="0.1"
							placeholder="80"
							value={waist}
							onChange={(e) => setWaist(e.target.value)}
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
					<div className="wh-result">
						<span>Ratio</span>
						<strong>{whRatio ?? "—"}</strong>
					</div>
				</div>

				<div className="bioage-section-title">Tests</div>
				<div className="hl-modal-row">
					<label>
						<span>Sit & Reach (cm)</span>
						<input
							type="number"
							step="1"
							placeholder="40"
							value={sitReach}
							onChange={(e) => setSitReach(e.target.value)}
						/>
					</label>
					<label>
						<span>Reaction Time (ms)</span>
						<input
							type="number"
							step="1"
							placeholder="250"
							value={reaction}
							onChange={(e) => setReaction(e.target.value)}
						/>
					</label>
					<label>
						<span>Push Ups (count)</span>
						<input
							type="number"
							step="1"
							placeholder="25"
							value={pushUps}
							onChange={(e) => setPushUps(e.target.value)}
						/>
					</label>
				</div>

				{estimated !== null && (
					<div className="bioage-preview">
						Estimated BioAge: <strong>{estimated} years</strong>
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

export default BioAgeModal;
