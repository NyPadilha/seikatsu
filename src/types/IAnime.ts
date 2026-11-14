export type Tag =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "new_season"
  | "sun"
  | "mon"
  | "tue"
  | "wed"
  | "thu"
  | "fri"
  | "sat"
  | "finished_airing";

export type MediaKind = "anime" | "series" | "movie";

export type Anime = {
  id: number;
  title: string;
  url: string;
  image: string;
  eps_to_watch: number;
  description: string;
  tag: string;
  kind: MediaKind;
}

export type Values = (string | number)[];

// a series lives under one weekday tag; "alone" and "together" lists use different tags
export const ALONE_TAGS: Tag[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];
export const TOGETHER_TAGS: Tag[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
