"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function field(formData: FormData, key: string) {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw.trim() : "";
}

async function requireOwner() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "owner") redirect("/dashboard");
  return { supabase, user };
}

export async function updateMemberRole(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const memberId = field(formData, "member_id");
  const role = field(formData, "role");
  if (!memberId || !["owner", "coach", "trainee"].includes(role)) redirect("/dashboard/owner?error=role");

  if (memberId === user.id && role !== "owner") redirect("/dashboard/owner?error=self");
  if (role !== "owner") {
    const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "owner");
    if ((count ?? 0) <= 1 && memberId === user.id) redirect("/dashboard/owner?error=last-owner");
  }

  const { error } = await supabase.from("profiles").update({ role }).eq("id", memberId);
  if (error) redirect("/dashboard/owner?error=role-save");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/owner");
  redirect("/dashboard/owner?saved=role");
}

export async function createCoachAssignment(formData: FormData) {
  const { supabase } = await requireOwner();
  const coachId = field(formData, "coach_id");
  const traineeId = field(formData, "trainee_id");
  if (!coachId || !traineeId || coachId === traineeId) redirect("/dashboard/owner?error=assignment");

  const [{ data: coach }, { data: trainee }] = await Promise.all([
    supabase.from("profiles").select("id").eq("id", coachId).eq("role", "coach").maybeSingle(),
    supabase.from("profiles").select("id").eq("id", traineeId).eq("role", "trainee").maybeSingle(),
  ]);
  if (!coach || !trainee) redirect("/dashboard/owner?error=assignment-role");

  const { error } = await supabase.from("coach_trainee_assignments").insert({
    coach_id: coachId,
    trainee_id: traineeId,
    active: true,
  });
  if (error) redirect("/dashboard/owner?error=assignment-save");
  revalidatePath("/dashboard/owner");
  redirect("/dashboard/owner?saved=assignment");
}

export async function deactivateCoachAssignment(formData: FormData) {
  const { supabase } = await requireOwner();
  const assignmentId = field(formData, "assignment_id");
  if (!assignmentId) redirect("/dashboard/owner?error=assignment");
  const { error } = await supabase.from("coach_trainee_assignments")
    .update({ active: false }).eq("id", assignmentId).eq("active", true);
  if (error) redirect("/dashboard/owner?error=assignment-save");
  revalidatePath("/dashboard/owner");
  redirect("/dashboard/owner?saved=deactivated");
}
