import React from 'react';
import Link from 'next/link';

/** Shared shell for public, server-rendered legal pages (no auth, no client JS). */
export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="sinc-legal">
      <header className="sinc-legal-header">
        <Link href="/" className="sinc-legal-brand">
          <img src="/images/sinc-official-logo-transparent.png" alt="" width={32} height={32} />
          <span>SINC</span>
        </Link>
        <nav aria-label="Legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </header>
      <main id="sinc-main-content" className="sinc-legal-body">
        <h1>{title}</h1>
        <p className="sinc-legal-updated">Last updated {updated}</p>
        {children}
      </main>
    </div>
  );
}
