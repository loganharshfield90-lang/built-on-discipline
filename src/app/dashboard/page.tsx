import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Profile = {
  display_name: string | null;
  role: "owner" | "coach" | "trainee";
};

type Workout = {
  id: string;
  title: string;
  session_date: string;
  status: string;
};

type ConditioningEntry = {
  distance_miles: number | null;
  duration_minutes: number | null;
};

type BodyScan = {
  scanned_at: string;
  weight_lb: number | null;
  body_fat_percent: number | null;
  muscle_mass_lb: number | null;
};

function number(value: number | null | undefined, digits = 1) {
  return value == null ? "—" : value.toFixed(digits);
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const [
    profileResult,
    workoutsResult,
    conditioningResult,
    scanResult,
    programResult,
  ] = await Promise.all([
    supabase.from("profiles").select("display_name, role").eq("id", user.id).maybeSingle(),
    supabase.from("workout_sessions").select("id, title, session_date, status").eq("trainee_id", user.id).order("session_date", { ascending: false }).limit(5),
    supabase.from("conditioning_entries").select("distance_miles, duration_minutes").eq("trainee_id", user.id),
    supabase.from("body_comp_scans").select("scanned_at, weight_lb, body_fat_percent, muscle_mass_lb").eq("trainee_id", user.id).order("scanned_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("training_programs").select("id", { count: "exact", head: true }).eq("trainee_id", user.id).eq("active", true),
  ]);

  const profile = profileResult.data as Profile | null;
  const workouts = (workoutsResult.data ?? []) as Workout[];
  const conditioning = (conditioningResult.data ?? []) as ConditioningEntry[];
  const latestScan = scanResult.data as BodyScan | null;
  const completedWorkouts = workouts.filter((workout) => workout.status === "completed").length;
  const totalMiles = conditioning.reduce((sum, entry) => sum + Number(entry.distance_miles ?? 0), 0);
  const totalMinutes = conditioning.reduce((sum, entry) => sum + Number(entry.duration_minutes ?? 0), 0);
  const role = profile?.role ?? "trainee";
  const displayName = profile?.display_name?.trim() || user.email?.split("@")[0] || "Athlete";

  const roleLabel = role === "owner" ? "PLATFORM OWNER" : role === "coach" ? "COACH" : "ATHLETE";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard" aria-label="Built on Discipline dashboard">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy">
            <strong>BUILT ON DISCIPLINE</strong>
            <small>EARN YOUR PROGRESS.</small>
          </span>
        </Link>
        <div className="header-actions">
          <span className="role-pill">{roleLabel}</span>
          <form action="/auth/sign-out" method="post">
            <button className="button-secondary" type="submit">Sign out</button>
          </form>
        </div>
      </header>

      <section className="dashboard-welcome">
        <div>
          <div className="eyebrow">YOUR TRAINING. YOUR STANDARD.</div>
          <h1>Welcome back, <span>{displayName}</span>.</h1>
          <p className="hero-copy">Progress is earned one session at a time. Here’s your latest training snapshot.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true">BOD<span> / 01</span></div>
      </section>

      <nav className="dashboard-quick-links" aria-label="Training tools">
        {role === "owner" ? <Link href="/dashboard/owner"><span>00</span><strong>Owner control center</strong><small>Members · coaching · platform overview</small><b>→</b></Link> : null}
        {role === "coach" ? <Link href="/dashboard/coach"><span>00</span><strong>Coach control center</strong><small>Assigned athletes · training activity · roster overview</small><b>→</b></Link> : null}
        <Link href="/dashboard/workouts"><span>01</span><strong>Workout log</strong><small>Start a session · record sets · track progress</small><b>→</b></Link>
        <Link href="/dashboard/conditioning"><span>02</span><strong>Conditioning log</strong><small>Running · mileage · OCR conditioning</small><b>→</b></Link>
      </nav>

      <section className="metric-grid" aria-label="Training summary">
        <article className="metric-card">
          <span className="metric-label">ACTIVE PROGRAMS</span>
          <strong>{programResult.count ?? 0}</strong>
          <small>Currently assigned</small>
        </article>
        <article className="metric-card">
          <span className="metric-label">RECENT WORKOUTS</span>
          <strong>{completedWorkouts}</strong>
          <small>Completed in latest five</small>
        </article>
        <article className="metric-card">
          <span className="metric-label">CONDITIONING</span>
          <strong>{number(totalMiles)} <em>mi</em></strong>
          <small>{Math.round(totalMinutes)} minutes logged</small>
        </article>
        <article className="metric-card">
          <span className="metric-label">LATEST BODY WEIGHT</span>
          <strong>{number(latestScan?.weight_lb)} <em>lb</em></strong>
          <small>{latestScan ? `Updated ${dateLabel(latestScan.scanned_at)}` : "No scan recorded yet"}</small>
        </article>
      </section>

      <div className="dashboard-columns">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">TRAINING LOG</div>
              <h2>Recent sessions</h2>
            </div>
            <span className="panel-index">01</span>
          </div>
          {workouts.length ? (
            <div className="session-list">
              {workouts.map((workout) => (
                <div className="session-row" key={workout.id}>
                  <div className="session-date">{dateLabel(workout.session_date)}</div>
                  <div className="session-title">{workout.title}</div>
                  <span className={`session-status status-${workout.status}`}>{workout.status.replace("_", " ")}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">＋</span>
              <strong>Your training log starts here.</strong>
              <p>Completed workouts will appear here as you record your sessions.</p>
            </div>
          )}
        </section>

        <section className="dashboard-panel progress-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">BODY COMPOSITION</div>
              <h2>Latest check-in</h2>
            </div>
            <span className="panel-index">02</span>
          </div>
          {latestScan ? (
            <>
              <div className="scan-date">RECORDED {dateLabel(latestScan.scanned_at).toUpperCase()}</div>
              <div className="scan-metrics">
                <div><strong>{number(latestScan.body_fat_percent)}<small>%</small></strong><span>Body fat</span></div>
                <div><strong>{number(latestScan.muscle_mass_lb)}<small> lb</small></strong><span>Muscle mass</span></div>
              </div>
            </>
          ) : (
            <div className="empty-state compact">
              <strong>No body composition data yet.</strong>
              <p>Your check-ins will build a clear picture of long-term progress.</p>
            </div>
          )}
          <div className="progress-footnote">Consistency over time. Data you can measure.</div>
        </section>
      </div>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">BUILT FOR THE LONG GAME</div>
            <h2>Your platform is taking shape.</h2>
          </div>
          <span className="panel-index">03</span>
        </div>
        <div className="module-grid">
          <div><span>01</span><strong>Strength training</strong><small>Programs, sets, reps and progression</small></div>
          <div><span>02</span><strong>Conditioning</strong><small>Running, mileage and OCR preparation</small></div>
          <div><span>03</span><strong>Progress tracking</strong><small>Body composition and performance history</small></div>
          <div><span>04</span><strong>Coaching</strong><small>Coach assignments and athlete oversight</small></div>
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>BUILT ON DISCIPLINE</span>
        <span>SHOW UP. DO THE WORK.</span>
      </footer>
    </main>
  );
}
