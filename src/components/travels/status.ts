import type { Theme } from "../../services/theme";
import type { TravelStatus } from "../../types/ITravel";

export const STATUSES: TravelStatus[] = ["planning", "confirmed", "upcoming", "completed", "cancelled"];

export const STATUS_LABEL: Record<TravelStatus, string> = {
	planning: "Planning",
	confirmed: "Confirmed",
	upcoming: "Upcoming",
	completed: "Completed",
	cancelled: "Cancelled",
};

/** each status in the theme's own colours: glass light in the Cathedral, pigment in the Scriptorium */
export const STATUS_TONE: Record<Theme, Record<TravelStatus, string>> = {
	cathedral: {
		planning: "#e5925a",
		confirmed: "#74a8e0",
		upcoming: "#ad86dc",
		completed: "#c9a34a",
		cancelled: "#8f8b82",
	},
	scriptorium: {
		planning: "#a0601a",
		confirmed: "#2b4a8b",
		upcoming: "#6e2a62",
		completed: "#a8301f",
		cancelled: "#a08c6c",
	},
};

/** a journey made or called off belongs to the past */
export const isPastTravel = (s: TravelStatus) => s === "completed" || s === "cancelled";
