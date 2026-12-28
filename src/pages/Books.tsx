import type React from "react";
import { useEffect, useState } from "react";
import AddBookModal from "../components/books/AddBookModal";
import BookCalculator from "../components/books/BookCalculator";
import BookListRow from "../components/books/BookListRow";
import BookReadingCalendar from "../components/books/BookReadingCalendar";
import BooksHeader from "../components/books/BooksHeader";
import { useBox } from "../hooks/useBox";
import { useStuck } from "../hooks/useStuck";
import { sortBooks } from "../services/bookListSorter";
import { getAllBooks } from "../services/db/books";
import { COPY } from "../services/copy";
import type { Book } from "../types/IBooks";

const STATUS_FILTERS: { value: string; label: string }[] = [
	{ value: "reading", label: "Reading" },
	{ value: "want-to-read", label: "Want to read" },
	{ value: "read", label: "Read" },
	{ value: "on-hold", label: "On hold" },
	{ value: "dropped", label: "Dropped" },
];

const Books: React.FC = () => {
	const copy = COPY.books;
	const [books, setBooks] = useState<Book[]>([]);
	const [thisYear] = useState<string>(new Date().getFullYear().toString());
	const [booksCount, setBooksCount] = useState<number>(0);
	const [monthCount, setMonthCount] = useState<number>(0);
	const [statusFilter, setStatusFilter] = useState<string | null>(null);
	const [dateFilter, setDateFilter] = useState<"year" | "month" | null>(null);
	const [showAddModal, setShowAddModal] = useState(false);
	const [thisMonth] = useState<string>(
		`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`,
	);

	// the library's head is held under the title bar, and its column names under
	// that: they need to know how tall the head is
	const { ref: listHead, h: listHeadH } = useBox();
	const stuck = useStuck(listHead);

	const readingBooks = books.filter((b) => b.status === "reading");

	const filteredBooks = books.filter((b) => {
		if (statusFilter && b.status !== statusFilter) return false;
		if (dateFilter === "year" && b.read_date?.slice(0, 4) !== thisYear)
			return false;
		if (dateFilter === "month" && b.read_date?.slice(0, 7) !== thisMonth)
			return false;
		return true;
	});

	useEffect(() => {
		const weight = (b: Book) => (b.type === "magazine" ? 0.5 : 1);
		setBooksCount(
			books
				.filter((b) => b.read_date?.slice(0, 4) === thisYear)
				.reduce((s, b) => s + weight(b), 0),
		);
		setMonthCount(
			books
				.filter((b) => b.read_date?.slice(0, 7) === thisMonth)
				.reduce((s, b) => s + weight(b), 0),
		);
	}, [books, thisYear, thisMonth]);

	useEffect(() => {
		async function fetchBooks() {
			setBooks(sortBooks(await getAllBooks()));
		}

		fetchBooks();
	}, []);

	const clearFilters = () => {
		setStatusFilter(null);
		setDateFilter(null);
	};

	return (
		<main id="books-v2">
			<BooksHeader
				yearCount={booksCount}
				monthCount={monthCount}
				onAdd={() => setShowAddModal(true)}
			/>

			<div className="bk-content">
				<div className="bk-side">
					<BookCalculator id="1" books={readingBooks} />
					<BookCalculator id="2" books={readingBooks} />
				</div>

				<div className="bk-main">
					<BookReadingCalendar books={books} />

					<section
						className={`bk-card bk-list${stuck ? " is-stuck" : ""}`}
						style={{ "--bk-head-h": `${listHeadH}px` } as React.CSSProperties}
					>
						<div className="bk-list-head" ref={listHead}>
							<div className="bk-list-title">
								<h2>{copy.list.title}</h2>
								<span>{books.length} books</span>
							</div>

							<div className="bk-filters">
								<div className="bk-filter-group">
									<button
										type="button"
										className={!statusFilter && !dateFilter ? "is-active" : ""}
										onClick={clearFilters}
									>
										All
									</button>
									{STATUS_FILTERS.map((s) => (
										<button
											key={s.value}
											type="button"
											className={`is-${s.value}${statusFilter === s.value ? " is-active" : ""}`}
											onClick={() => {
												setStatusFilter(statusFilter === s.value ? null : s.value);
												setDateFilter(null);
											}}
										>
											{s.label}
										</button>
									))}
								</div>
								<div className="bk-filter-group is-dates">
									<button
										type="button"
										className={dateFilter === "year" ? "is-active" : ""}
										onClick={() => {
											setDateFilter(dateFilter === "year" ? null : "year");
											setStatusFilter(null);
										}}
									>
										This year
									</button>
									<button
										type="button"
										className={dateFilter === "month" ? "is-active" : ""}
										onClick={() => {
											setDateFilter(dateFilter === "month" ? null : "month");
											setStatusFilter(null);
										}}
									>
										This month
									</button>
								</div>
							</div>
						</div>

						<table className="bk-table">
							<colgroup>
								<col style={{ width: "7%" }} />
								<col style={{ width: "27%" }} />
								<col style={{ width: "21%" }} />
								<col style={{ width: "13%" }} />
								<col style={{ width: "17%" }} />
								<col style={{ width: "10%" }} />
								<col style={{ width: "5%" }} />
							</colgroup>
							<thead>
								<tr>
									<th>Type</th>
									<th>Title</th>
									<th>Author</th>
									<th>Status</th>
									<th>Rating</th>
									<th className="center">Times read</th>
									<th />
								</tr>
							</thead>
							<tbody>
								{filteredBooks.map((book) => (
									<BookListRow
										key={book.id}
										book={book}
										onDelete={(id: number) => {
											setBooks((prev) => prev.filter((b) => b.id !== id));
										}}
										onUpdate={async () => {
											setBooks(sortBooks(await getAllBooks()));
										}}
									/>
								))}
							</tbody>
						</table>
					</section>
				</div>
			</div>

			{showAddModal && (
				<AddBookModal
					onAdd={(book) => {
						setBooks((prev) => [...prev, book]);
					}}
					close={() => setShowAddModal(false)}
				/>
			)}
		</main>
	);
};

export default Books;
