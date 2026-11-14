import { ExternalLink, Globe, Plus, ShieldCheck } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import TravelMap from "../components/travels/TravelMap";
import TravelModal from "../components/travels/TravelModal";
import { createChecklistItem, createTravel, getAllTravels } from "../services/db/travels";
import type { Travel, TravelStatus } from "../types/ITravel";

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
		? new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", {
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
		<main id="travels-v2">
			{selected && (
				<TravelModal
					travel={selected}
					onSave={load}
					onClose={() => setSelected(null)}
				/>
			)}

			{/* ── header ── */}
			<header className="tv-header">
				<div className="tv-title">
					<h1>Travels</h1>
				</div>
				<div className="tv-ext">
					<a
						href="https://www.passportindex.org/"
						target="_blank"
						rel="noreferrer"
					>
						<Globe size={13} />
						Passport Index
						<ExternalLink size={10} />
					</a>
					<a
						href="https://apply.joinsherpa.com/travel-restrictions?language=pt-BR"
						target="_blank"
						rel="noreferrer"
					>
						<ShieldCheck size={13} />
						Travel Restrictions
						<ExternalLink size={10} />
					</a>
				</div>
			</header>

			<div className="tv-content">
				{/* ── map ── */}
				<section className="tv-map">
					<TravelMap travels={travels} />
				</section>

				{/* ── travels table ── */}
				<section className="tv-plans">
					<div className="tv-plans-head">
						<h2>
							Plans
						</h2>
						<button type="button" className="tv-new" onClick={handleNew}>
							<Plus size={13} />
							New Travel
						</button>
					</div>

					<table>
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
									<tr key={t.id} onClick={() => setSelected(t)}>
										<td className="is-name">{t.name}</td>
										<td>
											<span
												className="tv-status"
												style={{
													background: `${meta.color}22`,
													color: meta.color,
													borderColor: `${meta.color}66`,
												}}
											>
												{meta.label}
											</span>
										</td>
										<td className="is-dates">
											{t.start_date
												? `${fmtDate(t.start_date)} → ${fmtDate(t.end_date)}`
												: "—"}
											{(() => {
												if (!t.start_date || t.status === "cancelled") return null;
												const today = new Date();
												today.setHours(0, 0, 0, 0);
												const start = new Date(`${t.start_date}T00:00:00`);
												const days = Math.ceil(
												(start.getTime() - today.getTime()) / 86_400_000,
												);
												const end = t.end_date
												? new Date(`${t.end_date}T00:00:00`)
												: start;
												if (days > 0 && days <= 365)
												return <span className="tv-count">in {days}d</span>;
												if (days <= 0 && today <= end)
												return <span className="tv-count is-now">now</span>;
												return null;
										})()}
										</td>
										<td className="is-people">{t.people || "—"}</td>
										<td className="is-dests">{t.destinations || "—"}</td>
									</tr>
								);
							})}
							{travels.length === 0 && (
								<tr>
									<td colSpan={5} className="is-empty">
										No travels yet — click <strong>New Travel</strong> to start
										planning.
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</section>
			</div>
		</main>
	);
};

export default Travels;
