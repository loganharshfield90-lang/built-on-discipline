import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Assignment = { trainee_id: string };
type Athlete = { id: string; display_name: string | null; email: string | null };
type Program = { trainee_id: string; title: string; active: boolean };
type Workout = { trainee_id: string; title: string; session_date: string; status: string };
type Conditioning = { trainee_id: string; distance_miles: number | null; duration_minutes: number | null };

function athleteName(athlete: Athlete) {
  return athlete.display_name?.trim() || athlete.email || "Athlete";
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(value));
}

export default async function CoachDashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: profile } = await supabase.from("profiles").select("role, display_name").eq("id", user.id).maybeSingle();
  if (profile?.role !== "coach" && profile?.role !== "owner") redirect("/dashboard");

  const { data: assignments } = await supabase.from("coach_trainee_assignments")
    .select("trainee_id").eq("coach_id", user.id).eq("active", true);
  const traineeIds = [...new Set(((assignments ?? []) as Assignment[]).map((item) => item.trainee_id))];

  const [athleteResult, programResult, workoutResult, conditioningResult] = traineeIds.length
    ? await Promise.all([
        supabase.from("profiles").select("id, display_name, email").in("id", traineeIds).order("display_name"),
        supabase.from("training_programs").select("trainee_id, title, active").in("trainee_id", traineeIds).eq("active", true),
        supabase.from("workout_sessions").select("trainee_id, title, session_date, status").in("trainee_id", traineeIds).order("session_date", { ascending: false }).limit(50),
        supabase.from("conditioning_entries").select("trainee_id, distance_miles, duration_minutes").in("trainee_id", traineeIds),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const athletes = (athleteResult.data ?? []) as Athlete[];
  const programs = (programResult.data ?? []) as Program[];
  const workouts = (workoutResult.data ?? []) as Workout[];
  const conditioning = (conditioningResult.data ?? []) as Conditioning[];
  const totalMiles = conditioning.reduce((sum, entry) => sum + Number(entry.distance_miles ?? 0), 0);
  const totalMinutes = conditioning.reduce((sum, entry) => sum + Number(entry.duration_minutes ?? 0), 0);
  const completed = workouts.filter((workout) => workout.status === "completed").length;
  const displayName = profile?.display_name?.trim() || user.email?.split("@")[0] || "Coach";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard" aria-label="Built on Discipline dashboard">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy"><strong>BUILT ON DISCIPLINE</strong><small>COACHING CENTER</small></span>
        </Link>
        <div className="header-actions">
          <span className="role-pill">COACH</span>
          <form action="/auth/sign-out" method="post"><button className="button-secondary" type="submit">Sign out</button></form>
        </div>
      </header>

      <section className="dashboard-welcome">
        <div>
          <div className="eyebrow">LEAD FROM THE FRONT.</div>
          <h1>Coach <span>{displayName}.</span></h1>
          <p className="hero-copy">Your athletes, their training, and the work happening between check-ins.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true">BOD<span> / COACH</span></div>
      </section>

      <nav className="dashboard-quick-links" aria-label="Coach tools">
        <Link href="/dashboard"><span>00</span><strong>Member dashboard</strong><small>Return to your personal training view</small><b>→</b></Link>
        <Link href="/dashboard/workouts"><span>01</span><strong>Workout log</strong><small>Record your own training sessions</small><b>→</b></Link>
        <Link href="/dashboard/conditioning"><span>02</span><strong>Conditioning log</strong><small>Track your own running and OCR work</small><b>→</b></Link>
      </nav>

      <section className="metric-grid" aria-label="Coaching summary">
        <article className="metric-card"><span className="metric-label">ASSIGNED ATHLETES</span><strong>{athletes.length}</strong><small>Active coaching relationships</small></article>
        <article className="metric-card"><span className="metric-label">ACTIVE PROGRAMS</span><strong>{programs.length}</strong><small>Across your roster</small></article>
        <article className="metric-card"><span className="metric-label">COMPLETED WORKOUTS</span><strong>{completed}</strong><small>Latest 50 sessions</small></article>
        <article className="metric-card"><span className="metric-label">ROSTER CONDITIONING</span><strong>{totalMiles.toFixed(1)} <em>mi</em></strong><small>{Math.round(totalMinutes)} minutes logged</small></article>
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">YOUR ROSTER</div><h2>Assigned athletes</h2></div>
          <span className="panel-index">01</span>
        </div>
        {athletes.length ? <div className="admin-member-list">
          {athletes.map((athlete) => {
            const athleteWorkouts = workouts.filter((item) => item.trainee_id === athlete.id);
            const latest = athleteWorkouts[0];
            const athletePrograms = programs.filter((item) => item.trainee_id === athlete.id).length;
            const athleteMiles = conditioning.filter((item) => item.trainee_id === athlete.id)
              .reduce((sum, item) => sum + Number(item.distance_miles ?? 0), 0);
            return <article className="admin-member" key={athlete.id}>
              <div className="admin-member-info">
                <strong>{athleteName(athlete)}</strong>
                <small>{athlete.email || "Athlete account"} · {athletePrograms} active program{athletePrograms === 1 ? "" : "s"} · {athleteMiles.toFixed(1)} conditioning miles</small>
              </div>
              <span className="session-status">{athleteWorkouts.length} recent session{athleteWorkouts.length === 1 ? "" : "s"}</span>
              <div className="admin-member-info">
                <small>{latest ? `Last activity: ${dateLabel(latest.session_date)} · ${latest.status.replace("_", " ")}` : "No workouts logged yet"}</small>
              </div>
            </article>;
          })}
        </div> : <div className="empty-state"><strong>No athletes assigned yet.</strong><p>Ask the platform owner to connect an athlete to your coach account.</p></div>}
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">RECENT ATHLETE ACTIVITY</div><h2>Latest training sessions</h2></div>
          <span className="panel-index">02</span>
        </div>
        {workouts.length ? <div className="session-list">
          {workouts.slice(0, 12).map((workout, index) => {
            const athlete = athletes.find((item) => item.id === workout.trainee_id);
            return <div className="session-row" key={`${workout.trainee_id}-${workout.session_date}-${index}`}>
              <div className="session-date">{dateLabel(workout.session_date)}</div>
              <div className="session-title">{athlete ? athleteName(athlete) : "Athlete"} · {workout.title}</div>
              <span className={`session-status status-${workout.status}`}>{workout.status.replace("_", " ")}</span>
            </div>;
          })}
        </div> : <div className="empty-state compact"><strong>No athlete sessions yet.</strong><p>Workout activity will appear here as your roster logs training.</p></div>}
      </section>

      <footer className="dashboard-footer"><span>BUILT ON DISCIPLINE</span><span>COACH ACCESS · ATHLETE OVERSIGHT</span></footer>
    </main>
  );
}
