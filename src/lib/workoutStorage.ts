// Browser-only storage for gym workouts. Data lives in localStorage; there is
// no server or database involved.

export type SetEntry = {
  id: string;
  reps: number;
  weight: number;
};

export type Exercise = {
  id: string;
  name: string;
  sets: SetEntry[];
};

export type Workout = {
  id: string;
  date: string;
  exercises: Exercise[];
};

export const STORAGE_KEY = "gym-tracker-workouts";

// Listeners are notified after each write so React subscribers re-read.
const listeners = new Set<() => void>();

export function subscribeWorkouts(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

// Raw JSON string, or "[]" when nothing is saved yet.
export function readWorkouts() {
  return localStorage.getItem(STORAGE_KEY) ?? "[]";
}

export function writeWorkouts(workouts: Workout[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
  listeners.forEach((listener) => listener());
}

// Turns the raw stored string into workouts, tolerating missing or corrupt data.
export function parseWorkouts(raw: string | null): Workout[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
