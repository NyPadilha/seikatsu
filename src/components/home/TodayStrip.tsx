import {
	CalendarClock,
	Dumbbell,
	Plane,
	Repeat,
	BookOpen,
	TrendingUp,
	Tv,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllAnimes } from "../../services/db/anime";
import {
	getRecurringLogForMonth,
	getRecurringRules,
} from "../../services/db/finance";
import {
	getAllPlannerBlocks,
	type PlannerBlock,
} from "../../services/db/planner";
import { getAllMonthlyFlow } from "../../services/db/investments";
import { getAllTravels } from "../../services/db/travels";
import { readCalc } from "../../services/bookCalc";
import { prevMonth, toYYYYMM } from "../../services/monthlyCashFlowHelper";
import { MONTHS, WEEKDAYS_SHORT, toDateStr } from "../../services/dates";
import { getWeekPlan } from "../../services/settings";
import { ALONE_TAGS, type Anime, TOGETHER_TAGS } from "../../types/IAnime";
import type { Book } from "../../types/IBooks";
import type { Workout } from "../../types/ITraining";

const fmtMin = (min: number) =>
	`${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// pages/day the linked calculator asks for to finish the lead book on time
const pagesToday = (books: Book[]): number | null => {
	const lead = books.find((b) => b.status === "reading");
	if (!lead) return null;
	for (const id of ["1", "2"]) {
		const c = readCalc(id);
		if (c.bookId !== lead.id || c.totalPages <= 0 || c.days <= 0) continue;
		return Math.max(0, Math.ceil((c.totalPages - c.currentPage) / c.days));
	}
	return null;
};

interface TodayStripProps {
	workouts: Workout[];
	books: Book[];
}

// one glance: what today asks of you, each chip linking to its page
const TodayStrip: React.FC<TodayStripProps> = ({ workouts, books }) => {
	const [blocks, setBlocks] = useState<PlannerBlock[]>([]);
	const [animes, setAnimes] = useState<Anime[]>([]);
	const [pendingBills, setPendingBills] = useState(0);
	const [trip, setTrip] = useState<{ name: string; days: number } | null>(null);
	// last month, while Monthly Results has no entry for it
	const [resultsDue, setResultsDue] = useState<string | null>(null);

	const now = new Date();
	const day = now.getDay();
	const weekend = day === 0 || day === 6;

	useEffect(() => {
		getAllPlannerBlocks(weekend ? "weekend" : "weekday").then(setBlocks);
		getAllAnimes().then(setAnimes);
		const month = toYYYYMM(new Date());
		Promise.all([getRecurringRules(), getRecurringLogForMonth(month)]).then(
			([rules, log]) => {
				const logged = new Set(log.map((l) => l.rule_id));
				setPendingBills(
					rules.filter(
						(r) =>
							r.active === 1 &&
							r.start_month <= month &&
							(!r.end_month || r.end_month >= month) &&
							!logged.has(r.id),
					).length,
				);
			},
		);
		getAllMonthlyFlow().then((flows) => {
			const last = prevMonth(toYYYYMM(new Date()));
			if (flows.length > 0 && !flows.some((f) => f.date === last))
				setResultsDue(last);
		});
		getAllTravels().then((travels) => {
			const today = toDateStr();
			const next = travels
				.filter(
					(t) =>
						t.start_date &&
						t.start_date >= today &&
						(t.status === "planning" ||
							t.status === "confirmed" ||
							t.status === "upcoming"),
				)
				.sort((a, b) => (a.start_date ?? "").localeCompare(b.start_date ?? ""))[0];
			if (next?.start_date) {
				const days = Math.ceil(
					(new Date(`${next.start_date}T00:00:00`).getTime() - now.getTime()) /
						86_400_000,
				);
				if (days <= 60) setTrip({ name: next.name, days });
			}
		});
	}, [weekend]);

	// planner: what block is running now, what comes next
	const nowMin = now.getHours() * 60 + now.getMinutes();
	const sorted = [...blocks].sort((a, b) => a.start_minutes - b.start_minutes);
	const current = sorted.find(
		(b) => nowMin >= b.start_minutes && nowMin < b.end_minutes,
	);
	const next = sorted.find((b) => b.start_minutes > nowMin);

	// workout from the week planner
	const planned = getWeekPlan()[WEEKDAYS_SHORT[day]] ?? "";
	const workoutLabel =
		planned === "rest"
			? "Rest"
			: (workouts.find((w) => String(w.id) === planned)?.name ?? "—");

	// series airing today + their waiting episodes
	const todayTags = new Set([ALONE_TAGS[day], TOGETHER_TAGS[day]]);
	const airing = animes.filter((a) => todayTags.has(a.tag as never));
	const eps = airing.reduce((s, a) => s + a.eps_to_watch, 0);

	const pages = pagesToday(books);

	return (
		<div className="hm-today">
			<div className="hm-today-item">
				<CalendarClock size={14} />
				<div>
					<span>Now</span>
					<strong>
						{current
							? `${current.label} · until ${fmtMin(current.end_minutes)}`
							: next
								? `Free · ${next.label} at ${fmtMin(next.start_minutes)}`
								: "Free"}
					</strong>
				</div>
			</div>

			<Link to="/training" className="hm-today-item">
				<Dumbbell size={14} />
				<div>
					<span>Workout</span>
					<strong>{workoutLabel}</strong>
				</div>
			</Link>

			<Link to="/animelist" className="hm-today-item">
				<Tv size={14} />
				<div>
					<span>Airing today</span>
					<strong>
						{airing.length === 0
							? "Nothing"
							: `${airing.length} series · ${eps} eps waiting`}
					</strong>
				</div>
			</Link>

			{pages !== null && (
				<Link to="/books" className="hm-today-item">
					<BookOpen size={14} />
					<div>
						<span>Reading pace</span>
						<strong>{pages} pages today</strong>
					</div>
				</Link>
			)}

			{pendingBills > 0 && (
				<Link to="/finance?tab=daily" className="hm-today-item is-alert">
					<Repeat size={14} />
					<div>
						<span>Recurring</span>
						<strong>
							{pendingBills} to confirm
						</strong>
					</div>
				</Link>
			)}

			{resultsDue && (
				<Link to="/investments?tab=monthly" className="hm-today-item is-alert">
					<TrendingUp size={14} />
					<div>
						<span>Monthly Results</span>
						<strong>Add {MONTHS[Number(resultsDue.slice(5)) - 1]}</strong>
					</div>
				</Link>
			)}

			{trip && (
				<Link to="/travels" className="hm-today-item">
					<Plane size={14} />
					<div>
						<span>{trip.name}</span>
						<strong>{trip.days === 0 ? "Today!" : `in ${trip.days} days`}</strong>
					</div>
				</Link>
			)}
		</div>
	);
};

export default TodayStrip;
