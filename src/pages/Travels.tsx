import { ExternalLink, Globe, Plus, ShieldCheck } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import TravelModal from "../components/travels/TravelModal";
import { createChecklistItem, createTravel, getAllTravels } from "../services/db/travels";
import type { Travel, TravelStatus } from "../types/ITravel";

// ── Map embed ─────────────────────────────────────────────────────────────────
// Default: OpenStreetMap world view.
// To use your Google My Maps: open the map → Share → Embed on a website
// → copy the src URL and replace the line below.
const MY_MAP_EMBED =
	"https://www.openstreetmap.org/export/embed.html?bbox=-175,-75,175,75&layer=mapnik";

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_META: Record<TravelStatus, { label: string; color: string }> = {
	planning:  { label: "Planning",  color: "#6b7280" },
	confirmed: { label: "Confirmed", color: "#3b82f6" },
	upcoming:  { label: "Upcoming",  color: "#a855f7" },
	completed: { label: "Completed", color: "#008043" },
	cancelled: { label: "Cancelled", color: "#ef4444" },
};

const fmtDate = (d: string | null) =>
	d
		? new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
				day: "2-digit",
				month: "short",
				year: "numeric",
			})
		: "—";

// ─────────────────────────────────────────────────────────────────────────────

const Travels: React.FC = () => {
	const [travels, setTravels]   = useState<Travel[]>([]);
	const [selected, setSelected] = useState<Travel | null>(null);

	const load = async () => setTravels(await getAllTravels());

	useEffect(() => { load(); }, []);

	const handleNew = async () => {
		const t = await createTravel({
			name: "New Travel",
			status: "planning",
			start_date: null,
			end_date: null,
			people: "",
			destinations: "",
			notes: "",
		});

		const defaults = [
			"PASSAPORTE e DOCUMENTOS",
			"SEGURO VIAGEM: https://bit.ly/3qdtBZB",
			"CHIP INTERNACIONAL: https://bit.ly/3ko2A2C",
			"ACESSÓRIOS: Cabos de carregadores",
			"Botar os itens mais pesados na mochila",
			"Sala Vip",
			"FlightAware pra ver onde ta o Aviao",
			"Mapa do Aeroporto e do Pais",
			"Print da Passagem",
			"Cartao de Debito internacional",
		];
		for (let i = 0; i < defaults.length; i++) {
			await createChecklistItem({ travel_id: t.id, text: defaults[i], checked: 0, sort_order: i });
		}

		await load();
		setSelected(t);
	};

	return (
		<main id="travels">
			{selected && (
				<TravelModal
					travel={selected}
					onSave={load}
					onClose={() => setSelected(null)}
				/>
			)}

			{/* ── header ── */}
			<div className="travels-header">
				<h1>Travels</h1>
				<div className="travels-ext-btns">
					<a
						href="https://www.passportindex.org/"
						target="_blank"
						rel="noreferrer"
						className="travels-ext-btn"
					>
						<Globe size={14} />
						Passport Index
						<ExternalLink size={11} />
					</a>
					<a
						href="https://apply.joinsherpa.com/travel-restrictions?language=pt-BR"
						target="_blank"
						rel="noreferrer"
						className="travels-ext-btn"
					>
						<ShieldCheck size={14} />
						Travel Restrictions
						<ExternalLink size={11} />
					</a>
				</div>
			</div>

			{/* ── map ── */}
			<div className="travels-map">
				<iframe
					title="world-map"
					src={MY_MAP_EMBED}
					allowFullScreen
					loading="lazy"
				/>
			</div>

			{/* ── travels table ── */}
			<div className="travels-table-wrap">
				<div className="travels-table-header">
					<h2>Plans</h2>
					<button type="button" className="travels-new-btn" onClick={handleNew}>
						<Plus size={14} />
						New Travel
					</button>
				</div>

				<table className="travels-list-table">
					<thead>
						<tr>
							<th>Name</th>
							<th>Status</th>
							<th>Dates</th>
							<th>People</th>
							<th>Destinations</th>
						</tr>
					</thead>
					<tbody>
						{travels.map((t) => {
							const meta = STATUS_META[t.status];
							return (
								<tr key={t.id} className="travels-row" onClick={() => setSelected(t)}>
									<td className="travels-td-name">{t.name}</td>
									<td>
										<span
											className="travel-status-badge"
											style={{ background: `${meta.color}22`, color: meta.color }}
										>
											{meta.label}
										</span>
									</td>
									<td className="travels-td-dates">
										{t.start_date
											? `${fmtDate(t.start_date)} → ${fmtDate(t.end_date)}`
											: "—"}
									</td>
									<td className="travels-td-people">{t.people || "—"}</td>
									<td className="travels-td-dests">{t.destinations || "—"}</td>
								</tr>
							);
						})}
						{travels.length === 0 && (
							<tr>
								<td colSpan={5} className="travels-empty">
									No travels yet — click <strong>New Travel</strong> to start planning.
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
		</main>
	);
};

export default Travels;
