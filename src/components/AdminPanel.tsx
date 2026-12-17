"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminWorkout,
  PictureItem,
  deletePicture,
  fetchAllWorkouts,
  isAdmin,
  listPictures,
} from "@/lib/admin";
import { deleteWorkout } from "@/lib/workouts";

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Something went wrong.";
}

function volume(w: AdminWorkout) {
  return w.exercises.reduce(
    (t, ex) => t + ex.sets.reduce((s, set) => s + set.reps * set.weight, 0),
    0,
  );
}

export default function AdminPanel() {
  const [checked, setChecked] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [workouts, setWorkouts] = useState<AdminWorkout[]>([]);
  const [pictures, setPictures] = useState<PictureItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [w, p] = await Promise.all([fetchAllWorkouts(), listPictures()]);
      setWorkouts(w);
      setPictures(p);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  // Initial check: is this user an admin? Then load the data.
  useEffect(() => {
    let active = true;
    isAdmin()
      .then(async (ok) => {
        if (!active) return;
        setAdmin(ok);
        setChecked(true);
        if (ok) {
          const [w, p] = await Promise.all([fetchAllWorkouts(), listPictures()]);
          if (active) {
            setWorkouts(w);
            setPictures(p);
          }
        }
      })
      .catch((e: unknown) => {
        if (active) {
          setError(errorMessage(e));
          setChecked(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!checked) return <p className="p-10 text-center text-sm text-zinc-500">Checking access...</p>;
  if (!admin) {
    return (
      <p className="p-10 text-center text-sm text-zinc-500">
        {error ?? "Admins only. Sign in with an admin account to see this page."}
      </p>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-10 px-4 py-10">
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Admin</h1>
      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      <section>
        <h2 className="text-lg font-semibold">All workouts</h2>
        {workouts.length === 0 && <p className="mt-2 text-sm text-zinc-500">No workouts yet.</p>}
        <ul className="mt-3 space-y-3">
          {workouts.map((w) => (
            <li key={w.id} className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{w.date}</p>
                  <p className="text-sm text-zinc-500">{w.owner_email ?? "Unknown member"}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm">{volume(w)} kg total</span>
                  <button
                    onClick={() => run(() => deleteWorkout(w.id))}
                    className="text-sm text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <ul className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {w.exercises.map((ex) => (
                  <li key={ex.id}>
                    {ex.name}: {ex.sets.map((s) => `${s.reps}×${s.weight}kg`).join(", ")}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Progress pictures</h2>
        {pictures.length === 0 && <p className="mt-2 text-sm text-zinc-500">No pictures yet.</p>}
        <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {pictures.map((p) => (
            <li key={p.path} className="rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.path} className="h-40 w-full rounded object-cover" />
              <p className="mt-1 truncate text-xs text-zinc-500">{p.path}</p>
              <button
                onClick={() => run(() => deletePicture(p.path))}
                className="mt-1 text-xs text-red-600"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
