import { getCurrentWindow } from "@tauri-apps/api/window";
import { ChevronLeft, House, Minus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { type ThemeName, setTheme, useTheme } from "../services/theme";
import { themeAsset } from "../services/themeAssets";
import { deskLabel, themeCopy } from "../services/themeCopy";

const win = getCurrentWindow();

const THEME_OPTIONS: { name: ThemeName; label: string }[] = [
	{ name: "orthodox", label: "Orthodox" },
	{ name: "psychedelic", label: "Psychedelic Heptagram" },
];

const TitleBar: React.FC = () => {
	const [isMax, setIsMax] = useState(false);
	const theme = useTheme();
	const copy = themeCopy(theme);
	const { pathname, search } = useLocation();

	const minimize = () => win.minimize();
	const close = () => win.close();

	const maximize = async () => {
		const isMax = await win.isMaximized();

		if (isMax) {
			await win.unmaximize();
		} else {
			await win.maximize();
		}
	};

	useEffect(() => {
		const check = async () => {
			setIsMax(await win.isMaximized());
		};

		check();
		win.onResized(check);
	}, []);

	const MaximizeIcon = () => (
		<svg width="10" height="10" viewBox="0 0 10 10">
			<title>Maximize</title>
			<rect
				x="1.5"
				y="1.5"
				width="7"
				height="7"
				fill="none"
				stroke="currentColor"
				strokeWidth="1"
				color="#ffffff"
			/>
		</svg>
	);

	const RestoreIcon = () => (
		<svg width="10" height="10" viewBox="0 0 10 10">
			<title>Maximize</title>
			{/* back square */}
			<rect
				x="2.5"
				y="1.5"
				width="6"
				height="6"
				fill="none"
				stroke="currentColor"
				strokeWidth="0.9"
			/>
			{/* front square */}
			<rect
				x="1"
				y="3"
				width="6"
				height="6"
				fill="none"
				stroke="currentColor"
				strokeWidth="0.9"
				color="#ffffff"
			/>
		</svg>
	);

	const navigate = useNavigate();

	const goBack = () => {
		navigate(-1);
	};

	return (
		<div id="titlebar">
			<div className="nav">
				<Link className="home-btn" to="/">
					<House size={16} />
				</Link>
				<button type="button" onClick={goBack} className="back">
					<ChevronLeft size={16} strokeWidth={3} />
				</button>
				<span className="tb-divider" />
				<span className="tb-dot" />
				<span className="tb-desk">{deskLabel(copy, pathname, search)}</span>
			</div>

			<div className="theme-switch" role="group" aria-label="Theme">
				{THEME_OPTIONS.map((opt) => (
					<button
						key={opt.name}
						type="button"
						className={theme === opt.name ? "is-active" : ""}
						aria-pressed={theme === opt.name}
						onClick={() => setTheme(opt.name)}
					>
						<img src={themeAsset(theme, `toggle-${opt.name}`)} alt="" />
						<span>{opt.label}</span>
					</button>
				))}
			</div>

			<div className="window-controls">
				<button type="button" onClick={minimize}>
					<Minus size={13} />
				</button>
				<button type="button" onClick={maximize}>
					{isMax ? <RestoreIcon /> : <MaximizeIcon />}
				</button>
				<button type="button" onClick={close} className="close">
					<X size={14} />
				</button>
			</div>
		</div>
	);
};

export default TitleBar;
