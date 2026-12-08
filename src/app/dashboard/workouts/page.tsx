import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { startWorkout } from "./actions";

type Session = {
  id: string;
  title: string;
  session_date: string;
  status: string;
};

export default async function WorkoutsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("workout_sessions")
    .select("id, title, session_date, status")
    .eq("trainee_id", user.id)
    .order("session_date", { ascending: false })
    .limit(30);
  const sessions = (data ?? []) as Session[];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy"><strong>BUILT ON DISCIPLINE</strong><small>TRAINING LOG</small></span>
        </Link>
        <Link className="button-secondary" href="/dashboard">Dashboard</Link>
      </header>

      <section className="dashboard-welcome">
        <div><div className="eyebrow">CONSISTENCY BUILDS CAPACITY</div><h1>Workout <span>log.</span></h1><p className="hero-copy">Record the work. Build your training history. Keep moving forward.</p></div>
      </section>

      <section className="dashboard-panel workout-create-panel">
        <div className="panel-heading"><div><div className="eyebrow">NEW SESSION</div><h2>Start a workout</h2></div><span className="panel-index">01</span></div>
        <form action={startWorkout} className="workout-start-form">
          <label htmlFor="workout-title">Workout name</label>
          <input id="workout-title" name="title" placeholder="e.g. Upper body strength" maxLength={80} required />
          <button className="workout-primary" type="submit">Start session <span>→</span></button>
        </form>
      </section>

      <section className="dashboard-panel workout-history-panel">
        <div className="panel-heading"><div><div className="eyebrow">YOUR TRAINING HISTORY</div><h2>Recent sessions</h2></div><span className="panel-index">02</span></div>
        {sessions.length ? <div className="session-list">
          {sessions.map((session) => <Link className="session-row workout-session-link" href={`/dashboard/workouts/${session.id}`} key={session.id}>
            <span className="session-date">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(session.session_date))}</span>
            <span className="session-title">{session.title}</span>
            <span className={`session-status status-${session.status}`}>{session.status.replace("_", " ")}</span>
          </Link>)}
        </div> : <div className="empty-state"><strong>No workouts logged yet.</strong><p>Your sessions will build your training history here.</p></div>}
      </section>
    </main>
  );
}
