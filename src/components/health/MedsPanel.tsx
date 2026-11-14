import { Pill } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { WEEKDAYS } from "../../services/dates";
import {
	createMedication,
	deleteMedication,
	getAllMedications,
	setMedicationActive,
} from "../../services/db/health";
import type { MedFrequency, Medication } from "../../types/IHealth";

// medicines & supplements; each becomes a repeating Google Calendar event
const MedsPanel: React.FC = () => {
	const [meds, setMeds] = useState<Medication[]>([]);
	const [adding, setAdding] = useState(false);
	const [name, setName] = useState("");
	const [dose, setDose] = useState("");
	const [freq, setFreq] = useState<MedFrequency>("daily");
	const [dow, setDow] = useState(1);
	const [time, setTime] = useState("");

	const load = async () => setMeds(await getAllMedications());

	useEffect(() => {
		load();
	}, []);

	const reset = () => {
		setName("");
		setDose("");
		setFreq("daily");
		setDow(1);
		setTime("");
		setAdding(false);
	};

	const handleAdd = async () => {
		if (!name.trim()) return;
		await createMedication({
			name: name.trim(),
			dose: dose.trim() || null,
			time: time || null,
			frequency: freq,
			day_of_week: freq === "weekly" ? dow : null,
		});
		reset();
		load();
	};

	return (
		<section className="hl-card hl-meds">
			<div className="hl-table-head">
				<div className="hl-card-title">
					<Pill size={14} />
					<h2>Medicine &amp; Supplements</h2>
				</div>
				<span>synced to Google Tasks — tick them off in Google Calendar</span>
			</div>

			<div className="hl-med-list">
				{meds.map((m) => (
					<div key={m.id} className={`hl-med${m.active ? "" : " is-paused"}`}>
						<strong>{m.name}</strong>
						{m.dose && <span className="hl-med-dose">{m.dose}</span>}
						<span className="hl-med-chip">{m.time || "any time"}</span>
						<span className="hl-med-chip">
							{m.frequency === "daily"
								? "every day"
								: `every ${WEEKDAYS[m.day_of_week ?? 0]}`}
						</span>
						<div className="hl-med-actions">
							<button
								type="button"
								title={
									m.active
										? "Paused items stay here but leave the calendar"
										: "Resume the calendar reminders"
								}
								onClick={async () => {
									await setMedicationActive(m.id, !m.active);
									load();
								}}
							>
								{m.active ? "Pause" : "Resume"}
							</button>
							<button
								type="button"
								className="is-del"
								aria-label={`Delete ${m.name}`}
								onClick={async () => {
									await deleteMedication(m.id);
									load();
								}}
							>
								×
							</button>
						</div>
					</div>
				))}

				{meds.length === 0 && !adding && (
					<p className="hl-empty">
						Nothing yet — add what you take (vitamin D every day, the
						dermatitis treatment once a week...) and each dose shows up in
						Google Calendar as a task you can tick off.
					</p>
				)}

				{adding ? (
					<div className="hl-med-form">
						<input
							type="text"
							placeholder="Name (Vitamin D...)"
							value={name}
							onChange={(e) => setName(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") handleAdd();
								if (e.key === "Escape") reset();
							}}
							autoFocus
						/>
						<input
							type="text"
							className="is-dose"
							placeholder="Dose (optional)"
							value={dose}
							onChange={(e) => setDose(e.target.value)}
						/>
						<select
							value={freq}
							onChange={(e) => setFreq(e.target.value as MedFrequency)}
						>
							<option value="daily">Every day</option>
							<option value="weekly">Once a week</option>
						</select>
						{freq === "weekly" && (
							<select
								value={dow}
								onChange={(e) => setDow(Number(e.target.value))}
							>
								{WEEKDAYS.map((d, i) => (
									<option key={d} value={i}>
										{d}
									</option>
								))}
							</select>
						)}
						<input
							type="time"
							value={time}
							onChange={(e) => setTime(e.target.value)}
						/>
						<button
							type="button"
							className="hl-btn is-primary"
							onClick={handleAdd}
						>
							Save
						</button>
						<button type="button" className="hl-btn" onClick={reset}>
							Cancel
						</button>
						<p className="hl-med-hint">
							Each dose becomes a checkable task for the next 14 days, topped
							up on every sync. A time shows in the task title.
						</p>
					</div>
				) : (
					<button
						type="button"
						className="hl-med-add"
						onClick={() => setAdding(true)}
					>
						+ Add medicine / supplement
					</button>
				)}
			</div>
		</section>
	);
};

export default MedsPanel;
