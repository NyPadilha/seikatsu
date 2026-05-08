import { Plus, Trash2, X } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
	createChecklistItem,
	createRoadmapItem,
	deleteChecklistItem,
	deleteRoadmapItem,
	deleteTravel,
	getChecklistItems,
	getRoadmapItems,
	toggleChecklistItem,
	updateRoadmapItem,
	updateTravel,
} from "../../services/db/travels";
import type {
	Travel,
	TravelChecklistItem,
	TravelRoadmapItem,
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

	// ── roadmap ───────────────────────────────────────────────────────────────
	const [roadmap, setRoadmap] = useState<TravelRoadmapItem[]>([]);
	const [newDay, setNewDay] = useState("");
	const [newTitle, setNewTitle] = useState("");
	const [newDesc, setNewDesc] = useState("");
	const [showRoadAdd, setShowRoadAdd] = useState(false);

	// ── checklist ─────────────────────────────────────────────────────────────
	const [checklist, setChecklist] = useState<TravelChecklistItem[]>([]);
	const [newCheck, setNewCheck] = useState("");
	const [showCheckAdd, setShowCheckAdd] = useState(false);

	const checkInputRef = useRef<HTMLInputElement>(null);
	const roadInputRef = useRef<HTMLInputElement>(null);

	const loadAll = async () => {
		const [r, c] = await Promise.all([
			getRoadmapItems(travel.id),
			getChecklistItems(travel.id),
		]);
		setRoadmap(r);
		setChecklist(c);
	};

	useEffect(() => {
		loadAll();
	}, [travel.id]);

	useEffect(() => {
		if (showRoadAdd) setTimeout(() => roadInputRef.current?.focus(), 50);
		if (showCheckAdd) setTimeout(() => checkInputRef.current?.focus(), 50);
	}, [showRoadAdd, showCheckAdd]);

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

	const handleAddRoadmap = async () => {
		if (!newTitle.trim()) return;
		await createRoadmapItem({
			travel_id: travel.id,
			day: newDay.trim(),
			title: newTitle.trim(),
			description: newDesc.trim(),
			done: 0,
			sort_order: roadmap.length,
		});
		setNewDay("");
		setNewTitle("");
		setNewDesc("");
		setShowRoadAdd(false);
		loadAll();
	};

	const handleToggleRoad = async (item: TravelRoadmapItem) => {
		await updateRoadmapItem(item.id, { done: item.done ? 0 : 1 });
		loadAll();
	};

	const handleDeleteRoad = async (id: number) => {
		await deleteRoadmapItem(id);
		loadAll();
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
	const roadDoneCount = roadmap.filter((r) => r.done).length;

	return (
		<div className="daily-modal-backdrop" onClick={onClose}>
			<div
				className="daily-modal travel-modal"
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
						<button type="button" className="modal-close" onClick={onClose}>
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

				<button type="button" className="home-modal-save" onClick={handleSave}>
					Save Details
				</button>

				{/* ── roadmap ── */}
				<div className="travel-section">
					<div className="travel-section-header">
						<div className="travel-section-title">
							Roadmap
							{roadmap.length > 0 && (
								<span className="travel-section-count">
									{roadDoneCount}/{roadmap.length}
								</span>
							)}
						</div>
						<button
							type="button"
							className="dp-add-btn"
							onClick={() => setShowRoadAdd((v) => !v)}
						>
							<Plus size={12} />
						</button>
					</div>

					{showRoadAdd && (
						<div className="travel-add-form">
							<div className="travel-add-row">
								<input
									ref={roadInputRef}
									type="text"
									placeholder="Day (e.g. Day 1)"
									value={newDay}
									onChange={(e) => setNewDay(e.target.value)}
									className="travel-add-day"
								/>
								<input
									type="text"
									placeholder="Title"
									value={newTitle}
									onChange={(e) => setNewTitle(e.target.value)}
									className="travel-add-title"
									onKeyDown={(e) => e.key === "Enter" && handleAddRoadmap()}
								/>
							</div>
							<input
								type="text"
								placeholder="Description (optional)"
								value={newDesc}
								onChange={(e) => setNewDesc(e.target.value)}
								className="travel-add-desc"
								onKeyDown={(e) => e.key === "Enter" && handleAddRoadmap()}
							/>
							<button
								type="button"
								className="dp-save-btn"
								onClick={handleAddRoadmap}
								disabled={!newTitle.trim()}
							>
								Add
							</button>
						</div>
					)}

					{roadmap.length > 0 && (
						<table className="travel-table">
							<thead>
								<tr>
									<th>Day</th>
									<th>Title</th>
									<th>Description</th>
									<th className="travel-th-done">✓</th>
									<th />
								</tr>
							</thead>
							<tbody>
								{roadmap.map((item) => (
									<tr key={item.id} className={item.done ? "done" : ""}>
										<td className="travel-td-day">{item.day}</td>
										<td className="travel-td-title">{item.title}</td>
										<td className="travel-td-desc">{item.description}</td>
										<td className="travel-td-done">
											<input
												type="checkbox"
												checked={!!item.done}
												onChange={() => handleToggleRoad(item)}
											/>
										</td>
										<td className="travel-td-del">
											<button
												type="button"
												className="dp-block-del"
												onClick={() => handleDeleteRoad(item.id)}
											>
												<X size={11} />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>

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
							className="dp-add-btn"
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
								className="dp-save-btn"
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
									className="dp-block-del"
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
