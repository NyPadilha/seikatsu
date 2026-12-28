import type React from "react";
import { Link } from "react-router-dom";
import { readCalc } from "../../services/bookCalc";
import type { Book } from "../../types/IBooks";
import type { BookYear } from "./useHomeData";
import { fmtCount } from "./words";

// Pages live in the Books-page calculators; each one can be linked to a book.
const pagesFor = (bookId: number) => {
	for (const id of ["1", "2"]) {
		const c = readCalc(id);
		if (c.bookId !== bookId || c.totalPages <= 0) continue;
		const perDay = c.days > 0 ? Math.max(0, Math.ceil((c.totalPages - c.currentPage) / c.days)) : null;
		return { current: c.currentPage, total: c.totalPages, perDay };
	}
	return null;
};

interface ReadingPanelProps {
	books: Book[];
	year: BookYear;
}

const ReadingPanel: React.FC<ReadingPanelProps> = ({ books, year }) => {
	const reading = books.filter((b) => b.status === "reading").slice(0, 4);

	return (
		<div className="hm-reading">
			<div className="hm-heading">
				<h3>Reading</h3>
			</div>

			{reading.length === 0 && <p className="hm-empty">No book open just now.</p>}

			{reading.map((b) => {
				const pages = pagesFor(b.id);
				const pct = pages ? Math.min(100, (pages.current / pages.total) * 100) : null;
				return (
					<Link to="/books" className="hm-book" key={b.id}>
						<p className="hm-book-author">{b.author?.trim() || "Unknown"}</p>
						<p className="hm-book-title">
							<span title={b.title}>{b.title}</span>
							<small>{pages ? `p. ${pages.current} of ${pages.total}` : b.type === "magazine" ? "magazine" : "reading"}</small>
						</p>
						{pct !== null && (
							<div className="hm-book-bar">
								<i style={{ width: `${pct}%` }} />
								<em style={{ left: `${pct}%` }} />
							</div>
						)}
						{pages?.perDay ? <p className="hm-book-pace">{pages.perDay} pages today to keep pace</p> : null}
					</Link>
				);
			})}

			<p className="hm-reading-year">
				{year.target
					? `${fmtCount(year.read)} of ${fmtCount(year.target)} books this year`
					: `${fmtCount(year.read)} books this year`}
				{year.target ? (
					<>
						{" · "}
						<span className={year.behind ? "is-warn" : ""}>{year.gloss}</span>
					</>
				) : null}
			</p>
		</div>
	);
};

export default ReadingPanel;
