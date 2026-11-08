const files = import.meta.glob("../assets/icons/*.svg", {
	eager: true,
	query: "?url",
	import: "default",
}) as Record<string, string>;

export const icon = (name: string): string =>
	files[`../assets/icons/${name}.svg`] ?? "";
