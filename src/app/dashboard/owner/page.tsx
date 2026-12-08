import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Member = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: "owner" | "coach" | "trainee";
  created_at: string;
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default async function OwnerDashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "owner") redirect("/dashboard");

  const [
    membersResult,
    coachesResult,
    athletesResult,
    programsResult,
    workoutsResult,
    assignmentsResult,
    conditioningResult,
    memberListResult,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "coach"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "trainee"),
    supabase.from("training_programs").select("id", { count: "exact", head: true }),
    supabase.from("workout_sessions").select("id", { count: "exact", head: true }),
    supabase.from("coach_trainee_assignments").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("conditioning_entries").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id, email, display_name, role, created_at").order("created_at", { ascending: false }).limit(10),
  ]);

  const members = (memberListResult.data ?? []) as Member[];
  const stats = [
    { label: "TOTAL MEMBERS", value: membersResult.count ?? 0, note: "Registered accounts" },
    { label: "COACHES", value: coachesResult.count ?? 0, note: "Coaching accounts" },
    { label: "ATHLETES", value: athletesResult.count ?? 0, note: "Trainee accounts" },
    { label: "ACTIVE PROGRAMS", value: programsResult.count ?? 0, note: "Training plans" },
    { label: "WORKOUT SESSIONS", value: workoutsResult.count ?? 0, note: "Logged sessions" },
    { label: "COACH ASSIGNMENTS", value: assignmentsResult.count ?? 0, note: "Active pairings" },
    { label: "CONDITIONING LOGS", value: conditioningResult.count ?? 0, note: "Running and OCR entries" },
  ];

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand" href="/dashboard" aria-label="Back to athlete dashboard">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy">
            <strong>BUILT ON DISCIPLINE</strong>
            <small>OWNER CONTROL CENTER</small>
          </span>
        </Link>
        <Link className="button-secondary" href="/dashboard">Member view</Link>
      </header>

      <section className="dashboard-welcome">
        <div>
          <div className="eyebrow">PLATFORM ADMINISTRATION</div>
          <h1>Owner <span>overview.</span></h1>
          <p className="hero-copy">A read-only snapshot of your members, coaching activity and platform usage.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true">BOD<span> / ADMIN</span></div>
      </section>

      <section className="metric-grid" aria-label="Platform statistics">
        {stats.map((stat) => (
          <article className="metric-card" key={stat.label}>
            <span className="metric-label">{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
          </article>
        ))}
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">ACCOUNT DIRECTORY</div>
            <h2>Recently added members</h2>
          </div>
          <span className="panel-index">01</span>
        </div>
        {members.length ? (
          <div className="session-list">
            {members.map((member) => (
              <div className="session-row" key={member.id}>
                <div className="session-date">{dateLabel(member.created_at)}</div>
                <div>
                  <div className="session-title">{member.display_name?.trim() || member.email || "Member"}</div>
                  <div className="session-date">{member.email}</div>
                </div>
                <span className="session-status">{member.role}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state"><strong>No member profiles yet.</strong><p>New accounts will appear here after onboarding.</p></div>
        )}
        <p className="progress-footnote">Read-only view. Account roles and access cannot be changed from this page.</p>
      </section>

      <section className="dashboard-panel next-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">NEXT ADMIN MODULES</div>
            <h2>Management tools</h2>
          </div>
          <span className="panel-index">02</span>
        </div>
        <div className="module-grid">
          <div><span>01</span><strong>Member management</strong><small>Invite accounts and manage access safely</small></div>
          <div><span>02</span><strong>Coach assignments</strong><small>Connect coaches with their athletes</small></div>
          <div><span>03</span><strong>Program oversight</strong><small>Review plans and training activity</small></div>
          <div><span>04</span><strong>Platform reporting</strong><small>Track engagement and progress trends</small></div>
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>BUILT ON DISCIPLINE</span>
        <span>OWNER ACCESS · READ ONLY</span>
      </footer>
    </main>
  );
}
