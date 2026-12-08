"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function value(formData: FormData, key: string) {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

function optionalNumber(formData: FormData, key: string) {
  const raw = value(formData, key);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export async function logConditioning(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const activityType = value(formData, "activity_type");
  const activityDate = value(formData, "activity_date");
  const distance = optionalNumber(formData, "distance_miles");
  const duration = optionalNumber(formData, "duration_minutes");
  const effortZone = value(formData, "effort_zone");
  const notes = value(formData, "notes");

  const allowedActivities = ["Run", "Walk", "Ruck", "Bike", "Row", "Hike", "Other"];
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(activityDate);
  if (!allowedActivities.includes(activityType) || !validDate ||
      (distance === null && duration === null) ||
      (value(formData, "distance_miles") && distance === null) ||
      (value(formData, "duration_minutes") && (duration === null || duration < 1)) ||
      !["", "1", "2", "3", "4", "5"].includes(effortZone) || notes.length > 500) {
    redirect("/dashboard/conditioning?error=check");
  }

  const { error } = await supabase.from("conditioning_entries").insert({
    trainee_id: user.id,
    activity_date: activityDate,
    activity_type: activityType,
    distance_miles: distance,
    duration_minutes: duration,
    effort_zone: effortZone || null,
    notes: notes || null,
  });

  if (error) redirect("/dashboard/conditioning?error=save");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/conditioning");
  redirect("/dashboard/conditioning?saved=1");
}
