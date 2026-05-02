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
    one_leg_sec: number | null;
    push_ups: number | null;
    estimated_age: number | null;
}