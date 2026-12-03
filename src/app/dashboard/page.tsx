import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <a className="brand" href="/">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy">
            <strong>BUILT ON DISCIPLINE</strong>
            <small>EARN YOUR PROGRESS.</small>
          </span>
        </a>
        <form action="/auth/sign-out" method="post">
          <button className="button-secondary" type="submit">Sign out</button>
        </form>
      </header>
      <section className="dashboard-card">
        <div className="eyebrow">MEMBER DASHBOARD</div>
        <h1>You’re signed in.</h1>
        <p className="hero-copy">Your account is connected. We’re building your training, coaching, and progress tools next.</p>
        <p className="fine-print">Signed in as {user.email}</p>
      </section>
    </main>
  );
}
