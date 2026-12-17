// Admin-only data access. The database checks the admin role on every call,
// so these only return data when the signed-in user is listed in public.admins.
import { supabase } from "@/lib/supabase";

export const PICTURE_BUCKET = "progress-pictures";

export type AdminSet = { id: string; reps: number; weight: number };
export type AdminExercise = { id: string; name: string; sets: AdminSet[] };
export type AdminWorkout = {
  id: string;
  date: string;
  owner_email: string | null;
  exercises: AdminExercise[];
};

export async function isAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw error;
  return data === true;
}

export async function fetchAllWorkouts(): Promise<AdminWorkout[]> {
  const { data, error } = await supabase.rpc("admin_workouts");
  if (error) throw error;
  return (data ?? []) as AdminWorkout[];
}

export type PictureItem = { path: string; url: string };

// Pictures are stored as <user-id>/<file>. Lists every folder, then every file in it.
export async function listPictures(): Promise<PictureItem[]> {
  const storage = supabase.storage.from(PICTURE_BUCKET);
  const { data: folders, error: folderError } = await storage.list("", { limit: 1000 });
  if (folderError) throw folderError;

  const items: PictureItem[] = [];
  for (const folder of folders ?? []) {
    if (folder.id !== null) continue; // skip files at the top level
    const { data: files, error: fileError } = await storage.list(folder.name, { limit: 1000 });
    if (fileError) throw fileError;
    for (const file of files ?? []) {
      if (file.id === null) continue;
      const path = `${folder.name}/${file.name}`;
      items.push({ path, url: storage.getPublicUrl(path).data.publicUrl });
    }
  }
  return items;
}

export async function deletePicture(path: string) {
  const { error } = await supabase.storage.from(PICTURE_BUCKET).remove([path]);
  if (error) throw error;
}
