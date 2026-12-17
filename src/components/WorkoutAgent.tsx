"use client";

import { FormEvent, useState } from "react";
import { AgentPlan, saveAgentWorkout } from "@/lib/workouts";
import { supabase } from "@/lib/supabase";

const FUNCTION_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/workout-agent`;
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Something went wrong.";
}

export default function WorkoutAgent({ onSaved }: { onSaved: () => Promise<void> }) {
  const [prompt, setPrompt] = useState("");
  const [plan, setPlan] = useState<AgentPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function ask(e: FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setPlan(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sign in to use the workout agent.");
      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ prompt: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
      setPlan(data as AgentPlan);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!plan) return;
    setSaving(true);
    setError(null);
    try {
      const date = new Date().toISOString().slice(0, 10);
      await saveAgentWorkout(plan, date);
      await onSaved();
      setNotice("Saved to today's workouts.");
      setPlan(null);
      setPrompt("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto mt-8 w-full max-w-3xl rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Workout agent</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Describe a workout and the agent will build it with a short motivational summary.
      </p>

      <form onSubmit={ask} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={500}
          placeholder="e.g. Upper body: 3 sets of bench press 8 reps at 60 kg, 3 sets of rows 10 reps at 40 kg"
          className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {busy ? "Thinking..." : "Build workout"}
        </button>
      </form>

      {error && (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}
      {notice && <p className="mt-3 text-sm text-emerald-600">{notice}</p>}

      {plan && (
        <div className="mt-5 space-y-4">
          <p className="rounded-md bg-zinc-100 px-3 py-2 text-sm italic text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            {plan.summary}
          </p>
          <ul className="space-y-3">
            {plan.exercises.map((ex, i) => (
              <li key={i} className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{ex.name}</p>
                <ul className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {ex.sets.map((s, j) => (
                    <li key={j}>
                      Set {j + 1}: {s.reps} reps × {s.weight} kg
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <button
            onClick={save}
            disabled={saving}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-zinc-700"
          >
            {saving ? "Saving..." : "Save to my workouts"}
          </button>
        </div>
      )}
    </section>
  );
}
