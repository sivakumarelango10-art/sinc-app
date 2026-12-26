import type { Metadata } from 'next';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = { title: 'Privacy Policy', alternates: { canonical: '/privacy' } };

// OWNER ACTION REQUIRED before launch: replace every [bracketed] value and have this text
// reviewed. It describes what the current code collects; it is not legal advice.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="11 December 2026">
      <p>
        This policy explains what information SINC (&ldquo;we&rdquo;), operated by [Company legal name], collects when you use the SINC website and the
        SINC apps for Android and iOS, and how it is used.
      </p>

      <h2>Information you give us</h2>
      <ul>
        <li><strong>Account:</strong> your name and email address, and a password. Passwords are stored only as a salted hash by our authentication provider.</li>
        <li><strong>Profile:</strong> anything you add, such as a headline, bio, photo, skills, domains, experience, education, projects, certifications and achievements.</li>
        <li><strong>Content:</strong> posts, comments, likes, saved posts, updates, and messages you send in direct conversations or domain channels.</li>
        <li><strong>Private details (optional):</strong> date of birth, gender and location, if you enter them. These are visible only to you, except your city, state and country, which you can show to your followers or to everyone in Settings.</li>
      </ul>

      <h2>Information collected automatically</h2>
      <ul>
        <li><strong>Session data:</strong> authentication tokens, stored on your device (in secure storage on mobile) to keep you signed in.</li>
        <li><strong>Push notifications:</strong> if you turn them on, a device push subscription so we can deliver notifications.</li>
        <li><strong>Approximate location:</strong> only if you choose &ldquo;use my location&rdquo; when filling in your location. The coordinates are looked up with OpenStreetMap Nominatim to suggest an address.</li>
      </ul>
      <p>SINC does not use advertising trackers, and does not sell your personal information.</p>

      <h2>How we use information</h2>
      <ul>
        <li>To run the service: show your profile and content to the people you share it with, deliver messages and notifications.</li>
        <li>To keep the service safe: enforce blocks, privacy settings and our Terms, and review content that members report.</li>
        <li>To communicate with you about your account, such as confirmation and password-reset emails.</li>
      </ul>

      <h2>Who can see your information</h2>
      <p>
        Public profile fields and posts are visible to signed-in members, unless you make your profile private. Direct messages are visible only to
        the participants of a conversation. Private details are visible only to you.
      </p>

      <h2>Service providers</h2>
      <ul>
        <li><strong>Supabase:</strong> database, authentication, file storage and realtime messaging.</li>
        <li><strong>[Hosting provider, e.g. Vercel]:</strong> website hosting.</li>
        <li><strong>Google:</strong> only if you choose &ldquo;Continue with Google&rdquo; to sign in.</li>
        <li><strong>Apple / Google push services:</strong> to deliver push notifications you have enabled.</li>
      </ul>

      <h2>Stories (Updates)</h2>
      <ul>
        <li><strong>Who sees them:</strong> a story is visible for 24 hours to people who can see your profile (everyone if your profile is public, accepted followers if it is private), never to members you have blocked or who blocked you.</li>
        <li><strong>Views:</strong> when you open someone&rsquo;s story we record that you viewed it. The author can see the list of viewers; nobody else can.</li>
        <li><strong>Media:</strong> photos and videos are stored privately and are only served, through short-lived links, while the story is live. When you pick a photo, the app uses your device&rsquo;s system picker and does not get access to the rest of your library. Photos are re-encoded before upload, which removes camera metadata such as location.</li>
        <li><strong>Retention:</strong> stories disappear after 24 hours and are deleted from our database about a day later, unless a report about them is still being reviewed.</li>
      </ul>

      <h2>Content rules and moderation</h2>
      <p>
        Before your first post or story you agree to the Terms and Community Guidelines. Public text is checked against a list of blocked phrases (spam, scams and explicit content).
        Anyone can report content or a member; moderators review reports and can remove content or suspend accounts. See our{' '}
        <a href="/child-safety">child safety standards</a>.
      </p>

      <h2>Your appearance setting</h2>
      <p>Your choice of light, dark or system appearance is saved to your account so the website and apps match.</p>

      <h2>Retention and deletion</h2>
      <p>
        We keep your information while your account is active. You can delete individual posts and messages at any time. You can delete your
        whole account yourself in Settings (Account &amp; Security on the web, Danger zone in the apps). This immediately and permanently removes your
        profile, posts, comments, messages, uploaded files, follows, blocks and notifications. Reports you filed about other content are kept without
        your name so they can be reviewed. If you cannot sign in, contact us at [privacy contact email] and we will delete your account within [30] days.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, export or delete your personal information, or to object to its
        processing. Contact [privacy contact email] to make a request.
      </p>

      <h2>Children</h2>
      <p>SINC is not intended for children under [13/16]. We do not knowingly collect information from them.</p>

      <h2>Contact</h2>
      <p>[Company legal name], [postal address]. Email: [privacy contact email].</p>
    </LegalPage>
  );
}
