import { getCurrentWindow } from "@tauri-apps/api/window";
import { ChevronLeft, ChevronRight, Minus, Settings, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import { otherTheme, setTheme, THEME_LABEL, type Theme } from "../services/theme";
import { Initial, RoseMark } from "./art/Ornaments";

const win = getCurrentWindow();

// the page name shown in the middle of the bar
const PAGES: Record<string, string> = {
	"": "Home",
	animelist: "Watchlist",
	books: "Books",
	finance: "Finance",
	investments: "Investments",
	goals: "Goals",
	training: "Training",
	travels: "Travels",
	health: "Health",
	settings: "Settings",
};

const MaximizeIcon = () => (
	<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
		<rect x="1.5" y="1.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="1" />
	</svg>
);

const RestoreIcon = () => (
	<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
		<rect x="2.5" y="1.5" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="0.9" />
		<rect x="1" y="3" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="0.9" />
	</svg>
);

/**
 * The theme switch shows where it leads: a lit candle leads into the Cathedral's
 * dark, an open book onto the Scriptorium's page.
 */
const ThemeIcon: React.FC<{ to: Theme }> = ({ to }) =>
	to === "cathedral" ? (
		<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
			<path d="M12 2.5c1.6 2 2.2 3.4 2.2 4.6a2.2 2.2 0 0 1-4.4 0c0-1.2.6-2.6 2.2-4.6Z" fill="currentColor" stroke="none" />
			<path d="M9 11h6v10H9z" />
			<path d="M6.5 21h11" />
		</svg>
	) : (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
			<path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5Z" />
			<path d="M12 6.5v13" />
		</svg>
	);

const TitleBar: React.FC = () => {
	const [isMax, setIsMax] = useState(false);
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const theme = useTheme();
	const next = otherTheme(theme);
	const page = PAGES[pathname.split("/")[1] ?? ""] ?? "";

	const maximize = async () => {
		if (await win.isMaximized()) await win.unmaximize();
		else await win.maximize();
	};

	useEffect(() => {
		const check = async () => setIsMax(await win.isMaximized());
		check();
		win.onResized(check);
	}, []);

	return (
		<div id="titlebar">
			<div className="nav">
				<Link className="home-btn" to="/" aria-label="Home">
					{theme === "cathedral" ? <RoseMark size={20} /> : <Initial letter="S" pigment="#2b4a8b" size={22} />}
				</Link>
				<button type="button" onClick={() => navigate(-1)} className="back" aria-label="Back">
					<ChevronLeft size={16} strokeWidth={2.6} />
				</button>
				<button type="button" onClick={() => navigate(1)} className="back is-forward" aria-label="Forward">
					<ChevronRight size={16} strokeWidth={2.6} />
				</button>
			</div>

			<div className="crumb">{page}</div>

			<div className="window-controls">
				<button
					type="button"
					className="theme-btn"
					onClick={() => setTheme(next)}
					aria-label={`Switch to the ${THEME_LABEL[next]} theme`}
					title={`${THEME_LABEL[next]} theme`}
				>
					<ThemeIcon to={next} />
				</button>
				<button type="button" className="settings-btn" onClick={() => navigate("/settings")} aria-label="Settings">
					<Settings size={13} />
				</button>
				<button type="button" onClick={() => win.minimize()} aria-label="Minimize">
					<Minus size={13} />
				</button>
				<button type="button" onClick={maximize} aria-label={isMax ? "Restore" : "Maximize"}>
					{isMax ? <RestoreIcon /> : <MaximizeIcon />}
				</button>
				<button type="button" onClick={() => win.close()} className="close" aria-label="Close">
					<X size={14} />
				</button>
			</div>
		</div>
	);
};

export default TitleBar;
