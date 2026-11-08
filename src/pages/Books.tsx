import { DiamondPlus } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import AddBookModal from "../components/books/AddBookModal";
import BookCalculator from "../components/books/BookCalculator";
import BookListRow from "../components/books/BookListRow";
import BookReadingCalendar from "../components/books/BookReadingCalendar";
import { sortBooks } from "../services/bookListSorter";
import { getAllBooks } from "../services/db/books";
import type { Book } from "../types/IBooks";

const Books: React.FC = () => {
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
		const yearCount = books
			.filter((b) => b.read_date?.slice(0, 4) === thisYear)
			.reduce((s, b) => s + (b.type === "magazine" ? 0.5 : 1), 0);

		const monthCount = books
			.filter((b) => b.read_date?.slice(0, 7) === thisMonth)
			.reduce((s, b) => s + (b.type === "magazine" ? 0.5 : 1), 0);

		setBooksCount(yearCount);
		setMonthCount(monthCount);
	}, [books]);

	useEffect(() => {
		async function fetchBooks() {
			const books = await getAllBooks();
			const sortedBooks = sortBooks(books);

			setBooks(sortedBooks);
			console.log(sortedBooks);
		}

		fetchBooks();
	}, []);

	return (
		<main id="books">
			<section className="calculator">
				<BookCalculator id="1" books={readingBooks} />
				<BookCalculator id="2" books={readingBooks} />
			</section>
			<section className="booklist">
				<BookReadingCalendar books={books} />
				<div className="head">
					<h1>Book List</h1>
					<section className="filters">
						<div className="filter-group first">
							{["reading", "want-to-read", "read", "on-hold", "dropped"].map(
								(s) => (
									<button
										key={s}
										type="button"
										className={statusFilter === s ? "active" : ""}
										onClick={() =>
											setStatusFilter(statusFilter === s ? null : s)
										}
									>
										{s}
									</button>
								),
							)}
						</div>
						<div className="filter-group second">
							<button
								type="button"
								className={dateFilter === "year" ? "active" : ""}
								onClick={() => {
									setDateFilter(dateFilter === "year" ? null : "year");
									setStatusFilter(null);
								}}
							>
								This Year
							</button>
							<button
								type="button"
								className={dateFilter === "month" ? "active" : ""}
								onClick={() => {
									setDateFilter(dateFilter === "month" ? null : "month");
									setStatusFilter(null);
								}}
							>
								This Month
							</button>
						</div>
						{(statusFilter || dateFilter) && (
							<button
								type="button"
								className="clear"
								onClick={() => {
									setStatusFilter(null);
									setDateFilter(null);
								}}
							>
								Clear Filters
							</button>
						)}
					</section>

					<section className="counts">
						<div>
							<h2 className="text">Books Read This Year</h2>
							<h2 className="count">{booksCount}</h2>
						</div>
						<div>
							<h2 className="text">Books Read This Month</h2>
							<h2 className="count">{monthCount}</h2>
						</div>
					</section>
				</div>
				<table>
					<thead>
						<tr>
							<th className="type"></th>
							<th className="title">Title</th>
							<th className="author">Author</th>
							<th className="status">Status</th>
							<th className="rating">Rating</th>
							<th className="read-times">Read Times</th>
							<th className="delete" onClick={() => setShowAddModal(true)}>
								<DiamondPlus size={16} />
							</th>
						</tr>
					</thead>
					<tbody>
						{filteredBooks.map((book) => (
							<BookListRow
								key={book.id}
								book={book}
								onDelete={(id: number) => {
									setBooks(books.filter((book) => book.id !== id));
								}}
								onUpdate={async () => {
									const books = await getAllBooks();
									const sortedBooks = sortBooks(books);
									setBooks(sortedBooks);
								}}
							/>
						))}
					</tbody>
				</table>
			</section>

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
