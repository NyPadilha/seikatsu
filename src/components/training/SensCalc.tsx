import type React from "react";
import { useEffect, useState } from "react";
import { getSensitivity, saveSensitivity } from "../../services/db/training";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";

// Valorant → CS2 sensitivity: yaw 0.07 / 0.022 = 3.181818…
const RATIO = 35 / 11;

const SensCalc: React.FC = () => {
	const theme = useTheme();
	const copy = themeCopy(theme).training.sens;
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
	const dpiNum = Number.parseInt(dpi, 10) || 0;
	const edpi = sens * dpiNum;
	const cs2Sens = sens * RATIO;
	const cs2Edpi = cs2Sens * dpiNum;

	const handleSave = async () => {
		await saveSensitivity({ valorant_sens: sens, dpi: dpiNum });
		setSaved(true);
		setTimeout(() => setSaved(false), 1500);
	};

	return (
		<section className="tn-sens">
			<div className="tn-sens-head">
				<div className="tn-sens-title">
					<img src={themeAsset(theme, "training-sens")} alt="" />
					<h2>{copy.title}</h2>
					<span>{copy.sub}</span>
				</div>
				<span className="tn-sens-ratio">
					{copy.ratio}: {RATIO.toFixed(6)}
				</span>
			</div>

			<div className="tn-sens-inputs">
				<label>
					<span>{copy.valorant}</span>
					<input
						type="number"
						step="0.01"
						value={valorantSens}
						onChange={(e) => setValorantSens(e.target.value)}
						placeholder="0.40"
					/>
				</label>
				<label>
					<span>{copy.dpi}</span>
					<input
						type="number"
						step="100"
						value={dpi}
						onChange={(e) => setDpi(e.target.value)}
						placeholder="800"
					/>
				</label>
			</div>

			<div className="tn-sens-results">
				<div>
					<span>{copy.edpi}</span>
					<strong>{edpi > 0 ? edpi.toFixed(0) : "—"}</strong>
				</div>
				<div className="is-main">
					<span>{copy.cs2}</span>
					<strong>{sens > 0 ? cs2Sens.toFixed(4) : "—"}</strong>
				</div>
				<div>
					<span>{copy.cs2Edpi}</span>
					<strong>{sens > 0 && dpiNum > 0 ? cs2Edpi.toFixed(0) : "—"}</strong>
				</div>
			</div>

			<div className="tn-sens-actions">
				<button
					type="button"
					className={`tn-save${saved ? " is-saved" : ""}`}
					onClick={handleSave}
				>
					{saved ? "Saved!" : "Save Settings"}
				</button>
			</div>
		</section>
	);
};

export default SensCalc;
