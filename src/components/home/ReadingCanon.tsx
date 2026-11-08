import type React from "react";
import { useTheme } from "../../services/theme";
import { themeCopy } from "../../services/themeCopy";
import type { Book } from "../../types/IBooks";

// Pages live in the Books-page calculators; each calculator can be linked to a book.
const CALCULATORS = ["1", "2"];

const pagesFor = (
	bookId: number,
): { current: number; total: number } | null => {
	try {
		for (const id of CALCULATORS) {
			if (Number(localStorage.getItem(`calc-${id}-bookId`)) !== bookId) continue;
			const total = Number(localStorage.getItem(`calc-${id}-totalPages`) ?? 0);
			const current = Number(
				localStorage.getItem(`calc-${id}-currentPage`) ?? 0,
			);
			return total > 0 ? { current, total } : null;
		}
	} catch {
		// storage unavailable: show books without page progress
	}
	return null;
};

const label = (b: Book) =>
	b.author?.trim() ? `${b.author.trim()} - ${b.title}` : b.title;

interface ReadingCanonProps {
	books: Book[];
}

const ReadingCanon: React.FC<ReadingCanonProps> = ({ books }) => {
	const theme = useTheme();
	const copy = themeCopy(theme);
	const reading = books.filter((b) => b.status === "reading");
	const lead = reading[0];

	return (
		<section className="hm-card hm-reading">
			<div className="hm-reading-head">
				<div className="hm-cover" aria-hidden="true">
					{lead ? lead.title.trim().charAt(0).toUpperCase() : "·"}
				</div>
				<div className="hm-reading-text">
					<h2>{copy.reading.title}</h2>
					{lead ? (
						<>
							<p className="hm-reading-title" title={lead.title}>
								{lead.title}
							</p>
							<p className="hm-reading-author">— {lead.author || "Unknown"}</p>
						</>
					) : (
						<p className="hm-reading-title">{copy.reading.empty}</p>
					)}
				</div>
			</div>

			{reading.length > 0 && (
				<ul className="hm-reading-list">
					{reading.slice(0, 4).map((b) => {
						const pages = pagesFor(b.id);
						return (
							<li key={b.id}>
								<span title={label(b)}>{label(b)}</span>
								<span className="hm-reading-value">
									{pages ? `P. ${pages.current} / ${pages.total}` : "Reading"}
								</span>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
};

export default ReadingCanon;
