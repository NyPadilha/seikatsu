import type { Anime } from "../types/IAnime";

const sortAlphabetical = (list: Anime[]) =>
  list.sort((a, b) => a.title.localeCompare(b.title));

const sortByDate = (list: Anime[]) =>
  list.sort((a, b) => {
    const [dayA, monthA] = a.description.split("/").map(Number);
    const [dayB, monthB] = b.description.split("/").map(Number);

    return monthA !== monthB
      ? monthA - monthB
      : dayA - dayB;
  });

export default function animelistSwitchCase(
	anime: Anime,
	setSunday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setMonday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setTuesday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setWednesday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setThursday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setFriday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setSaturday: React.Dispatch<React.SetStateAction<Anime[]>>,
	setNewSeason: React.Dispatch<React.SetStateAction<Anime[]>>,
	setSun: React.Dispatch<React.SetStateAction<Anime[]>>,
	setMon: React.Dispatch<React.SetStateAction<Anime[]>>,
	setTue: React.Dispatch<React.SetStateAction<Anime[]>>,
	setWed: React.Dispatch<React.SetStateAction<Anime[]>>,
	setThu: React.Dispatch<React.SetStateAction<Anime[]>>,
	setFri: React.Dispatch<React.SetStateAction<Anime[]>>,
	setSat: React.Dispatch<React.SetStateAction<Anime[]>>,
	setFinishedAiring: React.Dispatch<React.SetStateAction<Anime[]>>,
) {
	switch (anime.tag) {
		case "sunday":
			setSunday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "monday":
			setMonday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "tuesday":
			setTuesday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "wednesday":
			setWednesday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "thursday":
			setThursday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "friday":
			setFriday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "saturday":
			setSaturday((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "new_season":
			setNewSeason((prev) => sortByDate([...prev, anime]));
			break;
		case "sun":
			setSun((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "mon":
			setMon((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "tue":
			setTue((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "wed":
			setWed((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "thu":
			setThu((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "fri":
			setFri((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "sat":
			setSat((prev) => sortAlphabetical([...prev, anime]));
			break;
		case "finished_airing":
			setFinishedAiring((prev) => sortAlphabetical([...prev, anime]));
			break;
	}
}