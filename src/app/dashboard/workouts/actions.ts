"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function textValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function numericValue(formData: FormData, key: string) {
  const value = Number(formData.get(key));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export async function startWorkout(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const title = textValue(formData, "title");
  if (!title || title.length > 80) redirect("/dashboard/workouts?error=title");

  const { data, error } = await supabase.from("workout_sessions").insert({
    trainee_id: user.id,
    title,
    session_date: new Date().toISOString().slice(0, 10),
    status: "in_progress",
  }).select("id").single();

  if (error || !data) redirect("/dashboard/workouts?error=start");
  redirect(`/dashboard/workouts/${data.id}`);
}

export async function logSet(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const sessionId = textValue(formData, "session_id");
  const exerciseName = textValue(formData, "exercise_name");
  const reps = numericValue(formData, "reps");
  const load = numericValue(formData, "load");
  const setNumber = numericValue(formData, "set_number");
  if (!sessionId || !exerciseName || exerciseName.length > 100 || reps === null || reps < 1 || setNumber === null || setNumber < 1 || load === null) {
    redirect(`/dashboard/workouts/${sessionId}?error=set`);
  }

  const { data: session } = await supabase.from("workout_sessions")
    .select("id").eq("id", sessionId).eq("trainee_id", user.id).maybeSingle();
  if (!session) redirect("/dashboard/workouts");

  const { error } = await supabase.from("workout_sets").insert({
    session_id: sessionId,
    exercise_name: exerciseName,
    set_number: setNumber,
    reps,
    load,
    completed: true,
  });
  if (error) redirect(`/dashboard/workouts/${sessionId}?error=save`);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/workouts");
  revalidatePath(`/dashboard/workouts/${sessionId}`);
}

export async function completeWorkout(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const sessionId = textValue(formData, "session_id");
  const { error } = await supabase.from("workout_sessions")
    .update({ status: "completed" })
    .eq("id", sessionId)
    .eq("trainee_id", user.id);
  if (error) redirect(`/dashboard/workouts/${sessionId}?error=finish`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/workouts");
  redirect("/dashboard/workouts");
}
