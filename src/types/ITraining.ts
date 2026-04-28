export type ExerciseType = "Fatigue" | "Reps" | "Reps/Side" | "Sec";
 
export interface Exercise {
    id: number;
    workout_id: number;
    name: string;
    type: ExerciseType;
    value: number | null;
    sort_order: number;
}
 
export interface Workout {
    id: number;
    name: string;
    youtube_url: string | null;
    sets: number;
    rest_seconds: number;
}
 
export interface WorkoutWithExercises extends Workout {
    exercises: Exercise[];
}
 
export interface SensitivitySettings {
    valorant_sens: number;
    dpi: number;
}