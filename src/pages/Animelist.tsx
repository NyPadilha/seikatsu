import { ChevronDown, ChevronUp } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import AddAnimeModal from "../components/animelist/AddAnimeModal";
import AddMediaModal from "../components/animelist/AddMediaModal";
import AnimeCard from "../components/animelist/AnimeCard";
import AnimeHeader, { AnimeActions } from "../components/animelist/AnimeHeader";
import {
	addNewSeason,
	deleteNewSeason,
	getAllAnimes,
} from "../services/db/anime";
import { useStuck } from "../hooks/useStuck";
import { COPY } from "../services/copy";
import { getJsonSetting, getSetting, setSetting } from "../services/settings";
import { ALONE_TAGS, type Anime, TOGETHER_TAGS } from "../types/IAnime";

const DAY_KEYS = ALONE_TAGS; // keys of the stored "open" state

const alphabetical = (a: Anime, b: Anime) => a.title.localeCompare(b.title);

// new season entries keep their air date ("dd/mm") in the description
const byAirDate = (a: Anime, b: Anime) => {
	const [dayA, monthA] = a.description.split("/").map(Number);
	const [dayB, monthB] = b.description.split("/").map(Number);
	return monthA !== monthB ? monthA - monthB : dayA - dayB;
};

const allOpen = () =>
	Object.fromEntries(DAY_KEYS.map((key) => [key, true])) as Record<
		string,
		boolean
	>;

// which weekdays are expanded, kept apart for the alone and together lists
type OpenDays = Record<string, boolean>;

const readOpenDays = (alone: boolean): OpenDays =>
	getJsonSetting<Record<string, OpenDays>>("watchlist_open_days", {})[
		alone ? "alone" : "together"
	] ?? allOpen();

const saveOpenDays = (alone: boolean, days: OpenDays) =>
	setSetting(
		"watchlist_open_days",
		JSON.stringify({
			...getJsonSetting<Record<string, OpenDays>>("watchlist_open_days", {}),
			[alone ? "alone" : "together"]: days,
		}),
	);

const isAlone = () => getSetting("watchlist_alone") === "true";

// Northern-hemisphere anime seasons: Winter Jan-Mar, Spring Apr-Jun, ...
const currentSeason = (): string => {
	const now = new Date();
	const names = ["Winter", "Spring", "Summer", "Autumn"];
	return `${names[Math.floor(now.getMonth() / 3)]} ${now.getFullYear()}`;
};

const Animelist: React.FC = () => {
	const copy = COPY.anime;
	const [animes, setAnimes] = useState<Anime[]>([]);
	const [isAddAnimeModalOpen, setIsAddAnimeModalOpen] = useState(false);
	const [isAddMediaModalOpen, setIsAddMediaModalOpen] = useState(false);
	const [fetchingSeason, setFetchingSeason] = useState(false);
	const [alone, setAlone] = useState<boolean>(isAlone);
	const [openDays, setOpenDays] = useState<OpenDays>(() =>
		readOpenDays(isAlone()),
	);
	const bar = useRef<HTMLDivElement>(null);
	const stuck = useStuck(bar);

	useEffect(() => {
		getAllAnimes().then(setAnimes);
	}, []);

	const tagsFor = (isAlone: boolean): readonly string[] => (isAlone ? ALONE_TAGS : TOGETHER_TAGS);
	const withTag = (tag: string) =>
		animes.filter((a) => a.tag === tag).sort(alphabetical);
	const countFor = (isAlone: boolean) =>
		animes.filter((a) => tagsFor(isAlone).includes(a.tag)).length;

	const finished = withTag("finished_airing");
	const incoming = animes.filter((a) => a.tag === "new_season").sort(byAirDate);

	const replace = (updated: Anime) =>
		setAnimes((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
	const remove = (id: number) =>
		setAnimes((prev) => prev.filter((a) => a.id !== id));

	const toggleDay = (day: string) => {
		const updated = { ...openDays, [day]: !openDays[day] };
		setOpenDays(updated);
		saveOpenDays(alone, updated);
	};

	const chooseTab = (value: boolean) => {
		setSetting("watchlist_alone", String(value));
		setOpenDays(readOpenDays(value));
		setAlone(value);
	};

	const handleAddNewSeason = async () => {
		setFetchingSeason(true);
		try {
			const season = await addNewSeason();
			setAnimes((prev) => [
				...prev,
				...season.filter((s) => !prev.some((a) => a.id === s.id)),
			]);
		} finally {
			setFetchingSeason(false);
		}
	};

	const handleDeleteNewSeason = async () => {
		await deleteNewSeason();
		setAnimes((prev) => prev.filter((a) => a.tag !== "new_season"));
	};

	const card = (anime: Anime, variant: "day" | "shelf") => (
		<AnimeCard
			key={anime.id}
			anime={anime}
			variant={variant}
			onDelete={() => remove(anime.id)}
			onUpdate={replace}
		/>
	);

	const actions = {
		fetching: fetchingSeason,
		onNewSeason: handleAddNewSeason,
		onAdd: () => setIsAddAnimeModalOpen(true),
		onAddMedia: () => setIsAddMediaModalOpen(true),
	};

	return (
		<main id="anime-v2">
			{isAddAnimeModalOpen && (
				<AddAnimeModal
					onAdd={(anime) => setAnimes((prev) => [...prev, anime])}
					close={() => setIsAddAnimeModalOpen(false)}
				/>
			)}
			{isAddMediaModalOpen && (
				<AddMediaModal
					onAdd={(media) => setAnimes((prev) => [...prev, media])}
					close={() => setIsAddMediaModalOpen(false)}
				/>
			)}

			<AnimeHeader {...actions} />

			<div className="an-content">
				{/* once the head has scrolled away this bar stays, and the tools come into it */}
				<div ref={bar} className={`an-tabs${stuck ? " is-stuck" : ""}`}>
					<div className="an-tab-list">
						<button
							type="button"
							className={alone ? "is-active" : ""}
							onClick={() => chooseTab(true)}
						>
							{copy.alone}
							<span>{countFor(true)} series</span>
						</button>
						<button
							type="button"
							className={alone ? "" : "is-active"}
							onClick={() => chooseTab(false)}
						>
							{copy.together}
							<span>{countFor(false)} series</span>
						</button>
					</div>
					{stuck ? (
						<AnimeActions {...actions} />
					) : (
						<p className="an-season">
							{copy.season}: <strong>{currentSeason()}</strong>
						</p>
					)}
				</div>

				<div className="an-days">
					{tagsFor(alone).map((tag, idx) => {
						const list = withTag(tag);
						const key = DAY_KEYS[idx];
						const open = openDays[key] !== false;
						const pending = list.reduce((n, a) => n + a.eps_to_watch, 0);
						const isToday = idx === new Date().getDay();
						return (
							<section
								key={tag}
								className={`an-day${open ? " is-open" : ""}${list.length === 0 ? " is-empty" : ""}${pending > 0 ? " has-pending" : ""}${isToday ? " is-today" : ""}`}
							>
								<button
									type="button"
									className="an-day-bar"
									onClick={() => toggleDay(key)}
									aria-expanded={open}
								>
									<span className="an-day-name">
										{open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
										{copy.days[idx]}
										{isToday && <span className="an-day-today">today</span>}
									</span>
									<span className="an-day-side">
										{pending > 0 && (
											<span className="an-day-pending">
												{pending} {pending === 1 ? "ep" : "eps"} to watch
											</span>
										)}
										<span className="an-day-count">{list.length} series</span>
									</span>
								</button>
								{open && list.length > 0 && (
									<div className="an-day-deck">
										{list.map((anime) => card(anime, "day"))}
									</div>
								)}
							</section>
						);
					})}
				</div>

				<section className="an-shelf">
					<div className="an-shelf-head">
						<div className="an-shelf-title">
							<h2>{copy.finished.title}</h2>
						</div>
						<span>{copy.finished.count(finished.length)}</span>
					</div>
					<div className="an-grid">
						{finished.map((anime) => card(anime, "shelf"))}
					</div>
				</section>

				<section className="an-shelf">
					<div className="an-shelf-head">
						<div className="an-shelf-title">
							<h2>{copy.incoming.title}</h2>
						</div>
						<div className="an-shelf-side">
							<span>{copy.incoming.count(incoming.length)}</span>
							{incoming.length > 0 && (
								<button type="button" onClick={handleDeleteNewSeason}>
									Delete season
								</button>
							)}
						</div>
					</div>
					<div className="an-grid">
						{incoming.map((anime) => card(anime, "shelf"))}
					</div>
					{incoming.length === 0 && (
						<p className="an-empty">
							Nothing here yet. Use “Get new season” to fetch it.
						</p>
					)}
				</section>
			</div>
		</main>
	);
};

export default Animelist;
