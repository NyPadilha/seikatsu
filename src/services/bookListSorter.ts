import type { Book } from "../types/IBooks";

export const sortBooks = (books: Book[]): Book[] => {
	const reading = books.filter(
		(b) => b.status === "reading" || b.status === "rereading",
	);
	const onHold = books.filter((b) => b.status === "on-hold");
	const dropped = books.filter((b) => b.status === "dropped");
	const wantToRead = books.filter((b) => b.status === "want-to-read");
	const read = books.filter((b) => b.status === "read");

	const sortedReading = () => {
		const magazine = reading.filter((b) => b.type === "magazine");
		const books = reading
			.filter((b) => b.type === "book")
			.sort((a, b) => a.title.localeCompare(b.title));
		return [...magazine, ...books];
	};

	const sortedOnHold = onHold.sort((a, b) => a.title.localeCompare(b.title));
	const sortedDropped = dropped.sort((a, b) => a.title.localeCompare(b.title));
	const sortedWantToRead = wantToRead.sort((a, b) =>
		a.title.localeCompare(b.title),
	);
	const sortedRead = read.sort((a, b) => {
        const dateA = a.read_date ? new Date(a.read_date).getTime() : 0;
        const dateB = b.read_date ? new Date(b.read_date).getTime() : 0;
        return dateB - dateA;
  });

	const sortedBooks = [
		...sortedReading(),
		...sortedOnHold,
		...sortedDropped,
		...sortedWantToRead,
		...sortedRead,
	];
	return sortedBooks;
};