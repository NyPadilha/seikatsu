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

export type Anime = {
  id: number;
  title: string;
  url: string;
  image: string;
  eps_to_watch: number;
  description: string;
  tag: string;
}

export type Values = (string | number)[];