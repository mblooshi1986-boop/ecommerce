"use client";

import { FormEvent, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  Exercise,
  Workout,
  addExercise,
  addSet,
  createWorkout,
  deleteExercise,
  deleteSet,
  deleteWorkout,
  fetchWorkouts,
} from "@/lib/workouts";
import WorkoutAgent from "@/components/WorkoutAgent";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Something went wrong.";
}

function noopSubscribe() {
  return () => {};
}

function workoutVolume(workout: Workout) {
  return workout.exercises.reduce(
    (total, ex) =>
      total + ex.sets.reduce((sum, s) => sum + s.reps * s.weight, 0),
    0,
  );
}

export default function GymTracker() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reload everything from Supabase after each change.
  const refresh = useCallback(async () => {
    try {
      setWorkouts(await fetchWorkouts());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
    setLoaded(true);
  }, []);

  // Initial load. The flag stops a late response from updating after unmount.
  useEffect(() => {
    let active = true;
    fetchWorkouts()
      .then((list) => {
        if (active) {
          setWorkouts(list);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (active) setError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Runs a change, then reloads. Shows any error instead of crashing.
  async function run(action: () => Promise<void>) {
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  // Default to today on the client; the server renders the field empty.
  const todayValue = useSyncExternalStore(noopSubscribe, today, () => "");
  const [chosenDate, setDate] = useState<string | null>(null);
  const date = chosenDate ?? todayValue;

  function addWorkout() {
    if (!date) return;
    run(() => createWorkout(date));
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Gym Tracker
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Log your workouts: exercises, sets, reps and weight. Saved to Supabase.
      </p>

      {error && (
        <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      <form
        className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          addWorkout();
        }}
      >
        <label className="flex flex-col text-sm text-zinc-600 dark:text-zinc-400">
          Workout date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Workout date"
            className="mt-1 rounded-md border border-zinc-300 bg-transparent px-2 py-1.5 text-zinc-900 dark:border-zinc-700 dark:text-zinc-50"
            required
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          New workout
        </button>
      </form>

      {!loaded ? (
        <p className="mt-10 text-center text-zinc-500">Loading workouts...</p>
      ) : workouts.length === 0 ? (
        <p className="mt-10 text-center text-zinc-500">
          No workouts yet. Create one to start logging.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          {workouts.map((workout) => (
            <WorkoutCard
              key={workout.id}
              workout={workout}
              onDelete={() => run(() => deleteWorkout(workout.id))}
              onAddExercise={(name) =>
                run(() => addExercise(workout.id, name))
              }
              onDeleteExercise={(exerciseId) =>
                run(() => deleteExercise(exerciseId))
              }
              onAddSet={(exerciseId, reps, weight) =>
                run(() => addSet(exerciseId, reps, weight))
              }
              onDeleteSet={(setId) => run(() => deleteSet(setId))}
            />
          ))}
        </div>
      )}
      <WorkoutAgent onSaved={refresh} />
    </main>
  );
}

type WorkoutCardProps = {
  workout: Workout;
  onDelete: () => void;
  onAddExercise: (name: string) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onAddSet: (exerciseId: string, reps: number, weight: number) => void;
  onDeleteSet: (setId: string) => void;
};

function WorkoutCard({
  workout,
  onDelete,
  onAddExercise,
  onDeleteExercise,
  onAddSet,
  onDeleteSet,
}: WorkoutCardProps) {
  const [exerciseName, setExerciseName] = useState("");

  function submitExercise(e: FormEvent) {
    e.preventDefault();
    const name = exerciseName.trim();
    if (!name) return;
    onAddExercise(name);
    setExerciseName("");
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {formatDate(workout.date)}
          </h2>
          <p className="text-sm text-zinc-500">
            {workout.exercises.length} exercise
            {workout.exercises.length === 1 ? "" : "s"} · total volume{" "}
            {workoutVolume(workout).toLocaleString()} kg
          </p>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="text-sm text-red-600 hover:underline dark:text-red-400"
        >
          Delete workout
        </button>
      </header>

      <div className="mt-4 flex flex-col gap-4">
        {workout.exercises.map((exercise) => (
          <ExerciseBlock
            key={exercise.id}
            exercise={exercise}
            onDelete={() => onDeleteExercise(exercise.id)}
            onAddSet={(reps, weight) => onAddSet(exercise.id, reps, weight)}
            onDeleteSet={onDeleteSet}
          />
        ))}
      </div>

      <form onSubmit={submitExercise} className="mt-4 flex gap-2">
        <input
          type="text"
          value={exerciseName}
          onChange={(e) => setExerciseName(e.target.value)}
          placeholder="Exercise name, e.g. Bench Press"
          className="flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm text-zinc-900 dark:border-zinc-700 dark:text-zinc-50"
        />
        <button
          type="submit"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
        >
          Add exercise
        </button>
      </form>
    </section>
  );
}

type ExerciseBlockProps = {
  exercise: Exercise;
  onDelete: () => void;
  onAddSet: (reps: number, weight: number) => void;
  onDeleteSet: (setId: string) => void;
};

function ExerciseBlock({
  exercise,
  onDelete,
  onAddSet,
  onDeleteSet,
}: ExerciseBlockProps) {
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState("");

  function submitSet(e: FormEvent) {
    e.preventDefault();
    const repsNum = Number(reps);
    const weightNum = Number(weight);
    if (!Number.isFinite(repsNum) || repsNum <= 0) return;
    if (!Number.isFinite(weightNum) || weightNum < 0) return;
    onAddSet(Math.round(repsNum), weightNum);
    setReps("");
    setWeight("");
  }

  return (
    <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-950">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
          {exercise.name}
        </h3>
        <button
          type="button"
          onClick={onDelete}
          className="text-xs text-red-600 hover:underline dark:text-red-400"
        >
          Remove
        </button>
      </div>

      {exercise.sets.length > 0 && (
        <table className="mt-2 w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr>
              <th className="py-1 font-normal">Set</th>
              <th className="py-1 font-normal">Reps</th>
              <th className="py-1 font-normal">Weight (kg)</th>
              <th className="py-1" />
            </tr>
          </thead>
          <tbody>
            {exercise.sets.map((set, index) => (
              <tr key={set.id} className="text-zinc-800 dark:text-zinc-200">
                <td className="py-1">{index + 1}</td>
                <td className="py-1">{set.reps}</td>
                <td className="py-1">{set.weight}</td>
                <td className="py-1 text-right">
                  <button
                    type="button"
                    onClick={() => onDeleteSet(set.id)}
                    className="text-xs text-red-600 hover:underline dark:text-red-400"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <form onSubmit={submitSet} className="mt-3 flex flex-wrap items-end gap-2">
        <label className="flex flex-col text-xs text-zinc-500">
          Reps
          <input
            type="number"
            min={1}
            step={1}
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            required
            className="mt-1 w-20 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </label>
        <label className="flex flex-col text-xs text-zinc-500">
          Weight (kg)
          <input
            type="number"
            min={0}
            step="0.5"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            required
            className="mt-1 w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Add set
        </button>
      </form>
    </div>
  );
}

function formatDate(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
