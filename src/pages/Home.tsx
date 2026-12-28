import type React from "react";
import { useEffect, useState } from "react";
import Horologion from "../components/home/Horologion";
import HomeHeader from "../components/home/HomeHeader";
import PortalGrid from "../components/home/PortalGrid";
import ReadingCanon from "../components/home/ReadingCanon";
import TodayStrip from "../components/home/TodayStrip";
import WeekCycle from "../components/home/WeekCycle";
import { getAllAnimes } from "../services/db/anime";
import { getAllBooks } from "../services/db/books";
import { getTransactionsInRange } from "../services/db/finance";
import { getAllWorkouts } from "../services/db/training";
import { monthRange, toYYYYMM } from "../services/monthlyCashFlowHelper";
import { icon } from "../services/icons";
import type { Anime } from "../types/IAnime";
import type { Book } from "../types/IBooks";
import type { Workout } from "../types/ITraining";

// animes sitting on a weekday list (alone: "sunday"…, together: "sun"…) are airing
const AIRING_TAGS = new Set([
	"sunday",
	"monday",
	"tuesday",
	"wednesday",
	"thursday",
	"friday",
	"saturday",
	"sun",
	"mon",
	"tue",
	"wed",
	"thu",
	"fri",
	"sat",
]);

const Home: React.FC = () => {
	const [workouts, setWorkouts] = useState<Workout[]>([]);
	const [books, setBooks] = useState<Book[]>([]);
	const [animeCount, setAnimeCount] = useState(0);
	const [income, setIncome] = useState(0);
	const [expense, setExpense] = useState(0);

	useEffect(() => {
		const [start, end] = monthRange(toYYYYMM(new Date()));
		getTransactionsInRange(start, end).then((txs) => {
			setIncome(
				txs
					.filter((t) => t.type === "income")
					.reduce((s, t) => s + t.value_cents, 0),
			);
			setExpense(
				txs
					.filter((t) => t.type === "expense")
					.reduce((s, t) => s + t.value_cents, 0),
			);
		});
		getAllWorkouts().then(setWorkouts);
		getAllBooks().then(setBooks);
		getAllAnimes().then((list) =>
			setAnimeCount(
				(list as Anime[]).filter((a) => AIRING_TAGS.has(a.tag)).length,
			),
		);
	}, []);

	return (
		<main
			id="home-v2"
			style={
				{
					"--chevron": `url("${icon("chevron")}")`,
				} as React.CSSProperties
			}
		>
			<HomeHeader income={income} expense={expense} books={books} />

			<TodayStrip workouts={workouts} books={books} />

			<div className="hm-layout">
				<aside className="hm-aside">
					<ReadingCanon books={books} />
				</aside>

				<div className="hm-main">
					<PortalGrid animeCount={animeCount} />
					<Horologion />
					<WeekCycle workouts={workouts} />
				</div>
			</div>
		</main>
	);
};

export default Home;
