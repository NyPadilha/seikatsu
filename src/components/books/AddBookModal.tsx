// components/books/AddBookModal.tsx
import { X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { createBook } from "../../services/db/books";
import type { Book, Status, Type } from "../../types/IBooks";

interface AddBookModalProps {
	onAdd: (book: Book) => void;
	close: () => void;
}

const AddBookModal: React.FC<AddBookModalProps> = ({ onAdd, close }) => {
	const [title, setTitle] = useState("");
	const [author, setAuthor] = useState("");
	const [type, setType] = useState<Type>("book");
	const [status, setStatus] = useState<Status>("want-to-read");

	const handleAdd = async () => {
		if (!title.trim()) return;
		const book = await createBook({
			title: title.trim(),
			author: author.trim(),
			type,
			status,
			rating: 0,
			read_times: 0,
		});
		onAdd(book);
		close();
	};

	return (
		<div className="bk-modal-backdrop" onClick={close}>
			<div className="bk-modal" onClick={(e) => e.stopPropagation()}>
				<button type="button" className="bk-modal-close" onClick={close} aria-label="Close">
					<X size={14} />
				</button>
				<h2>Add a book</h2>
				<label>
					<span>Title</span>
					<input
						type="text"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && handleAdd()}
						placeholder="Book title"
						autoFocus
					/>
				</label>
				<label>
					<span>Author</span>
					<input
						type="text"
						value={author}
						onChange={(e) => setAuthor(e.target.value)}
						placeholder="Author name"
					/>
				</label>
				<label>
					<span>Type</span>
					<select
						value={type}
						onChange={(e) => setType(e.target.value as Type)}
					>
						<option value="book">Book</option>
						<option value="magazine">Magazine</option>
					</select>
				</label>
				<label>
					<span>Status</span>
					<select
						value={status}
						onChange={(e) => setStatus(e.target.value as Status)}
					>
						<option value="want-to-read">Want to read</option>
						<option value="reading">Reading</option>
						<option value="on-hold">On Hold</option>
						<option value="read">Read</option>
						<option value="dropped">Dropped</option>
					</select>
				</label>
				<button type="button" className="bk-modal-save" onClick={handleAdd}>
					Add book
				</button>
			</div>
		</div>
	);
};

export default AddBookModal;
