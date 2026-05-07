import { BookOpenText, CircleX, ScrollText, Star } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { deleteBook, updateBook } from "../../services/db/books";
import type { Book, Status, Type } from "../../types/IBooks";

interface BookListRowProps {
	book: Book;
	onDelete: (id: number) => void;
	onUpdate: () => void;
}

const BookListRow: React.FC<BookListRowProps> = ({
	book,
	onDelete,
	onUpdate,
}) => {
	const [id] = useState<number>(book.id);
	const [title, setTitle] = useState<string>(book.title);
	const [author, setAuthor] = useState<string>(book.author);
	const [status, setStatus] = useState<Status>(book.status);
	const [rating, setRating] = useState<number>(book.rating);
	const [readTimes, setReadTimes] = useState<number>(book.read_times);
	const [type, setType] = useState<Type>(book.type);
	const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
	const [isEditingAuthor, setIsEditingAuthor] = useState<boolean>(false);
	const [isEditingRating, setIsEditingRating] = useState<boolean>(false);
	const [isEditingReadTimes, setIsEditingReadTimes] = useState<boolean>(false);
	const [tempName, setTempName] = useState<string>(title);
	const [tempAuthor, setTempAuthor] = useState<string>(author);

	const delBook = async () => {
		await deleteBook(id);
		onDelete(id);
	};

	const handleTitleBlur = async () => {
		await updateBook(id, { title: tempName });
		setIsEditingTitle(false);
		setTitle(tempName);
	};

	const handleAuthorBlur = async () => {
		await updateBook(id, { author: tempAuthor });
		setIsEditingAuthor(false);
		setAuthor(tempAuthor);
	};

	const handleStatus = async (newStatus: Status) => {
		await updateBook(id, { status: newStatus });
		setStatus(newStatus);
		onUpdate();
	};

	const handleRatingBlur = async () => {
		await updateBook(id, { rating });
		setIsEditingRating(false);
	};

	const handleReadTimesBlur = async () => {
		await updateBook(id, { read_times: readTimes });
		setIsEditingReadTimes(false);
	};

	const statusClass = `status-select status--${status.replace(/\s+/g, "-")}`;

	const handleTypeChange = async () => {
		const newType = type === "book" ? "magazine" : "book";
		await updateBook(id, { type: newType });
		setType(newType);
	};

	return (
		<tr>
			<td className="type" onClick={handleTypeChange}>
				{type === "book" ? (
					<BookOpenText size={16} />
				) : type === "magazine" ? (
					<ScrollText size={16} />
				) : null}
			</td>
			<td className="title" onDoubleClick={() => setIsEditingTitle(true)}>
				{isEditingTitle ? (
					<input
						type="text"
						value={tempName}
						onChange={({ target }) => setTempName(target.value)}
						onBlur={handleTitleBlur}
						onKeyDown={({ key }) => key === "Enter" && handleTitleBlur()}
						autoFocus
					/>
				) : (
					title
				)}
			</td>
			<td className="author" onDoubleClick={() => setIsEditingAuthor(true)}>
				{isEditingAuthor ? (
					<input
						type="text"
						value={tempAuthor}
						onChange={({ target }) => setTempAuthor(target.value)}
						onBlur={handleAuthorBlur}
						onKeyDown={({ key }) => key === "Enter" && handleAuthorBlur()}
						autoFocus
					/>
				) : (
					author
				)}
			</td>
			<td className="status">
				<select
					name="status"
					value={status}
					onChange={({ target }) => handleStatus(target.value as Status)}
					className={statusClass}
				>
					<option value="on-hold">On-Hold</option>
					<option value="reading">Reading</option>
					<option value="rereading">Rereading</option>
					<option value="read">Read</option>
					<option value="dropped">Dropped</option>
					<option value="want-to-read">Want to Read</option>
				</select>
			</td>
			<td
				className={`rating ${rating === 10 ? "rating--perfect" : ""}`}
				onDoubleClick={() => setIsEditingRating(true)}
			>
				{isEditingRating ? (
					<input
						type="number"
						value={rating}
						onChange={({ target }) => setRating(target.valueAsNumber)}
						onBlur={handleRatingBlur}
						onKeyDown={({ key }) => key === "Enter" && handleRatingBlur()}
						autoFocus
						min={0}
						max={10}
						step={0.5}
					/>
				) : (
					<div className="stars">
						{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => {
							const fill = Math.min(Math.max(rating - (star - 1), 0), 1);
							if (fill >= 1) {
								return <Star key={star} size={14} strokeWidth={4} />;
							}
							if (fill >= 0.5) {
								return (
									<span key={star} className="star-half-wrap">
										<Star
											size={14}
											strokeWidth={4}
											className="star-half-filled"
										/>
										<Star
											size={14}
											strokeWidth={1}
											className="star-half-empty"
										/>
									</span>
								);
							}
							return (
								<Star
									key={star}
									size={14}
									strokeWidth={1}
									absoluteStrokeWidth={false}
								/>
							);
						})}
					</div>
				)}
			</td>
			<td
				className="read-times"
				onDoubleClick={() => setIsEditingReadTimes(true)}
			>
				{isEditingReadTimes ? (
					<input
						type="number"
						value={readTimes}
						onChange={({ target }) => setReadTimes(target.valueAsNumber)}
						onBlur={handleReadTimesBlur}
						onKeyDown={({ key }) => key === "Enter" && handleReadTimesBlur()}
						autoFocus
					/>
				) : (
					readTimes
				)}
			</td>
			<td className="delete" onClick={() => delBook()}>
				<CircleX size={14} />
			</td>
		</tr>
	);
};

export default BookListRow;
