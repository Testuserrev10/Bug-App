import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing-shell">
      <div className="eyebrow">QA Command Center / Foundation</div>
      <h1>Ship with<br /><span>confidence.</span></h1>
      <p className="lead">The operating system for release readiness, bug intelligence, and test health.</p>
      <Link className="primary-button" href="/dashboard">Open workspace <span aria-hidden="true">→</span></Link>
    </main>
  );
}
