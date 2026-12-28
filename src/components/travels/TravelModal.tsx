import { Plus, Trash2, X } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
	createChecklistItem,
	deleteChecklistItem,
	deleteTravel,
	getChecklistItems,
	toggleChecklistItem,
	updateTravel,
} from "../../services/db/travels";
import type {
	Travel,
	TravelChecklistItem,
	TravelStatus,
} from "../../types/ITravel";

const STATUS_OPTS: { value: TravelStatus; label: string; color: string }[] = [
	{ value: "planning", label: "Planning", color: "#6b7280" },
	{ value: "confirmed", label: "Confirmed", color: "#3b82f6" },
	{ value: "upcoming", label: "Upcoming", color: "#a855f7" },
	{ value: "completed", label: "Completed", color: "#008043" },
	{ value: "cancelled", label: "Cancelled", color: "#ef4444" },
];

const statusColor = (s: TravelStatus) =>
	STATUS_OPTS.find((o) => o.value === s)?.color ?? "#6b7280";

interface Props {
	travel: Travel;
	onSave: () => void;
	onClose: () => void;
}

const TravelModal: React.FC<Props> = ({ travel, onSave, onClose }) => {
	// ── details form state ────────────────────────────────────────────────────
	const [name, setName] = useState(travel.name);
	const [status, setStatus] = useState<TravelStatus>(travel.status);
	const [startDate, setStartDate] = useState(travel.start_date ?? "");
	const [endDate, setEndDate] = useState(travel.end_date ?? "");
	const [people, setPeople] = useState(travel.people);
	const [destinations, setDests] = useState(travel.destinations);
	const [notes, setNotes] = useState(travel.notes);

	// ── checklist ─────────────────────────────────────────────────────────────
	const [checklist, setChecklist] = useState<TravelChecklistItem[]>([]);
	const [newCheck, setNewCheck] = useState("");
	const [showCheckAdd, setShowCheckAdd] = useState(false);

	const checkInputRef = useRef<HTMLInputElement>(null);

	const loadAll = async () => {
		setChecklist(await getChecklistItems(travel.id));
	};

	useEffect(() => {
		loadAll();
	}, [travel.id]);

	useEffect(() => {
		if (showCheckAdd) setTimeout(() => checkInputRef.current?.focus(), 50);
	}, [showCheckAdd]);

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

	const handleAddCheck = async () => {
		if (!newCheck.trim()) return;
		await createChecklistItem({
			travel_id: travel.id,
			text: newCheck.trim(),
			checked: 0,
			sort_order: checklist.length,
		});
		setNewCheck("");
		setShowCheckAdd(false);
		loadAll();
	};

	const handleToggleCheck = async (item: TravelChecklistItem) => {
		await toggleChecklistItem(item.id, item.checked ? 0 : 1);
		loadAll();
	};

	const handleDeleteCheck = async (id: number) => {
		await deleteChecklistItem(id);
		loadAll();
	};

	const checkedCount = checklist.filter((c) => c.checked).length;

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
							onClick={handleDelete}
						>
							<Trash2 size={14} />
						</button>
						<button type="button" className="dy-modal-close" onClick={onClose}>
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
							style={{ color: statusColor(status) }}
						>
							{STATUS_OPTS.map((o) => (
								<option
									key={o.value}
									value={o.value}
									style={{ color: o.color }}
								>
									{o.label}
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

				{/* ── checklist ── */}
				<div className="travel-section">
					<div className="travel-section-header">
						<div className="travel-section-title">
							Checklist
							{checklist.length > 0 && (
								<span className="travel-section-count">
									{checkedCount}/{checklist.length}
								</span>
							)}
						</div>
						<button
							type="button"
							className="tv-icon-btn"
							onClick={() => setShowCheckAdd((v) => !v)}
						>
							<Plus size={12} />
						</button>
					</div>

					{showCheckAdd && (
						<div className="travel-add-form">
							<input
								ref={checkInputRef}
								type="text"
								placeholder="e.g. Book flights"
								value={newCheck}
								onChange={(e) => setNewCheck(e.target.value)}
								onKeyDown={(e) => e.key === "Enter" && handleAddCheck()}
							/>
							<button
								type="button"
								className="tv-save"
								onClick={handleAddCheck}
								disabled={!newCheck.trim()}
							>
								Add
							</button>
						</div>
					)}

					<div className="travel-checklist">
						{checklist.map((item) => (
							<div
								key={item.id}
								className={`travel-check-item${item.checked ? " checked" : ""}`}
							>
								<input
									type="checkbox"
									checked={!!item.checked}
									onChange={() => handleToggleCheck(item)}
								/>
								<span>{item.text}</span>
								<button
									type="button"
									className="tv-del"
									onClick={() => handleDeleteCheck(item.id)}
								>
									<X size={11} />
								</button>
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
};

export default TravelModal;
