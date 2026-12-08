import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { completeWorkout, logSet } from "../actions";

type SetEntry = { id: string; exercise_name: string; set_number: number; reps: number; load: number | null; completed: boolean };
type Session = { id: string; title: string; session_date: string; status: string };

export default async function WorkoutDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error: errorCode } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { data: session } = await supabase.from("workout_sessions")
    .select("id, title, session_date, status").eq("id", id).eq("trainee_id", user.id).maybeSingle();
  if (!session) notFound();
  const { data: setsData } = await supabase.from("workout_sets")
    .select("id, exercise_name, set_number, reps, load, completed")
    .eq("session_id", id).order("created_at", { ascending: true });
  const sets = (setsData ?? []) as SetEntry[];
  const nextSet = sets.length ? Math.max(...sets.map((set) => set.set_number)) + 1 : 1;
  const grouped = sets.reduce<Record<string, SetEntry[]>>((acc, set) => {
    (acc[set.exercise_name] ??= []).push(set);
    return acc;
  }, {});

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard/workouts"><span className="brand-mark">B<span>O</span>D</span><span className="brand-copy"><strong>BUILT ON DISCIPLINE</strong><small>ACTIVE SESSION</small></span></Link>
        <Link className="button-secondary" href="/dashboard/workouts">All workouts</Link>
      </header>
      <section className="dashboard-welcome"><div><div className="eyebrow">TRAINING SESSION</div><h1>{session.title}</h1><p className="hero-copy">{new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(session.session_date))} · {session.status.replace("_", " ")}</p></div></section>
      {errorCode && <p className="form-message">We couldn't save that entry. Check the fields and try again.</p>}
      {session.status !== "completed" && <section className="dashboard-panel workout-create-panel">
        <div className="panel-heading"><div><div className="eyebrow">RECORD YOUR WORK</div><h2>Log a set</h2></div><span className="panel-index">01</span></div>
        <form action={logSet} className="set-entry-form">
          <input type="hidden" name="session_id" value={id} />
          <label>Exercise<input name="exercise_name" placeholder="e.g. Bench press" maxLength={100} required /></label>
          <div className="set-fields">
            <label>Set #<input name="set_number" type="number" min="1" step="1" defaultValue={nextSet} required /></label>
            <label>Reps<input name="reps" type="number" min="1" step="1" placeholder="8" required /></label>
            <label>Load (lb)<input name="load" type="number" min="0" step="0.5" placeholder="135" required /></label>
          </div>
          <button className="workout-primary" type="submit">Save set <span>＋</span></button>
        </form>
      </section>}
      <section className="dashboard-panel workout-history-panel">
        <div className="panel-heading"><div><div className="eyebrow">SESSION BREAKDOWN</div><h2>Recorded sets</h2></div><span className="panel-index">02</span></div>
        {Object.keys(grouped).length ? <div className="exercise-list">{Object.entries(grouped).map(([name, entries]) => <article className="exercise-block" key={name}><h3>{name}</h3>{entries.map((set) => <div className="exercise-set-row" key={set.id}><span>Set {set.set_number}</span><strong>{set.reps} reps</strong><strong>{set.load ?? "—"} lb</strong></div>)}</article>)}</div> : <div className="empty-state"><strong>No sets recorded yet.</strong><p>Add your first exercise above to start this session.</p></div>}
        {session.status !== "completed" && <form action={completeWorkout} className="complete-workout-form"><input type="hidden" name="session_id" value={id}/><button className="workout-primary" type="submit">Finish workout <span>✓</span></button></form>}
      </section>
    </main>
  );
}
