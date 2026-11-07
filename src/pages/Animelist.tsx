import {
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	Plus,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import AddAnimeModal from "../components/animelist/AddAnimeModal";
import AnimeCard from "../components/animelist/AnimeCard";
import animelistSwitchCase from "../services/animelistSwitchCase";
import {
	addNewSeason,
	deleteNewSeason,
	getAllAnimes,
} from "../services/db/anime";
import type { Anime } from "../types/IAnime";

const Animelist: React.FC = () => {
	const [sunday, setSunday] = useState<Anime[]>([]);
	const [monday, setMonday] = useState<Anime[]>([]);
	const [tuesday, setTuesday] = useState<Anime[]>([]);
	const [wednesday, setWednesday] = useState<Anime[]>([]);
	const [thursday, setThursday] = useState<Anime[]>([]);
	const [friday, setFriday] = useState<Anime[]>([]);
	const [saturday, setSaturday] = useState<Anime[]>([]);
	const [newSeason, setNewSeason] = useState<Anime[]>([]);
	const [sun, setSun] = useState<Anime[]>([]);
	const [mon, setMon] = useState<Anime[]>([]);
	const [tue, setTue] = useState<Anime[]>([]);
	const [wed, setWed] = useState<Anime[]>([]);
	const [thu, setThu] = useState<Anime[]>([]);
	const [fri, setFri] = useState<Anime[]>([]);
	const [sat, setSat] = useState<Anime[]>([]);
	const [finishedAiring, setFinishedAiring] = useState<Anime[]>([]);
	const [isAddAnimeModalOpen, setIsAddAnimeModalOpen] =
		useState<boolean>(false);
	const [alone, setAlone] = useState<boolean>(() => {
		return localStorage.getItem("alone") === "true";
	});
	const [openDays, setOpenDays] = useState<Record<string, boolean>>(() => {
		const key =
			localStorage.getItem("alone") === "true"
				? "openDays-alone"
				: "openDays-together";
		const stored = localStorage.getItem(key);
		return stored
			? JSON.parse(stored)
			: {
					sunday: true,
					monday: true,
					tuesday: true,
					wednesday: true,
					thursday: true,
					friday: true,
					saturday: true,
				};
	});

	const toggleDay = (day: string) => {
		setOpenDays((prev) => {
			const updated = { ...prev, [day]: !prev[day] };
			const key = alone ? "openDays-alone" : "openDays-together";
			localStorage.setItem(key, JSON.stringify(updated));
			return updated;
		});
	};

	const handleSetAlone = (value: boolean) => {
		localStorage.setItem("alone", String(value));
		const key = value ? "openDays-alone" : "openDays-together";
		const stored = localStorage.getItem(key);
		setOpenDays(
			stored
				? JSON.parse(stored)
				: {
						sunday: true,
						monday: true,
						tuesday: true,
						wednesday: true,
						thursday: true,
						friday: true,
						saturday: true,
					},
		);
		setAlone(value);
	};

	const clearState = () => {
		setSunday([]);
		setMonday([]);
		setTuesday([]);
		setWednesday([]);
		setThursday([]);
		setFriday([]);
		setSaturday([]);
		setNewSeason([]);
		setSun([]);
		setMon([]);
		setTue([]);
		setWed([]);
		setThu([]);
		setFri([]);
		setSat([]);
		setFinishedAiring([]);
	};

	const handleAddNewSeason = async () => {
		const season = await addNewSeason();
		setNewSeason(season);
	};

	const handleDeleteNewSeason = async () => {
		await deleteNewSeason();
		setNewSeason([]);
	};

	useEffect(() => {
		const fetchData = async () => {
			const animelist = (await getAllAnimes()) as Anime[];
			clearState();
			animelist.forEach((anime: Anime) => {
				animelistSwitchCase(
					anime,
					setSunday,
					setMonday,
					setTuesday,
					setWednesday,
					setThursday,
					setFriday,
					setSaturday,
					setNewSeason,
					setSun,
					setMon,
					setTue,
					setWed,
					setThu,
					setFri,
					setSat,
					setFinishedAiring,
				);
			});
		};
		fetchData();
	}, []);

	return (
		<main id="animelist">
			{isAddAnimeModalOpen && (
				<AddAnimeModal
					onAdd={(anime) => setFinishedAiring((prev) => [...prev, anime])}
					close={() => setIsAddAnimeModalOpen(false)}
				/>
			)}
			<section className="main-bar">
				<button type="button" onClick={() => handleSetAlone(!alone)}>
					<ChevronLeft size={18} strokeWidth={4} />
				</button>
				<div>
					<p className="inv">99</p>
					<h2>{alone ? "Alone" : "Together"}</h2>
					<p>
						{alone
							? sunday.length +
								monday.length +
								tuesday.length +
								wednesday.length +
								thursday.length +
								friday.length +
								saturday.length
							: sun.length +
								mon.length +
								tue.length +
								wed.length +
								thu.length +
								fri.length +
								sat.length}
					</p>
				</div>
				<button type="button" onClick={() => handleSetAlone(!alone)}>
					<ChevronRight size={18} strokeWidth={4} />
				</button>
			</section>

			{(() => {
				const days: { key: string; label: string; animes: Anime[] }[] = [
					{ key: "sunday", label: "Sunday", animes: alone ? sunday : sun },
					{ key: "monday", label: "Monday", animes: alone ? monday : mon },
					{ key: "tuesday", label: "Tuesday", animes: alone ? tuesday : tue },
					{
						key: "wednesday",
						label: "Wednesday",
						animes: alone ? wednesday : wed,
					},
					{
						key: "thursday",
						label: "Thursday",
						animes: alone ? thursday : thu,
					},
					{ key: "friday", label: "Friday", animes: alone ? friday : fri },
					{
						key: "saturday",
						label: "Saturday",
						animes: alone ? saturday : sat,
					},
				];

				return days.map(({ key, label, animes }) => (
					<div key={key} className="weekday">
						<section className="weekday-bar">
							<button type="button" className="inv">
								<ChevronUp size={18} />
							</button>
							<div>
								<p className="inv">{animes.length}</p>
								<h2>{label}</h2>
								<p>{animes.length}</p>
							</div>
							<button type="button" onClick={() => toggleDay(key)}>
								{openDays[key] ? (
									<ChevronUp size={18} strokeWidth={4} />
								) : (
									<ChevronDown size={18} strokeWidth={4} />
								)}
							</button>
						</section>
						{openDays[key] && (
							<section className="deck">
								{animes.map((anime) => (
									<AnimeCard
										key={anime.id}
										anime={anime}
										onDelete={() => {
											const setter = alone
												? [
														setSunday,
														setMonday,
														setTuesday,
														setWednesday,
														setThursday,
														setFriday,
														setSaturday,
													]
												: [
														setSun,
														setMon,
														setTue,
														setWed,
														setThu,
														setFri,
														setSat,
													];
											const idx = [
												"sunday",
												"monday",
												"tuesday",
												"wednesday",
												"thursday",
												"friday",
												"saturday",
											].indexOf(key);
											setter[idx]((prev) =>
												prev.filter((a) => a.id !== anime.id),
											);
										}}
										onUpdate={(updated) => {
											const setter = alone
												? [
														setSunday,
														setMonday,
														setTuesday,
														setWednesday,
														setThursday,
														setFriday,
														setSaturday,
													]
												: [
														setSun,
														setMon,
														setTue,
														setWed,
														setThu,
														setFri,
														setSat,
													];
											const idx = [
												"sunday",
												"monday",
												"tuesday",
												"wednesday",
												"thursday",
												"friday",
												"saturday",
											].indexOf(key);
											setter[idx]((prev) =>
												prev.filter((a) => a.id !== updated.id),
											);
											animelistSwitchCase(
												updated,
												setSunday,
												setMonday,
												setTuesday,
												setWednesday,
												setThursday,
												setFriday,
												setSaturday,
												setNewSeason,
												setSun,
												setMon,
												setTue,
												setWed,
												setThu,
												setFri,
												setSat,
												setFinishedAiring,
											);
										}}
									/>
								))}
							</section>
						)}
					</div>
				));
			})()}

			<section className="finished-airing-bar">
				<button type="button" className="inv">
					<Plus size={20} />
				</button>
				<h2>Finished Airing</h2>
				<button type="button">
					<Plus
						size={18}
						strokeWidth={4}
						onClick={() => setIsAddAnimeModalOpen(true)}
					/>
				</button>
			</section>
			<section className="deck">
				{finishedAiring.map((anime) => (
					<AnimeCard
						key={anime.id}
						anime={anime}
						onDelete={() => {
							setFinishedAiring(
								finishedAiring.filter((a) => a.id !== anime.id),
							);
						}}
						onUpdate={(anime) => {
							setFinishedAiring(
								finishedAiring.filter((a) => a.id !== anime.id),
							);
							animelistSwitchCase(
								anime,
								setSunday,
								setMonday,
								setTuesday,
								setWednesday,
								setThursday,
								setFriday,
								setSaturday,
								setNewSeason,
								setSun,
								setMon,
								setTue,
								setWed,
								setThu,
								setFri,
								setSat,
								setFinishedAiring,
							);
						}}
					/>
				))}
			</section>

			<section className="new-season-bar">
				<button type="button" onClick={() => handleAddNewSeason()}>
					Get New Season
				</button>
				<div>
					<h2>New Season</h2>
					<p>{newSeason.length}</p>
				</div>
				<button type="button" onClick={() => handleDeleteNewSeason()}>
					Delete Season
				</button>
			</section>
			<section className="deck">
				{newSeason.map((anime) => (
					<AnimeCard
						key={anime.id}
						anime={anime}
						onDelete={() => {
							setNewSeason(newSeason.filter((a) => a.id !== anime.id));
						}}
						onUpdate={(anime) => {
							setNewSeason(newSeason.filter((a) => a.id !== anime.id));
							animelistSwitchCase(
								anime,
								setSunday,
								setMonday,
								setTuesday,
								setWednesday,
								setThursday,
								setFriday,
								setSaturday,
								setNewSeason,
								setSun,
								setMon,
								setTue,
								setWed,
								setThu,
								setFri,
								setSat,
								setFinishedAiring,
							);
						}}
					/>
				))}
			</section>
		</main>
	);
};

export default Animelist;
