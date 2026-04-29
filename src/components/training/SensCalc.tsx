import type React from "react";
import { useEffect, useState } from "react";
import { getSensitivity, saveSensitivity } from "../../services/db/training";

const SensCalc: React.FC = () => {
	const [valorantSens, setValorantSens] = useState("0.40");
	const [dpi, setDpi] = useState("800");
	const [saved, setSaved] = useState(false);

	useEffect(() => {
		getSensitivity().then((s) => {
			setValorantSens(String(s.valorant_sens));
			setDpi(String(s.dpi));
		});
	}, []);

	const sens = Number.parseFloat(valorantSens) || 0;
	const dpiNum = Number.parseInt(dpi) || 0;
	const edpi = sens * dpiNum;
	// Valorant to CS2: multiply by 3.18
	const cs2Sens = (sens * 3.18).toFixed(4);
	// CS2 eDPI
	const cs2Edpi = (Number.parseFloat(cs2Sens) * dpiNum).toFixed(0);

	const handleSave = async () => {
		await saveSensitivity({ valorant_sens: sens, dpi: dpiNum });
		setSaved(true);
		setTimeout(() => setSaved(false), 1500);
	};

	return (
		<div className="tr-sens-card">
			<h3>Sensitivity Calculator</h3>

			<div className="tr-sens-inputs">
				<label>
					<span>Valorant Sensitivity</span>
					<input
						type="number"
						step="0.01"
						value={valorantSens}
						onChange={(e) => setValorantSens(e.target.value)}
						placeholder="0.40"
					/>
				</label>
				<label>
					<span>DPI</span>
					<input
						type="number"
						step="100"
						value={dpi}
						onChange={(e) => setDpi(e.target.value)}
						placeholder="800"
					/>
				</label>
			</div>

			<div className="tr-sens-results">
				<div className="tr-sens-result">
					<span>eDPI</span>
					<strong>{edpi > 0 ? edpi.toFixed(0) : "—"}</strong>
				</div>
				<div className="tr-sens-divider" />
				<div className="tr-sens-result">
					<span>CS2 Sensitivity</span>
					<strong>{sens > 0 ? cs2Sens : "—"}</strong>
				</div>
				<div className="tr-sens-divider" />
				<div className="tr-sens-result">
					<span>CS2 eDPI</span>
					<strong>{sens > 0 && dpiNum > 0 ? cs2Edpi : "—"}</strong>
				</div>
			</div>

			<button
				type="button"
				className={`tr-save-sens ${saved ? "saved" : ""}`}
				onClick={handleSave}
			>
				{saved ? "Saved!" : "Save Settings"}
			</button>
		</div>
	);
};

export default SensCalc;
