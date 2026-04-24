import { getCurrentWindow } from "@tauri-apps/api/window";
import { House, Minus, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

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

	return (
		<div id="titlebar">
			<Link className="home-btn" to="/">
				<House size={16} color="#ffffff" />
			</Link>

			<div className="window-controls">
				<button type="button" onClick={minimize}>
					<Minus size={13} color="#ffffff" />
				</button>
				<button type="button" onClick={maximize}>
					{isMax ? <RestoreIcon /> : <MaximizeIcon />}
				</button>
				<button type="button" onClick={close} className="close">
					<X size={14} color="#ffffff" />
				</button>
			</div>
		</div>
	);
};

export default TitleBar;
