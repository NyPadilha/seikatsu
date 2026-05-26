import {
	BookOpen,
	Cross,
	// Database,
	DollarSign,
	Dumbbell,
	Map as MapIcon,
	// Settings,
	Target,
	Tv,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DailyPlanner from "../components/DailyPlanner";
// import HabitCard from "../components/HabitCard";
import HabitSettingsModal from "../components/HabitSettingsModal";
import SkillRow from "../components/SkillRow";
import SummaryStrip from "../components/SummaryStrip";
// import TursoSetupModal from "../components/TursoSetupModal";
import WeekPlanner from "../components/WeekPlanner";
import { getTransactionsInRange } from "../services/db/finance";
import { getAllSkills, getHabitsWithLogs } from "../services/db/home";
import { getAllWorkouts } from "../services/db/training";
// import { isTursoConfigured } from "../services/db/turso";
import { today as todayStr } from "../services/investmentsHelper";
import { monthRange, toYYYYMM } from "../services/monthlyCashFlowHelper";
import type { HabitWithLog, Skill } from "../types/IHome";
import type { Workout } from "../types/ITraining";

const NAV_CARDS = [
	{
		to: "/animelist",
		label: "Anime",
		icon: <Tv size={22} />,
		color: "#E8B931",
	},
	{
		to: "/books",
		label: "Books",
		icon: <BookOpen size={22} />,
		color: "#3b82f6",
	},
	{
		to: "/finance",
		label: "Finance",
		icon: <DollarSign size={22} />,
		color: "#008043",
	},
	{
		to: "/goals",
		label: "Goals",
		icon: <Target size={22} />,
		color: "#a855f7",
	},
	{
		to: "/training",
		label: "Training",
		icon: <Dumbbell size={22} />,
		color: "#f97316",
	},
	{
		to: "/travels",
		label: "Travels",
		icon: <MapIcon size={22} />,
		color: "#06b6d4",
	},
	{
		to: "/health",
		label: "Health",
		icon: <Cross size={22} />,
		color: "#EC221F",
	},
];

const Home: React.FC = () => {
	const [habits, setHabits] = useState<HabitWithLog[]>([]);
	const [skills, setSkills] = useState<Skill[]>([]);
	const [workouts, setWorkouts] = useState<Workout[]>([]);
	const [showHabitSettings, setShowHabitSettings] = useState(false);
	// const [showTursoSetup, setShowTursoSetup] = useState(false);
	// const [tursoReady, setTursoReady] = useState(isTursoConfigured());
	const [income, setIncome] = useState(0);
	const [expense, setExpense] = useState(0);
	const today = todayStr();

	const loadHabits = async () => {
		setHabits(await getHabitsWithLogs(today));
	};

	const loadSkills = async () => {
		setSkills(await getAllSkills());
	};

	const loadFinance = async () => {
		const [start, end] = monthRange(toYYYYMM(new Date()));
		const txs = await getTransactionsInRange(start, end);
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
	};

	const loadWorkouts = async () => {
		const all = await getAllWorkouts();
		setWorkouts(all);
	};

	useEffect(() => {
		loadHabits();
		loadSkills();
		loadFinance();
		loadWorkouts();
	}, []);

	return (
		<main id="home">
			{showHabitSettings && (
				<HabitSettingsModal
					habits={habits}
					onSave={loadHabits}
					onClose={() => setShowHabitSettings(false)}
				/>
			)}
			{/* {showTursoSetup && (
				<TursoSetupModal
					onSave={() => {
						setTursoReady(true);
						loadHabits();
					}}
					onClose={() => setShowTursoSetup(false)}
				/>
			)} */}

			{/* ── time progress ── */}
			<div className="home-progress-wrap">
				<iframe
					title="time-progress-bar"
					src="https://indify.co/widgets/live/progressBar/OGDIEMrNCVgIdbGcwx3B"
					className="home-progress-bar"
				/>
			</div>

			{/* ── summary strip ── */}
			<SummaryStrip income={income} expense={expense} />

			{/* ── main layout ── */}
			<div className="home-layout">
				{/* left: habits + skills */}
				<div className="home-left">
					{/* habits */}
					{/* <div className="home-section">
						<div className="home-section-header">
							<h2>Habits</h2>
							<div className="home-section-actions">
								<button
									type="button"
									className={`home-section-action ${tursoReady ? "" : "home-turso-warn"}`}
									onClick={() => setShowTursoSetup(true)}
									title={tursoReady ? "Turso cloud settings" : "Connect Turso to sync habits"}
								>
									<Database size={13} />
								</button>
								<button
									type="button"
									className="home-section-action"
									onClick={() => setShowHabitSettings(true)}
									title="Habit settings"
								>
									<Settings size={13} />
								</button>
							</div>
						</div>
						<div className="habits-grid">
							{habits.map((h) => (
								<HabitCard
									key={h.id}
									habit={h}
									today={today}
									onLog={loadHabits}
								/>
							))}
						</div>
					</div> */}

					{/* skills */}
					<div className="home-section">
						<div className="home-section-header">
							<h2>Skills</h2>
						</div>
						<div className="skills-list">
							{skills.map((s) => (
								<SkillRow key={s.id} skill={s} onUpdate={loadSkills} />
							))}
						</div>
					</div>
				</div>

				{/* right: nav grid */}
				<div className="home-right">
					<div className="home-section">
						<div className="home-section-header">
							<h2>Navigate</h2>
						</div>
						<div className="nav-grid">
							{NAV_CARDS.map((card) => (
								<Link key={card.to} to={card.to} className="nav-card">
									<div className="nav-card-icon" style={{ color: card.color }}>
										{card.icon}
									</div>
									<span className="nav-card-label">{card.label}</span>
								</Link>
							))}
						</div>
					</div>

					{/* ── daily planner ── */}
					<div className="home-section">
						<DailyPlanner />
					</div>

					{/* ── week planner ── */}
					<div className="home-section">
						<WeekPlanner workouts={workouts} />
					</div>
				</div>
			</div>
		</main>
	);
};

export default Home;
