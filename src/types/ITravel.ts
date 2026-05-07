export type TravelStatus =
	| "planning"
	| "confirmed"
	| "upcoming"
	| "completed"
	| "cancelled";

export interface Travel {
	id: number;
	name: string;
	status: TravelStatus;
	start_date: string | null; // YYYY-MM-DD
	end_date: string | null;   // YYYY-MM-DD
	people: string;            // comma-separated names
	destinations: string;      // comma-separated place names
	notes: string;
}

export interface TravelRoadmapItem {
	id: number;
	travel_id: number;
	day: string;       // free text, e.g. "Day 1" or "July 2"
	title: string;
	description: string;
	done: number;      // 0 | 1
	sort_order: number;
}

export interface TravelChecklistItem {
	id: number;
	travel_id: number;
	text: string;
	checked: number;   // 0 | 1
	sort_order: number;
}
