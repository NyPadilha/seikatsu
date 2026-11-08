import { BookOpen } from "lucide-react";
import type React from "react";
import { useTheme } from "../../services/theme";
import { themeAsset } from "../../services/themeAssets";
import { themeCopy } from "../../services/themeCopy";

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
	const theme = useTheme();
	const copy = themeCopy(theme).books;

	return (
		<header className="bk-header">
			<div className="bk-brand">
				<div className="bk-logo">
					<BookOpen size={20} />
				</div>
				<div className="bk-brand-text">
					<div className="bk-brand-row">
						<h1>{copy.title}</h1>
						<span className="bk-badge">{copy.badge}</span>
					</div>
					<p>{copy.tagline}</p>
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
					<img src={themeAsset(theme, "training-new")} alt="" />
					Add Book
				</button>
			</div>
		</header>
	);
};

export default BooksHeader;
