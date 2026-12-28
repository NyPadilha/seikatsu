import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { brlInputToCents } from "../../services/formats";
import { getInitial, setInitial } from "../../services/monthlyCashFlowHelper";

interface InitialModalProps {
	onSave: () => void;
	onClose: () => void;
}

const InitialModal: React.FC<InitialModalProps> = ({ onSave, onClose }) => {
	const current = getInitial();
	const [invInput, setInvInput] = useState(
		(current.investments_cents / 100).toFixed(2),
	);
	const [ibov, setIbov] = useState(String(current.ibov));
	const [ifix, setIfix] = useState(String(current.ifix));

	const handleSave = () => {
		setInitial({
			investments_cents: brlInputToCents(invInput),
			ibov: Number.parseFloat(ibov) || 0,
			ifix: Number.parseFloat(ifix) || 0,
		});
		onSave();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div className="dy-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
					<X size={14} />
				</button>
				<h2 className="dy-modal-title">Initial Values</h2>
				<p className="cf-modal-desc">
					Set your portfolio values before you started tracking. Used as
					baseline for all calculations.
				</p>
				<label>
					<span>Portfolio Value (R$)</span>
					<input
						type="number"
						step="0.01"
						value={invInput}
						onChange={(e) => setInvInput(e.target.value)}
						placeholder="0.00"
					/>
				</label>
				<label>
					<span>IBOV Close (initial)</span>
					<input
						type="number"
						step="0.01"
						value={ibov}
						onChange={(e) => setIbov(e.target.value)}
						placeholder="120000"
					/>
				</label>
				<label>
					<span>IFIX Close (initial)</span>
					<input
						type="number"
						step="0.01"
						value={ifix}
						onChange={(e) => setIfix(e.target.value)}
						placeholder="3000"
					/>
				</label>
				<button type="button" className="dy-modal-save" onClick={handleSave}>
					Save Initial Values
				</button>
			</div>
		</div>
	);
};

export default InitialModal;
