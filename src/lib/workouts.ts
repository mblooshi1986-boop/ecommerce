// Gym workouts stored in Supabase. The tables have no login, so anyone with
// the site's publishable key can read and change them.
import { supabase } from "@/lib/supabase";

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

type SetRow = { id: string; reps: number; weight: number | string; created_at: string };
type ExerciseRow = {
  id: string;
  name: string;
  created_at: string;
  workout_sets: SetRow[] | null;
};
type WorkoutRow = {
  id: string;
  date: string;
  created_at: string;
  workout_exercises: ExerciseRow[] | null;
};

const byCreated = (a: { created_at: string }, b: { created_at: string }) =>
  a.created_at.localeCompare(b.created_at);

export async function fetchWorkouts(): Promise<Workout[]> {
  // Admins can read every member's workouts, so filter to the signed-in user here.
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from("workouts")
    .select(
      "id, date, created_at, workout_exercises(id, name, created_at, workout_sets(id, reps, weight, created_at))",
    )
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) throw error;

  return ((data ?? []) as WorkoutRow[]).map((w) => ({
    id: w.id,
    date: w.date,
    exercises: [...(w.workout_exercises ?? [])].sort(byCreated).map((e) => ({
      id: e.id,
      name: e.name,
      sets: [...(e.workout_sets ?? [])].sort(byCreated).map((s) => ({
        id: s.id,
        reps: s.reps,
        weight: Number(s.weight),
      })),
    })),
  }));
}

export async function createWorkout(date: string) {
  const { error } = await supabase.from("workouts").insert({ date });
  if (error) throw error;
}

export async function deleteWorkout(id: string) {
  const { error } = await supabase.from("workouts").delete().eq("id", id);
  if (error) throw error;
}

export async function addExercise(workoutId: string, name: string) {
  const { error } = await supabase
    .from("workout_exercises")
    .insert({ workout_id: workoutId, name });
  if (error) throw error;
}

export async function deleteExercise(id: string) {
  const { error } = await supabase
    .from("workout_exercises")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function addSet(exerciseId: string, reps: number, weight: number) {
  const { error } = await supabase
    .from("workout_sets")
    .insert({ exercise_id: exerciseId, reps, weight });
  if (error) throw error;
}

export async function deleteSet(id: string) {
  const { error } = await supabase.from("workout_sets").delete().eq("id", id);
  if (error) throw error;
}

export type AgentPlan = {
  exercises: { name: string; sets: { reps: number; weight: number }[] }[];
  summary: string;
};

// Saves a plan from the workout agent as one workout with its exercises and sets.
export async function saveAgentWorkout(plan: AgentPlan, date: string) {
  const { data: workout, error: workoutError } = await supabase
    .from("workouts")
    .insert({ date })
    .select("id")
    .single();
  if (workoutError) throw workoutError;

  for (const ex of plan.exercises) {
    const { data: exercise, error: exError } = await supabase
      .from("workout_exercises")
      .insert({ workout_id: workout.id, name: ex.name })
      .select("id")
      .single();
    if (exError) throw exError;

    const { error: setsError } = await supabase.from("workout_sets").insert(
      ex.sets.map((s) => ({ exercise_id: exercise.id, reps: s.reps, weight: s.weight })),
    );
    if (setsError) throw setsError;
  }
}
