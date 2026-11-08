import { BookOpen } from "lucide-react";
import type React from "react";
import { icon } from "../../services/icons";
import { COPY } from "../../services/copy";

interface BooksHeaderProps {
	yearCount: number;
	monthCount: number;
	onAdd: () => void;
}

const BooksHeader: React.FC<BooksHeaderProps> = ({
	yearCount,
	monthCount,
	onAdd,
}) => {
	const copy = COPY.books;

	return (
		<header className="bk-header">
			<div className="bk-brand">
				<div className="bk-logo">
					<BookOpen size={20} />
				</div>
				<div className="bk-brand-text">
					<div className="bk-brand-row">
						<h1>{copy.title}</h1>
					</div>
				</div>
			</div>

			<div className="bk-header-right">
				<div className="bk-stat">
					<span>Books Read This Year</span>
					<strong>{yearCount}</strong>
				</div>
				<div className="bk-stat">
					<span>Books Read This Month</span>
					<strong>{monthCount}</strong>
				</div>
				<button type="button" className="bk-add" onClick={onAdd}>
					<img src={icon("training-new")} alt="" />
					Add Book
				</button>
			</div>
		</header>
	);
};

export default BooksHeader;
