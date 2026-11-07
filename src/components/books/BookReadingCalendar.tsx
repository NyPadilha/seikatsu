import { ChevronLeft, ChevronRight } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { Book } from "../../types/IBooks";

const CALENDAR_KEY = "books-reading-calendar";

type DayEntry = [number, number];

const loadCalendar = (): Record<string, DayEntry> => {
	try { return JSON.parse(localStorage.getItem(CALENDAR_KEY) ?? "{}"); }
	catch { return {}; }
};

const saveCalendar = (data: Record<string, DayEntry>) =>
	localStorage.setItem(CALENDAR_KEY, JSON.stringify(data));

const toDateStr = (d: Date): string =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const DAYS   = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

interface CellInfo { date: Date; outside: boolean; }
interface Props { books: Book[]; }

const BookReadingCalendar: React.FC<Props> = ({ books }) => {
	const now = new Date();
	const [year,  setYear]  = useState(now.getFullYear());
	const [month, setMonth] = useState(now.getMonth());
	const [cal,   setCal]   = useState<Record<string, DayEntry>>(loadCalendar);

	const startDow    = new Date(year, month, 1).getDay();
	const daysInMonth = new Date(year, month + 1, 0).getDate();

	const cells: CellInfo[] = [];

	// leading days from previous month
	const prevMonthDays = new Date(year, month, 0).getDate();
	for (let i = startDow - 1; i >= 0; i--)
		cells.push({ date: new Date(year, month - 1, prevMonthDays - i), outside: true });

	// current month days
	for (let d = 1; d <= daysInMonth; d++)
		cells.push({ date: new Date(year, month, d), outside: false });

	// trailing days from next month
	let nextDay = 1;
	while (cells.length < 42)
		cells.push({ date: new Date(year, month + 1, nextDay++), outside: true });

	const activeBooks = books.filter(
		(b) => b.status === "reading" || b.status === "on-hold",
	);
	const today = toDateStr(now);

	const handleChange = (dateStr: string, slot: 0 | 1, bookId: number) => {
		const prev: DayEntry = cal[dateStr] ?? [0, 0];
		const next: DayEntry = slot === 0 ? [bookId, prev[1]] : [prev[0], bookId];
		const updated = { ...cal };
		if (next[0] === 0 && next[1] === 0) delete updated[dateStr];
		else updated[dateStr] = next;
		setCal(updated);
		saveCalendar(updated);
	};

	const prev = () =>
		month === 0 ? (setYear((y) => y - 1), setMonth(11)) : setMonth((m) => m - 1);
	const next = () =>
		month === 11 ? (setYear((y) => y + 1), setMonth(0)) : setMonth((m) => m + 1);

	return (
		<div className="book-calendar">
			<div className="book-calendar-header">
				<button type="button" onClick={prev}><ChevronLeft size={14} /></button>
				<span>{MONTHS[month]} {year}</span>
				<button type="button" onClick={next}><ChevronRight size={14} /></button>
			</div>

			<div className="book-calendar-grid">
				{DAYS.map((d) => (
					<div key={d} className="book-calendar-dow">{d}</div>
				))}

				{cells.map(({ date, outside }, i) => {
					const ds               = toDateStr(date);
					const [id1, id2]       = cal[ds] ?? [0, 0];
					const assigned         = id1 !== 0 || id2 !== 0;

					return (
						<div
							key={`${ds}-${i}`}
							className={`book-calendar-cell${outside ? " outside" : ""}${ds === today ? " today" : ""}${assigned ? " assigned" : ""}`}
						>
							<span className="book-calendar-day">{date.getDate()}</span>

							<select
								value={id1}
								onChange={(e) => handleChange(ds, 0, Number(e.target.value))}
								title={activeBooks.find((b) => b.id === id1)?.title}
							>
								<option value={0}>—</option>
								{activeBooks.map((b) => (
									<option key={b.id} value={b.id}>{b.title}</option>
								))}
							</select>

							<select
								value={id2}
								onChange={(e) => handleChange(ds, 1, Number(e.target.value))}
								title={activeBooks.find((b) => b.id === id2)?.title}
							>
								<option value={0}>—</option>
								{activeBooks.map((b) => (
									<option key={b.id} value={b.id}>{b.title}</option>
								))}
							</select>
						</div>
					);
				})}
			</div>
		</div>
	);
};

export default BookReadingCalendar;