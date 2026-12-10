import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createCoachAssignment, deactivateCoachAssignment, updateMemberRole } from "./actions";

type Member = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "owner" | "coach" | "trainee";
  created_at: string;
};

type Assignment = {
  id: string;
  coach_id: string;
  trainee_id: string;
  active: boolean;
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function memberLabel(member: Member) {
  return member.display_name?.trim() || member.email || "Member";
}

export default async function OwnerDashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "owner") redirect("/dashboard");

  const [
    membersResult,
    programsResult,
    workoutsResult,
    assignmentsResult,
    conditioningResult,
  ] = await Promise.all([
    supabase.from("profiles").select("id, email, display_name, role, created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("training_programs").select("id", { count: "exact", head: true }),
    supabase.from("workout_sessions").select("id", { count: "exact", head: true }),
    supabase.from("coach_trainee_assignments").select("id, coach_id, trainee_id, active").eq("active", true),
    supabase.from("conditioning_entries").select("id", { count: "exact", head: true }),
  ]);

  const members = (membersResult.data ?? []) as Member[];
  const assignments = (assignmentsResult.data ?? []) as Assignment[];
  const coaches = members.filter((member) => member.role === "coach");
  const athletes = members.filter((member) => member.role === "trainee");
  const owners = members.filter((member) => member.role === "owner");
  const stats = [
    { label: "TOTAL MEMBERS", value: members.length, note: "Latest 100 accounts" },
    { label: "OWNERS", value: owners.length, note: "Platform administrators" },
    { label: "COACHES", value: coaches.length, note: "Coaching accounts" },
    { label: "ATHLETES", value: athletes.length, note: "Trainee accounts" },
    { label: "ACTIVE PROGRAMS", value: programsResult.count ?? 0, note: "Training plans" },
    { label: "WORKOUT SESSIONS", value: workoutsResult.count ?? 0, note: "Logged sessions" },
    { label: "ACTIVE ASSIGNMENTS", value: assignments.length, note: "Coach and athlete pairings" },
    { label: "CONDITIONING LOGS", value: conditioningResult.count ?? 0, note: "Running and OCR entries" },
  ];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard" aria-label="Back to athlete dashboard">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy"><strong>BUILT ON DISCIPLINE</strong><small>OWNER CONTROL CENTER</small></span>
        </Link>
        <Link className="button-secondary" href="/dashboard">Member view</Link>
      </header>

      <section className="dashboard-welcome">
        <div>
          <div className="eyebrow">PLATFORM ADMINISTRATION</div>
          <h1>Owner <span>overview.</span></h1>
          <p className="hero-copy">Manage member roles, connect coaches with athletes and monitor platform activity.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true">BOD<span> / ADMIN</span></div>
      </section>

      <section className="metric-grid" aria-label="Platform statistics">
        {stats.map((stat) => (
          <article className="metric-card" key={stat.label}>
            <span className="metric-label">{stat.label}</span><strong>{stat.value}</strong><small>{stat.note}</small>
          </article>
        ))}
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">MEMBER MANAGEMENT</div><h2>Account directory</h2></div>
          <span className="panel-index">01</span>
        </div>
        <p className="admin-note">Create new accounts in Supabase Authentication first. They will appear here after their profile is created. Role changes take effect immediately.</p>
        {members.length ? <div className="admin-member-list">
          {members.map((member) => (
            <article className="admin-member" key={member.id}>
              <div className="admin-member-info">
                <strong>{memberLabel(member)}</strong>
                <small>{member.email || "No email"} · Joined {dateLabel(member.created_at)}</small>
              </div>
              <span className="session-status">{member.role}</span>
              <form action={updateMemberRole} className="admin-inline-form">
                <input type="hidden" name="member_id" value={member.id} />
                <select name="role" defaultValue={member.role} aria-label={`Role for ${memberLabel(member)}`}>
                  <option value="trainee">Athlete</option>
                  <option value="coach">Coach</option>
                  <option value="owner">Owner</option>
                </select>
                <button className="workout-primary" type="submit">Save role</button>
              </form>
            </article>
          ))}
        </div> : <div className="empty-state"><strong>No member profiles yet.</strong><p>New accounts will appear here after onboarding.</p></div>}
        <p className="progress-footnote">For safety, you cannot remove your own Owner role from this screen.</p>
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">COACHING STRUCTURE</div><h2>Assign a coach</h2></div>
          <span className="panel-index">02</span>
        </div>
        {coaches.length && athletes.length ? <form action={createCoachAssignment} className="admin-assignment-form">
          <label>Coach<select name="coach_id" required defaultValue=""><option value="" disabled>Select a coach</option>{coaches.map((coach) => <option key={coach.id} value={coach.id}>{memberLabel(coach)}</option>)}</select></label>
          <label>Athlete<select name="trainee_id" required defaultValue=""><option value="" disabled>Select an athlete</option>{athletes.map((athlete) => <option key={athlete.id} value={athlete.id}>{memberLabel(athlete)}</option>)}</select></label>
          <button className="workout-primary" type="submit">Create assignment</button>
        </form> : <div className="empty-state"><strong>You&apos;ll need at least one coach and one athlete.</strong><p>Change member roles above, then return here to connect them.</p></div>}
        <div className="admin-member-list">
          {assignments.map((assignment) => {
            const coach = members.find((member) => member.id === assignment.coach_id);
            const athlete = members.find((member) => member.id === assignment.trainee_id);
            return <article className="admin-member" key={assignment.id}>
              <div className="admin-member-info"><strong>{coach ? memberLabel(coach) : "Coach" } → {athlete ? memberLabel(athlete) : "Athlete"}</strong><small>Active coaching assignment</small></div>
              <form action={deactivateCoachAssignment}><input type="hidden" name="assignment_id" value={assignment.id} /><button className="button-secondary" type="submit">Deactivate</button></form>
            </article>;
          })}
        </div>
        {!assignments.length ? <p className="progress-footnote">No active coach assignments yet.</p> : null}
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">ACCOUNT ONBOARDING</div><h2>Add a member</h2></div>
          <span className="panel-index">03</span>
        </div>
        <div className="module-grid">
          <div><span>01</span><strong>Create auth account</strong><small>Use Supabase Authentication → Users → Add user</small></div>
          <div><span>02</span><strong>Set initial password</strong><small>Provide a temporary password securely to the member</small></div>
          <div><span>03</span><strong>Set their role</strong><small>Choose Athlete or Coach in the directory above</small></div>
          <div><span>04</span><strong>Assign coaching</strong><small>Connect a coach and athlete when ready</small></div>
        </div>
        <p className="progress-footnote">Email invitations are not automated yet; this workflow avoids paid email delivery services.</p>
      </section>

      <footer className="dashboard-footer"><span>BUILT ON DISCIPLINE</span><span>OWNER ACCESS · ADMINISTRATION</span></footer>
    </main>
  );
}
