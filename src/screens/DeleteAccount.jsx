import { LegalPage } from '../components/LegalPage.jsx';
import { LEGAL } from '../lib/legal.js';

// Public page (works signed out). Linked from the Google Play listing as the
// "how to request account deletion" URL.
export default function DeleteAccount() {
  const mail = LEGAL.contactEmail;
  const subject = encodeURIComponent(`${LEGAL.appName} account deletion request`);
  return (
    <LegalPage title="Delete your account" updated={LEGAL.updated}>
      <p>
        This page explains how to delete your {LEGAL.appName} account and the information in it.
        Deleting your account is permanent and cannot be undone.
      </p>

      <h2>Delete it in the app</h2>
      <ol>
        <li>Open {LEGAL.appName} and sign in.</li>
        <li>Go to <strong>Settings</strong> (the Profile tab).</li>
        <li>Scroll to the bottom, below <strong>Sign out</strong>, and tap <strong>Delete account</strong>.</li>
        <li>Read the warning, type <strong>DELETE</strong> to confirm, then tap <strong>Delete my account forever</strong>.</li>
      </ol>
      <p>Your account is deleted straight away and you are signed out.</p>

      <h2>If you cannot sign in</h2>
      <p>
        Email <a href={`mailto:${mail}?subject=${subject}`}>{mail}</a> from the email address you used to
        create the account, with the subject &ldquo;{LEGAL.appName} account deletion request&rdquo;.
        We use that address to check the request is from you, and we will delete the account and confirm by reply.
      </p>

      <h2>What is deleted</h2>
      <ul>
        <li>Your login (email address and password) and your profile, including name, birthday and photo</li>
        <li>Your medicines, schedules, refill details and photos of medicines</li>
        <li>Your dose history, including taken, missed and skipped records</li>
        <li>Your appointments, diary entries and health information (such as health cards, measurements and allergies)</li>
        <li>Your contacts and game results</li>
        <li>Your notification settings and history, and the devices registered to receive your alerts</li>
        <li>Your guardian links: people you invited are disconnected and stop receiving alerts, and any device you connected as a guardian of someone else is removed</li>
      </ul>

      <h2>What is kept</h2>
      <p>
        Nothing from your account is kept for any other purpose once it is deleted. Copies may remain in
        our hosting provider&rsquo;s encrypted backups for up to 30 days, after which they are overwritten.
        We do not restore or use those backups except to recover from a system failure.
      </p>
    </LegalPage>
  );
}
