import type { ThemeName } from "./theme";

const files = import.meta.glob("../assets/theme/*/*.svg", {
	eager: true,
	query: "?url",
	import: "default",
}) as Record<string, string>;

export const themeAsset = (theme: ThemeName, role: string): string =>
	files[`../assets/theme/${theme}/${role}.svg`] ?? "";
