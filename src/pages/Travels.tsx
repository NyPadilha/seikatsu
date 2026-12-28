import { ExternalLink, Globe, ShieldCheck } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import PageTitle from "../components/art/PageTitle";
import { isPastTravel, STATUS_LABEL, STATUS_TONE } from "../components/travels/status";
import TravelMap from "../components/travels/TravelMap";
import TravelModal from "../components/travels/TravelModal";
import { createTravel, getAllTravels } from "../services/db/travels";
import { useTheme } from "../hooks/useTheme";
import type { Travel } from "../types/ITravel";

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
	const theme = useTheme();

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
				<PageTitle section="travels" title="Travels" />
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
						<h2>Plans</h2>
						<button type="button" className="tv-new" onClick={handleNew}>
							New travel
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
								return (
									<tr
										key={t.id}
										className={isPastTravel(t.status) ? "is-past" : undefined}
										onClick={() => setSelected(t)}
									>
										<td className="is-name">{t.name}</td>
										<td>
											<span
												className="tv-status"
												style={{ "--tone": STATUS_TONE[theme][t.status] } as React.CSSProperties}
											>
												{STATUS_LABEL[t.status]}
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
										No travels yet — click <strong>New travel</strong> to start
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
