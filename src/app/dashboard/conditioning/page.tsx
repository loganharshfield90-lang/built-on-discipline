import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logConditioning } from "./actions";

type Entry = {
  id: string;
  activity_date: string;
  activity_type: string;
  distance_miles: number | null;
  duration_minutes: number | null;
  effort_zone: string | null;
  notes: string | null;
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default async function ConditioningPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from("conditioning_entries")
    .select("id, activity_date, activity_type, distance_miles, duration_minutes, effort_zone, notes")
    .eq("trainee_id", user.id)
    .order("activity_date", { ascending: false })
    .limit(40);
  const entries = (data ?? []) as Entry[];
  const totalMiles = entries.reduce((sum, entry) => sum + Number(entry.distance_miles ?? 0), 0);
  const totalMinutes = entries.reduce((sum, entry) => sum + Number(entry.duration_minutes ?? 0), 0);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy"><strong>BUILT ON DISCIPLINE</strong><small>CONDITIONING LOG</small></span>
        </Link>
        <Link className="button-secondary" href="/dashboard">Dashboard</Link>
      </header>

      <section className="dashboard-welcome">
        <div><div className="eyebrow">ENGINE BUILT ONE SESSION AT A TIME</div><h1>Conditioning <span>log.</span></h1><p className="hero-copy">Track your runs, rucks, rides and conditioning work. Every mile counts.</p></div>
      </section>

      <section className="metric-grid">
        <article className="metric-card"><span className="metric-label">RECENT MILEAGE</span><strong>{totalMiles.toFixed(1)} <em>mi</em></strong><small>Last 40 recorded sessions</small></article>
        <article className="metric-card"><span className="metric-label">TIME ON FEET</span><strong>{Math.round(totalMinutes)} <em>min</em></strong><small>Last 40 recorded sessions</small></article>
        <article className="metric-card"><span className="metric-label">SESSIONS</span><strong>{entries.length}</strong><small>Recent conditioning entries</small></article>
        <article className="metric-card"><span className="metric-label">ACTIVITY MIX</span><strong>{new Set(entries.map((entry) => entry.activity_type)).size}</strong><small>Different activity types</small></article>
      </section>

      {params.saved === "1" && <p className="success-message" role="status">Conditioning session saved.</p>}
      {params.error && <p className="error-message" role="alert">Check your entries and try again. A distance or duration is required.</p>}

      <section className="dashboard-panel workout-create-panel">
        <div className="panel-heading"><div><div className="eyebrow">ADD SESSION</div><h2>Log conditioning</h2></div><span className="panel-index">01</span></div>
        <form action={logConditioning} className="workout-start-form">
          <label htmlFor="activity-type">Activity</label>
          <select id="activity-type" name="activity_type" defaultValue="Run" required>
            <option>Run</option><option>Walk</option><option>Ruck</option><option>Bike</option><option>Row</option><option>Hike</option><option>Other</option>
          </select>
          <label htmlFor="activity-date">Date</label>
          <input id="activity-date" name="activity_date" type="date" defaultValue={today()} required />
          <label htmlFor="distance-miles">Distance (miles)</label>
          <input id="distance-miles" name="distance_miles" type="number" min="0" step="0.01" inputMode="decimal" placeholder="e.g. 5.5" />
          <label htmlFor="duration-minutes">Duration (minutes)</label>
          <input id="duration-minutes" name="duration_minutes" type="number" min="1" step="1" inputMode="numeric" placeholder="e.g. 48" />
          <label htmlFor="effort-zone">Effort zone (optional)</label>
          <select id="effort-zone" name="effort_zone" defaultValue=""><option value="">Not specified</option><option value="1">Zone 1</option><option value="2">Zone 2</option><option value="3">Zone 3</option><option value="4">Zone 4</option><option value="5">Zone 5</option></select>
          <label htmlFor="conditioning-notes">Notes (optional)</label>
          <textarea id="conditioning-notes" name="notes" maxLength={500} rows={3} placeholder="Route, pace, terrain or how it felt" />
          <button className="workout-primary" type="submit">Save session <span>→</span></button>
        </form>
      </section>

      <section className="dashboard-panel workout-history-panel">
        <div className="panel-heading"><div><div className="eyebrow">BUILD YOUR ENGINE</div><h2>Recent conditioning</h2></div><span className="panel-index">02</span></div>
        {entries.length ? <div className="session-list">
          {entries.map((entry) => <article className="session-row" key={entry.id}>
            <span className="session-date">{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(entry.activity_date))}</span>
            <span className="session-title">{entry.activity_type}{entry.distance_miles != null ? ` · ${Number(entry.distance_miles).toFixed(2)} mi` : ""}{entry.duration_minutes != null ? ` · ${entry.duration_minutes} min` : ""}</span>
            <span className="session-status">{entry.effort_zone ? `ZONE ${entry.effort_zone}` : "LOGGED"}</span>
          </article>)}
        </div> : <div className="empty-state"><strong>No conditioning logged yet.</strong><p>Add your next run, ruck or session to start building your history.</p></div>}
      </section>
    </main>
  );
}
