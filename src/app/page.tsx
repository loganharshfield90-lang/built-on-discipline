import Link from "next/link";
import { SignInForm } from "@/components/sign-in-form";

export default function Home() {
  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Built on Discipline home">
          <span className="brand-mark">B<span>O</span>D</span>
          <span className="brand-copy">
            <strong>BUILT ON DISCIPLINE</strong>
            <small>EARN YOUR PROGRESS.</small>
          </span>
        </Link>
        <span className="status-pill">FOUNDATION BUILD</span>
      </header>

      <section className="hero">
        <div className="eyebrow">CONSISTENCY. ACCOUNTABILITY. PROGRESS.</div>
        <h1>SHOW UP.<br /><span>DO THE WORK.</span></h1>
        <p className="hero-copy">
          A coaching platform built to turn training plans into measurable progress.
          Built for coaches who lead and trainees who put in the work.
        </p>
        <div className="hero-rule"><span /></div>
        <div className="feature-row">
          <div><strong>01</strong><span>Structured training</span></div>
          <div><strong>02</strong><span>Progress that carries forward</span></div>
          <div><strong>03</strong><span>Real accountability</span></div>
        </div>
      </section>

      <section className="access-panel">
        <div>
          <div className="eyebrow">MEMBER ACCESS</div>
          <h2>Your work. Your progress.</h2>
          <p>Enter your email and we’ll send you a secure sign-in link.</p>
        </div>
        <SignInForm />
      </section>

      <footer className="footer">
        <span>BUILT ON DISCIPLINE</span>
        <span>FOUNDATION RELEASE · PRIVATE PREVIEW</span>
      </footer>
    </main>
  );
}
