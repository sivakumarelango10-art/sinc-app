import type { Metadata } from 'next';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = { title: 'Terms of Service', alternates: { canonical: '/terms' } };

// OWNER ACTION REQUIRED before launch: replace every [bracketed] value and have this text reviewed.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="11 December 2026">
      <p>These terms govern your use of SINC, provided by [Company legal name]. By creating an account you agree to them.</p>
      <h2>Your account</h2>
      <p>You must provide accurate information and keep your password secure. You are responsible for activity on your account.</p>
      <h2>Your content</h2>
      <p>
        You own what you post. You give SINC permission to host, display and distribute it within the service, so that it can be shown to the people
        you share it with. You can delete your content at any time.
      </p>
      <h2>Acceptable use</h2>
      <ul>
        <li>No harassment, hate speech, threats or impersonation.</li>
        <li>No spam, scams, malware, or attempts to access other people&rsquo;s accounts or data.</li>
        <li>No content that infringes someone else&rsquo;s rights or breaks the law.</li>
      </ul>
      <p>You can block other members at any time. We may remove content or suspend accounts that break these rules.</p>
      <h2>Changes and termination</h2>
      <p>We may update these terms and will tell you about material changes. You may stop using SINC and request account deletion at any time.</p>
      <h2>Disclaimer</h2>
      <p>SINC is provided &ldquo;as is&rdquo;. To the extent the law allows, we are not liable for indirect or consequential losses.</p>
      <h2>Contact</h2>
      <p>[Company legal name], [postal address]. Email: [support contact email]. Governing law: [jurisdiction].</p>
    </LegalPage>
  );
}
