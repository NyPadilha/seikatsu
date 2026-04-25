export type Status = "on-hold" | "reading" | "read" | "rereading" | "want-to-read" | "dropped";

export type Type = "book" | "magazine";

export type Book = {
  id: number;
  type: Type;
  title: string;
  author: string;
  status: Status;
  rating: number; // 1 to 10
  read_times: number;
  read_date?: string;
}