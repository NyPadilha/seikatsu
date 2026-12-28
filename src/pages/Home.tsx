import type React from "react";
import { useEffect, useState } from "react";
import Frame from "../components/art/Frame";
import { Initial, stonePanel } from "../components/art/Ornaments";
import DayRing from "../components/home/DayRing";
import { AddActivity, SleepAndFast } from "../components/home/PlannerModals";
import ReadingPanel from "../components/home/ReadingPanel";
import Sections from "../components/home/Sections";
import TodayPanel from "../components/home/TodayPanel";
import {
	bookYear,
	buildSections,
	dayOfYear,
	daysInYear,
	useHomeData,
} from "../components/home/useHomeData";
import { describeMoment, hoursOf, modeFor, momentAt, usePlanner } from "../components/home/usePlanner";
import WeekRow from "../components/home/WeekRow";
import { ordinal } from "../components/home/words";
import { useNow } from "../hooks/useNow";
import { useTheme } from "../hooks/useTheme";
import type { PlannerMode } from "../services/db/planner";
import { MONTHS, WEEKDAYS } from "../services/dates";
import type { Theme } from "../services/theme";

/** a stone panel in the Cathedral, a column of the page in the Scriptorium */
const Panel: React.FC<{ theme: Theme; children: React.ReactNode }> = ({ theme, children }) =>
	theme === "cathedral" ? (
		<Frame className="hm-panel" draw={stonePanel(22)}>
			{children}
		</Frame>
	) : (
		<div className="hm-panel">{children}</div>
	);

const Home: React.FC = () => {
	const theme = useTheme();
	const now = useNow(30_000);
	const nowMin = now.getHours() * 60 + now.getMinutes();
	const todayMode = modeFor(now);
	const [mode, setMode] = useState<PlannerMode>(todayMode);
	const [adding, setAdding] = useState(false);
	const [editingRhythm, setEditingRhythm] = useState(false);

	// follow the calendar: switch by itself when the day crosses into or out of the weekend
	useEffect(() => {
		setMode(todayMode);
	}, [todayMode]);

	const shown = usePlanner(mode);
	// today's plan, for the "now" line; read again whenever the other mode is shown
	const todays = usePlanner(todayMode, mode);
	const live = mode === todayMode;
	const today = live ? shown : todays;

	const data = useHomeData();
	const books = bookYear(data.books, data.goals, now);
	const cards = buildSections(data, now, books);

	const moment = momentAt(nowMin, today.settings, today.blocks);
	const { head, left } = describeMoment(nowMin, moment);
	const ringState = live
		? moment.current
			? moment.current.sleep
				? "asleep"
				: moment.current.label.toLowerCase()
			: "free"
		: mode;

	const weekday = WEEKDAYS[now.getDay()];
	const month = MONTHS[now.getMonth()];
	const year = now.getFullYear();
	const dayLine = `day ${dayOfYear(now)} of ${daysInYear(year)}`;

	return (
		<main id="home" className={`is-${theme}`}>
			<header className="hm-head">
				<div className="hm-title">
					{theme === "cathedral" ? (
						<h1 className="hm-name">Seikatsu</h1>
					) : (
						<h1 className="hm-name">
							<Initial letter="S" pigment="#2b4a8b" size={96} />
							<span>eikatsu</span>
						</h1>
					)}
					<p className="hm-date">
						{theme === "cathedral"
							? `${weekday} · ${now.getDate()} ${month} ${year} · `
							: `${weekday} · the ${ordinal(now.getDate())} of ${month} ${year} · `}
						<span className="hm-old">{dayLine}</span>
					</p>
				</div>
				<div className="hm-now">
					<p className="hm-now-label">Now</p>
					<p className="hm-now-head">
						{theme === "scriptorium" && <span className="manicule">&#9758;</span>}
						{head}
					</p>
					<p className="hm-now-left">{left}</p>
				</div>
			</header>

			<section className="hm-dayrow">
				<Panel theme={theme}>
					{shown.ready && (
						<TodayPanel
							theme={theme}
							rows={hoursOf(shown.settings, shown.blocks, live ? nowMin : null)}
							mode={mode}
							todayMode={todayMode}
							onMode={setMode}
							onAdd={() => setAdding(true)}
							onEditRhythm={() => setEditingRhythm(true)}
							onRemove={shown.removeBlock}
						/>
					)}
				</Panel>

				<div className="hm-ring">
					{shown.ready && (
						<DayRing
							theme={theme}
							settings={shown.settings}
							blocks={shown.blocks}
							nowMin={live ? nowMin : null}
							state={ringState}
						/>
					)}
				</div>

				<Panel theme={theme}>
					<ReadingPanel books={data.books} year={books} />
				</Panel>
			</section>

			{data.loaded && <Sections theme={theme} cards={cards} />}

			<WeekRow theme={theme} workouts={data.workouts} today={now.getDay()} />

			{adding && (
				<AddActivity
					theme={theme}
					mode={mode}
					onClose={() => setAdding(false)}
					onSave={async (block) => {
						await shown.addBlock(block);
						setAdding(false);
					}}
				/>
			)}
			{editingRhythm && (
				<SleepAndFast
					mode={mode}
					settings={shown.settings}
					onChange={shown.saveSettings}
					onClose={() => setEditingRhythm(false)}
				/>
			)}
		</main>
	);
};

export default Home;
