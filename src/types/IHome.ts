export type HabitFrequency = "daily" | "weekly";
 
export interface Habit {
    id: number;
    name: string;
    icon: string;
    frequency: HabitFrequency;
    target_count: number;
    unit: string | null;
    sort_order: number;
}
 
export interface HabitLog {
    id: number;
    habit_id: number;
    date: string;
    count: number;
}
 
export interface HabitWithLog extends Habit {
    today_count: number;
    streak: number;
    completed: boolean;
}
 
export interface Skill {
    id: number;
    name: string;
    level: number;
    max_level: number;
    sort_order: number;
}