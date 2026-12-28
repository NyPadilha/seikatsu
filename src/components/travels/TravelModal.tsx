import { Trash2, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useTheme } from "../../hooks/useTheme";
import { deleteTravel, updateTravel } from "../../services/db/travels";
import type { Travel, TravelStatus } from "../../types/ITravel";
import { STATUSES, STATUS_LABEL, STATUS_TONE } from "./status";

interface Props {
	travel: Travel;
	onSave: () => void;
	onClose: () => void;
}

const TravelModal: React.FC<Props> = ({ travel, onSave, onClose }) => {
	// ── details form state ────────────────────────────────────────────────────
	const [name, setName] = useState(travel.name);
	const [status, setStatus] = useState<TravelStatus>(travel.status);
	const theme = useTheme();
	const [startDate, setStartDate] = useState(travel.start_date ?? "");
	const [endDate, setEndDate] = useState(travel.end_date ?? "");
	const [people, setPeople] = useState(travel.people);
	const [destinations, setDests] = useState(travel.destinations);
	const [notes, setNotes] = useState(travel.notes);

	// ── handlers ──────────────────────────────────────────────────────────────

	const handleSave = async () => {
		await updateTravel(travel.id, {
			name: name.trim() || travel.name,
			status,
			start_date: startDate || null,
			end_date: endDate || null,
			people,
			destinations,
			notes,
		});
		onSave();
	};

	const handleDelete = async () => {
		if (!confirm(`Delete "${travel.name}"? This cannot be undone.`)) return;
		await deleteTravel(travel.id);
		onSave();
		onClose();
	};

	return (
		<div className="dy-modal-backdrop" onClick={onClose}>
			<div
				className="dy-modal travel-modal"
				onClick={(e) => e.stopPropagation()}
			>
				{/* ── header ── */}
				<div className="travel-modal-topbar">
					<input
						className="travel-modal-name"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Travel name"
					/>
					<div className="travel-modal-topbar-actions">
						<button
							type="button"
							className="travel-del-btn"
							aria-label="Delete travel"
							onClick={handleDelete}
						>
							<Trash2 size={14} />
						</button>
						<button type="button" className="dy-modal-close" onClick={onClose} aria-label="Close">
							<X size={14} />
						</button>
					</div>
				</div>

				{/* ── meta fields ── */}
				<div className="travel-modal-meta">
					<label>
						<span>Status</span>
						<select
							className="travel-status-select"
							value={status}
							onChange={(e) => setStatus(e.target.value as TravelStatus)}
							style={{ color: STATUS_TONE[theme][status] }}
						>
							{STATUSES.map((s) => (
								<option key={s} value={s} style={{ color: STATUS_TONE[theme][s] }}>
									{STATUS_LABEL[s]}
								</option>
							))}
						</select>
					</label>
					<label>
						<span>Start</span>
						<input
							type="date"
							value={startDate}
							onChange={(e) => setStartDate(e.target.value)}
						/>
					</label>
					<label>
						<span>End</span>
						<input
							type="date"
							value={endDate}
							onChange={(e) => setEndDate(e.target.value)}
						/>
					</label>
					<label>
						<span>People</span>
						<input
							type="text"
							placeholder="e.g. Nycolas"
							value={people}
							onChange={(e) => setPeople(e.target.value)}
						/>
					</label>
					<label>
						<span>Destinations</span>
						<input
							type="text"
							placeholder="e.g. Dublin, Paris"
							value={destinations}
							onChange={(e) => setDests(e.target.value)}
						/>
					</label>
					<label className="travel-notes-label">
						<span>Notes</span>
						<textarea
							placeholder="Any notes..."
							value={notes}
							onChange={(e) => setNotes(e.target.value)}
							rows={2}
						/>
					</label>
				</div>

				<button type="button" className="dy-modal-save" onClick={handleSave}>
					Save Details
				</button>
			</div>
		</div>
	);
};

export default TravelModal;
