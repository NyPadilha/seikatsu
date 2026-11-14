export interface BodyMetric {
    id: number;
    date: string;
    weight_kg: number | null;
    height_cm: number | null;
    waist_cm: number | null;
    bmi: number | null;
}
 
export interface BioAgeLog {
    id: number;
    date: string;
    wh_ratio: number | null;
    sit_reach_cm: number | null;
    reaction_ms: number | null;
    push_ups: number | null;
    estimated_age: number | null;
}

export type MedFrequency = "daily" | "weekly";

export interface Medication {
    id: number;
    name: string;
    dose: string | null;
    time: string | null; // "HH:MM"; null = all-day
    frequency: MedFrequency;
    day_of_week: number | null; // 0 (Sunday) - 6, weekly only
    active: number;
}
