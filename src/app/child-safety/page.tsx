import type { Metadata } from 'next';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = { title: 'Child Safety Standards', alternates: { canonical: '/child-safety' } };

// Published standards against child sexual abuse and exploitation (CSAE), required for social apps on
// Google Play. OWNER ACTION REQUIRED: replace every [bracketed] value, register the same contact in
// Play Console (App content > Child safety standards), and have the text reviewed. Not legal advice.
export default function ChildSafetyPage() {
  return (
    <LegalPage title="Child Safety Standards" updated="11 December 2026">
      <p>
        SINC, operated by [Company legal name], has zero tolerance for child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM),
        grooming, sextortion and any content that sexualises minors. These standards apply to everything on SINC: posts, comments, stories, profiles, direct messages and
        domain channels.
      </p>

      <h2>Who can use SINC</h2>
      <p>SINC is a professional community for people aged [13/16] and over. Accounts we learn belong to younger children are removed.</p>

      <h2>What is prohibited</h2>
      <ul>
        <li>Any image, video or text that sexualises or exploits a minor, real or fictional.</li>
        <li>Contacting a minor for sexual purposes, grooming, or asking a minor for images.</li>
        <li>Threatening to share intimate images (sextortion), or sharing them.</li>
        <li>Linking to, advertising or trading such material anywhere.</li>
      </ul>

      <h2>How to report</h2>
      <ul>
        <li><strong>In the app:</strong> open the post, comment, story, message or profile and choose Report, then &ldquo;Sexual content&rdquo; or &ldquo;Other&rdquo; and describe the issue. You can also block the member straight away.</li>
        <li><strong>By email:</strong> [child safety contact email]. Include a link or a description of where you saw it. Do not attach or forward the material itself.</li>
        <li>If a child is in immediate danger, contact your local police first.</li>
      </ul>

      <h2>What we do</h2>
      <ul>
        <li>Reports about child safety are reviewed first, [within 24 hours].</li>
        <li>We remove the content, permanently ban the accounts involved and preserve the evidence required by law.</li>
        <li>We report apparent CSAM to the relevant authorities, including [NCMEC / the national hotline that applies to us].</li>
        <li>Public text is checked against a list of blocked phrases, story and post media is stored privately, and members can block anyone at any time.</li>
      </ul>

      <h2>Contact</h2>
      <p>Child safety point of contact: [name or role], [child safety contact email].</p>
    </LegalPage>
  );
}
