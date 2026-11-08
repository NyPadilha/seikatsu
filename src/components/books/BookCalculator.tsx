import type React from "react";
import { useState } from "react";
import type { Book } from "../../types/IBooks";

interface Props {
	id?: string;
	books?: Book[];
}

const BookCalculator: React.FC<Props> = ({ id = "1", books = [] }) => {
	const k = (key: string) => `calc-${id}-${key}`;
	const [bookId, setBookId] = useState<number>(() =>
		Number(localStorage.getItem(k("bookId")) ?? 0),
	);
	const [totalPages, setTotalPages] = useState<number>(() =>
		Number(localStorage.getItem(k("totalPages")) ?? 360),
	);
	const [currentPage, setCurrentPage] = useState<number>(() =>
		Number(localStorage.getItem(k("currentPage")) ?? 0),
	);
	const [pagesPerDay, setPagesPerDay] = useState<number>(() =>
		Number(localStorage.getItem(k("pagesPerDay")) ?? 30),
	);
	const [days, setDays] = useState<number>(() =>
		Number(localStorage.getItem(k("days")) ?? 14),
	);

	const save = (key: string, value: number) =>
		localStorage.setItem(k(key), String(value));

	const pagesLeft = Math.max(totalPages - currentPage, 0);
	const daysAtMyPace = pagesPerDay > 0 ? Math.ceil(pagesLeft / pagesPerDay) : 0;
	const pagesNeeded = days > 0 ? Math.ceil(pagesLeft / days) : 0;

	const addDays = (d: number) => {
		const date = new Date();
		date.setDate(date.getDate() + d);
		return date.toLocaleDateString("pt-BR");
	};

	const finishAtMyPace = daysAtMyPace > 0 ? addDays(daysAtMyPace) : "-";
	const finishAtTarget = pagesNeeded > 0 ? addDays(days) : "-";

	const handle =
		(setter: React.Dispatch<React.SetStateAction<number>>, key: string) =>
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const val = Number(e.target.value);
			setter(val);
			save(key, val);
		};

	return (
		<div className="book-calculator">
			<h2>Calculator</h2>
			<div className="calc-inputs">
				<label>
					<span>Book</span>
					<select
						value={bookId}
						onChange={(e) => {
							const val = Number(e.target.value);
							setBookId(val);
							save("bookId", val);
						}}
					>
						<option value={0}>—</option>
						{books.map((b) => (
							<option key={b.id} value={b.id}>
								{b.title}
							</option>
						))}
					</select>
				</label>
				<label>
					<span>Total Pages</span>
					<input
						type="number"
						value={totalPages}
						onChange={handle(setTotalPages, "totalPages")}
					/>
				</label>
				<label>
					<span>Current Page</span>
					<input
						type="number"
						value={currentPage}
						onChange={handle(setCurrentPage, "currentPage")}
					/>
				</label>
				<label>
					<span>Pages / Day</span>
					<input
						type="number"
						value={pagesPerDay}
						onChange={handle(setPagesPerDay, "pagesPerDay")}
					/>
				</label>
				<label>
					<span>Target Days</span>
					<input
						type="number"
						value={days}
						onChange={handle(setDays, "days")}
					/>
				</label>
			</div>
			<div className="calc-results">
				<div>
					<span>Days at my pace</span>
					<strong>{daysAtMyPace}</strong>
				</div>
				<div>
					<span>Finish at my pace</span>
					<strong>{finishAtMyPace}</strong>
				</div>
				<div>
					<span>Pages/day needed</span>
					<strong>{pagesNeeded}</strong>
				</div>
				<div>
					<span>Finish at target</span>
					<strong>{finishAtTarget}</strong>
				</div>
			</div>
		</div>
	);
};

export default BookCalculator;