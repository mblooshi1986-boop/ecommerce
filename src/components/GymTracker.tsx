"use client";

import { FormEvent, useMemo, useState, useSyncExternalStore } from "react";

type SetEntry = {
  id: string;
  reps: number;
  weight: number;
};

type Exercise = {
  id: string;
  name: string;
  sets: SetEntry[];
};

type Workout = {
  id: string;
  date: string;
  exercises: Exercise[];
};

const STORAGE_KEY = "gym-tracker-workouts";

function newId() {
  return crypto.randomUUID();
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// localStorage store: reads are cached by React, writes notify subscribers.
const listeners = new Set<() => void>();

function subscribeWorkouts(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function noopSubscribe() {
  return () => {};
}

function readWorkouts() {
  return localStorage.getItem(STORAGE_KEY) ?? "[]";
}

function writeWorkouts(workouts: Workout[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
  listeners.forEach((listener) => listener());
}

function parseWorkouts(raw: string | null): Workout[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function workoutVolume(workout: Workout) {
  return workout.exercises.reduce(
    (total, ex) =>
      total + ex.sets.reduce((sum, s) => sum + s.reps * s.weight, 0),
    0,
  );
}

export default function GymTracker() {
  // Null until the browser has read localStorage (avoids a server mismatch).
  const raw = useSyncExternalStore(subscribeWorkouts, readWorkouts, () => null);
  const loaded = raw !== null;
  const workouts = useMemo(() => parseWorkouts(raw), [raw]);
  const setWorkouts = (update: (prev: Workout[]) => Workout[]) =>
    writeWorkouts(update(workouts));
  // Default to today on the client; the server renders the field empty.
  const todayValue = useSyncExternalStore(noopSubscribe, today, () => "");
  const [chosenDate, setDate] = useState<string | null>(null);
  const date = chosenDate ?? todayValue;

  function addWorkout() {
    if (!date) return;
    setWorkouts((prev) =>
      [{ id: newId(), date, exercises: [] }, ...prev].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    );
  }

  function deleteWorkout(workoutId: string) {
    setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
  }

  function updateWorkout(
    workoutId: string,
    update: (w: Workout) => Workout,
  ) {
    setWorkouts((prev) => prev.map((w) => (w.id === workoutId ? update(w) : w)));
  }

  function addExercise(workoutId: string, name: string) {
    updateWorkout(workoutId, (w) => ({
      ...w,
      exercises: [...w.exercises, { id: newId(), name, sets: [] }],
    }));
  }

  function deleteExercise(workoutId: string, exerciseId: string) {
    updateWorkout(workoutId, (w) => ({
      ...w,
      exercises: w.exercises.filter((e) => e.id !== exerciseId),
    }));
  }

  function addSet(
    workoutId: string,
    exerciseId: string,
    reps: number,
    weight: number,
  ) {
    updateWorkout(workoutId, (w) => ({
      ...w,
      exercises: w.exercises.map((e) =>
        e.id === exerciseId
          ? { ...e, sets: [...e.sets, { id: newId(), reps, weight }] }
          : e,
      ),
    }));
  }

  function deleteSet(workoutId: string, exerciseId: string, setId: string) {
    updateWorkout(workoutId, (w) => ({
      ...w,
      exercises: w.exercises.map((e) =>
        e.id === exerciseId
          ? { ...e, sets: e.sets.filter((s) => s.id !== setId) }
          : e,
      ),
    }));
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Gym Tracker
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Log your workouts: exercises, sets, reps and weight. Saved in this
        browser.
      </p>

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

      {!loaded ? null : workouts.length === 0 ? (
        <p className="mt-10 text-center text-zinc-500">
          No workouts yet. Create one to start logging.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          {workouts.map((workout) => (
            <WorkoutCard
              key={workout.id}
              workout={workout}
              onDelete={() => deleteWorkout(workout.id)}
              onAddExercise={(name) => addExercise(workout.id, name)}
              onDeleteExercise={(exerciseId) =>
                deleteExercise(workout.id, exerciseId)
              }
              onAddSet={(exerciseId, reps, weight) =>
                addSet(workout.id, exerciseId, reps, weight)
              }
              onDeleteSet={(exerciseId, setId) =>
                deleteSet(workout.id, exerciseId, setId)
              }
            />
          ))}
        </div>
      )}
    </main>
  );
}

type WorkoutCardProps = {
  workout: Workout;
  onDelete: () => void;
  onAddExercise: (name: string) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onAddSet: (exerciseId: string, reps: number, weight: number) => void;
  onDeleteSet: (exerciseId: string, setId: string) => void;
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
            onDeleteSet={(setId) => onDeleteSet(exercise.id, setId)}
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
