import { getCurrentWindow } from "@tauri-apps/api/window";
import {
	ChevronLeft,
	ChevronRight,
	House,
	Minus,
	Settings,
	X,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const win = getCurrentWindow();

const TitleBar: React.FC = () => {
	const [isMax, setIsMax] = useState(false);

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

	const goForward = () => {
		navigate(1);
	};

	return (
		<div id="titlebar">
			<div className="nav">
				<Link className="home-btn" to="/">
					<House size={16} />
				</Link>
				<button
					type="button"
					onClick={goBack}
					className="back"
					aria-label="Back"
				>
					<ChevronLeft size={16} strokeWidth={3} />
				</button>
				<button
					type="button"
					onClick={goForward}
					className="back is-forward"
					aria-label="Forward"
				>
					<ChevronRight size={16} strokeWidth={3} />
				</button>
			</div>

			<div className="window-controls">
				<button
					type="button"
					className="settings-btn"
					onClick={() => navigate("/settings")}
					aria-label="Settings"
				>
					<Settings size={13} />
				</button>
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
