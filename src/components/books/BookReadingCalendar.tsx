import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { CALC_EVENT, project, readCalc } from "../../services/bookCalc";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { Book } from "../../types/IBooks";

const CALENDAR_KEY = "books-reading-calendar";

type DayEntry = [number, number];

const loadCalendar = (): Record<string, DayEntry> => {
	try {
		return JSON.parse(localStorage.getItem(CALENDAR_KEY) ?? "{}");
	} catch {
		return {};
	}
};

const saveCalendar = (data: Record<string, DayEntry>) => {
	try {
		localStorage.setItem(CALENDAR_KEY, JSON.stringify(data));
	} catch {
		// kept for this session only
	}
};

const toDateStr = (d: Date): string =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

interface Projection {
	kind: "Finish" | "Target";
	label: string;
	tone: "gold" | "blue" | "green";
}

interface Props {
	books: Book[];
}

const BookReadingCalendar: React.FC<Props> = ({ books }) => {
	const theme = useTheme();
	const copy = themeCopy(theme).books;
	const now = new Date();
	const [year, setYear] = useState(now.getFullYear());
	const [month, setMonth] = useState(now.getMonth());
	const [cal, setCal] = useState<Record<string, DayEntry>>(loadCalendar);
	const [, setCalcTick] = useState(0);

	// the pacing calculators publish an event whenever a value is edited; the
	// projections below re-read them from storage on every render
	useEffect(() => {
		const bump = () => setCalcTick((t) => t + 1);
		window.addEventListener(CALC_EVENT, bump);
		return () => window.removeEventListener(CALC_EVENT, bump);
	}, []);

	const projections = (() => {
		const map = new Map<string, Projection[]>();
		const add = (date: Date | null, p: Projection) => {
			if (!date) return;
			const ds = toDateStr(date);
			map.set(ds, [...(map.get(ds) ?? []), p]);
		};
		for (const id of ["1", "2"] as const) {
			const state = readCalc(id);
			const { paceDate, targetDate } = project(state);
			const title =
				books.find((b) => b.id === state.bookId)?.title ??
				copy.calc.tag(Number(id));
			const sameDay =
				paceDate && targetDate && toDateStr(paceDate) === toDateStr(targetDate);
			add(paceDate, {
				kind: "Finish",
				label: title,
				tone: id === "1" ? "gold" : "blue",
			});
			if (!sameDay)
				add(targetDate, { kind: "Target", label: title, tone: "green" });
		}
		return map;
	})();

	const startDow = new Date(year, month, 1).getDay();
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const total = Math.ceil((startDow + daysInMonth) / 7) * 7;

	const cells = Array.from({ length: total }, (_, i) => {
		const date = new Date(year, month, 1 - startDow + i);
		return { date, outside: date.getMonth() !== month };
	});

	const activeBooks = books.filter(
		(b) => b.status === "reading" || b.status === "on-hold",
	);
	const today = toDateStr(now);
	const viewingNow = year === now.getFullYear() && month === now.getMonth();

	const handleChange = (dateStr: string, slot: 0 | 1, bookId: number) => {
		const prev: DayEntry = cal[dateStr] ?? [0, 0];
		const next: DayEntry = slot === 0 ? [bookId, prev[1]] : [prev[0], bookId];
		const updated = { ...cal };
		if (next[0] === 0 && next[1] === 0) delete updated[dateStr];
		else updated[dateStr] = next;
		setCal(updated);
		saveCalendar(updated);
	};

	const prev = () => {
		if (month === 0) {
			setYear((y) => y - 1);
			setMonth(11);
		} else setMonth((m) => m - 1);
	};
	const next = () => {
		if (month === 11) {
			setYear((y) => y + 1);
			setMonth(0);
		} else setMonth((m) => m + 1);
	};

	// The native list can't be padded, so the entries carry a little
	// non-breaking space on both sides; the closed state is a plain label
	// under a transparent <select>, so the padding never shows in the cell.
	const PAD = "  ";
	const bookSelect = (ds: string, slot: 0 | 1, value: number) => {
		const selected = activeBooks.find((b) => b.id === value);
		return (
			<span className="bk-slot-wrap">
				<span className={`bk-slot${value ? " has-book" : ""}`}>
					{selected?.title ?? "—"}
				</span>
				<select
					className="bk-slot-native"
					value={value}
					onChange={(e) => handleChange(ds, slot, Number(e.target.value))}
					title={selected?.title}
				>
					<option value={0}>{`${PAD}—${PAD}`}</option>
					{activeBooks.map((b) => (
						<option key={b.id} value={b.id}>
							{`${PAD}${b.title}${PAD}`}
						</option>
					))}
				</select>
			</span>
		);
	};

	return (
		<section className="bk-card bk-calendar">
			<div className="bk-cal-head">
				<div className="bk-cal-title">
					<CalendarDays size={14} />
					<h2>{copy.calendar.title}</h2>
					<span>{copy.calendar.sub}</span>
				</div>
				<div className="bk-cal-nav">
					<button type="button" onClick={prev} aria-label="Previous month">
						<ChevronLeft size={14} />
					</button>
					<strong>
						{MONTHS[month]} {year}
					</strong>
					<button type="button" onClick={next} aria-label="Next month">
						<ChevronRight size={14} />
					</button>
				</div>
			</div>

			<div className="bk-cal-grid">
				{DAYS.map((d, i) => (
					<div
						key={d}
						className={`bk-dow${viewingNow && i === now.getDay() ? " is-today" : ""}`}
					>
						{viewingNow && i === now.getDay() ? `${d} (${now.getDate()})` : d}
					</div>
				))}

				{cells.map(({ date, outside }) => {
					const ds = toDateStr(date);
					const [id1, id2] = cal[ds] ?? [0, 0];
					const events = projections.get(ds) ?? [];
					const isToday = ds === today;
					const hasFinish = events.some((e) => e.kind === "Finish");
					const dayLabel =
						date.getDate() === 1 && outside
							? `1 ${MONTHS_SHORT[date.getMonth()]}`
							: String(date.getDate());

					return (
						<div
							key={ds}
							className={[
								"bk-day",
								outside ? "is-outside" : "",
								isToday ? "is-today" : "",
								hasFinish ? "is-finish" : "",
								id1 || id2 ? "is-assigned" : "",
							]
								.filter(Boolean)
								.join(" ")}
						>
							<div className="bk-day-top">
								<span className="bk-day-num">{dayLabel}</span>
								{isToday && <span className="bk-day-today">Today</span>}
								{isToday && <i className="bk-day-dot" />}
							</div>

							{events.map((e) => (
								<span
									key={`${e.kind}-${e.label}`}
									className={`bk-event is-${e.tone}`}
									title={`${e.kind}: ${e.label}`}
								>
									{e.kind}: {e.label}
								</span>
							))}

							{bookSelect(ds, 0, id1)}
							<div className={`bk-slot-2${id1 || id2 ? " is-open" : ""}`}>
								{bookSelect(ds, 1, id2)}
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
};

export default BookReadingCalendar;
