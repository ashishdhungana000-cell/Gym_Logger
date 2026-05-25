export type MovementCategory =
  | "Legs"
  | "Back"
  | "Chest"
  | "Shoulders"
  | "Arms"
  | "Core"
  | "Cardio"
  | "Other";

export interface Movement {
  id: string;
  name: string;
  category: MovementCategory;
  isCustom: boolean;
}

export interface WorkoutEntry {
  id: string;
  movementName: string;
  reps: number;
  weight: number;
  unit: "kg" | "lbs";
  notes?: string;
  createdAt: number;
}

export interface Workout {
  id: string; // The doc ID (e.g. date YYYY-MM-DD or unique string, wait - page: "today's workout lazily (only creates a Firestore doc when the first set is logged)")
  // Wait, let's see. If the workout id is e.g. YYYY-MM-DD, or can it be a general unique ID?
  // Let's support both. Today's workout doc can use today's date YYYY-MM-DD as ID, so it's unique per day.
  // "date: string (YYYY-MM-DD)" is a field, and doc id is the id.
  date: string;
  entries: WorkoutEntry[];
  createdAt: number;
  completed: boolean;
}

export interface TemplateEntry {
  movementName: string;
  reps: number;
  weight: number;
  unit: "kg" | "lbs";
}

export interface Template {
  id: string;
  name: string;
  entries: TemplateEntry[];
  createdAt: number;
  order: number;
}

export interface UserSettings {
  unit: "kg" | "lbs";
  theme: "system" | "light" | "dark";
}
