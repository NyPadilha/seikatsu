import { openUrl } from "@tauri-apps/plugin-opener";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { loadSettings } from "./services/settings";
import { initTheme } from "./services/theme";
import "./fonts";
import "./App.scss";
import "./styles/themes.scss";
import "./styles/home.scss";
import "./styles/health.scss";
import "./styles/travels.scss";
import "./styles/goals.scss";
import "./styles/training.scss";
import "./styles/books.scss";
import "./styles/watchlist.scss";
import "./styles/finance.scss";
import "./styles/investments.scss";
import "./styles/settings.scss";

// Links to other sites (anime covers, YouTube, travel tools...) open in the
// default browser instead of replacing the app or opening a bare popup window.
const openExternal = (e: MouseEvent) => {
	const link = (e.target as Element | null)?.closest?.("a[href]");
	if (!(link instanceof HTMLAnchorElement)) return;
	const url = new URL(link.href, window.location.href);
	if (!/^https?:$/.test(url.protocol) || url.origin === window.location.origin)
		return;
	e.preventDefault();
	openUrl(url.href);
};
document.addEventListener("click", openExternal);
document.addEventListener("auxclick", openExternal);

// Escape closes the dialog on top, as a click on the dark around it does (every
// dialog closes from its backdrop); an editor that uses Escape itself prevents it
document.addEventListener("keydown", (e) => {
	if (e.key !== "Escape" || e.defaultPrevented) return;
	const backdrops = document.querySelectorAll<HTMLElement>('[class*="modal-backdrop"]');
	backdrops[backdrops.length - 1]?.click();
});

const root = ReactDOM.createRoot(
	document.getElementById("root") as HTMLElement,
);

// settings are read before the first render, so every page has them at once
// (the theme among them, so the first frame is already drawn in it)
loadSettings()
	.catch((e) => console.error("Failed to load settings:", e))
	.finally(() => {
		initTheme();
		root.render(
			<BrowserRouter>
				<App />
			</BrowserRouter>,
		);
	});
