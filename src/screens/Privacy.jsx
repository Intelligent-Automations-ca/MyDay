import { LegalPage } from '../components/LegalPage.jsx';
import { LEGAL } from '../lib/legal.js';

export default function Privacy() {
  const app = LEGAL.appName;
  return (
    <LegalPage title="Privacy policy" updated={LEGAL.updated}>
      <div className="legal__callout">
        <p><strong>The short version</strong></p>
        <ul>
          <li>{app} helps you remember your medicines, appointments and daily health notes. To do that, it stores the things you type in.</li>
          <li>We never sell your data. We never use it for advertising. {app} has no ads and no analytics or tracking tools.</li>
          <li>Your health information is used only to run the features you see in the app.</li>
          <li>Your data is shared with another person only if you invite them as a guardian. You can remove them at any time.</li>
          <li>The AI helpers send information to an AI company only when you tap them.</li>
          <li>You can delete your account and your data whenever you like.</li>
        </ul>
      </div>

      <h2>1. Who we are</h2>
      <p>
        {app} is run by {LEGAL.operator} (&quot;we&quot;, &quot;us&quot;), an individual developer based in {LEGAL.country}. We decide
        how your information is used, so we are responsible for it.
      </p>
      <p>
        Questions about privacy? Email us at <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
      </p>

      <h2>2. What we collect and why</h2>
      <p>We only collect what you give us by using the app, plus a few technical details needed to send reminders.</p>
      <table>
        <thead>
          <tr><th>Information</th><th>Why we need it</th><th>Where it is kept</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Account details: your email address and password. If you sign in with Google, your Google name, email and profile picture.</td>
            <td>To create your account and let you sign in.</td>
            <td>Our database and sign-in service (Supabase). Your password is stored in scrambled (hashed) form, not as plain text.</td>
          </tr>
          <tr>
            <td>Profile: name, birthday or age, gender or sex, height and weight, health conditions, allergies, your goal, who the app is for, time zone, profile photo, and display choices (theme, text size, language).</td>
            <td>To personalise the app, show your details, and show times in your time zone. Every health field is optional.</td>
            <td>Supabase database. Your profile photo is kept in Supabase file storage.</td>
          </tr>
          <tr>
            <td>Medicines: name, strength, dose, schedule, notes, instructions, stock and refill details, and an optional photo of the box or label.</td>
            <td>To remind you, record when you take a dose, and warn you when stock runs low.</td>
            <td>Supabase database. Photos are kept in a private Supabase file store that only you can open.</td>
          </tr>
          <tr>
            <td>Dose history: whether each dose was taken, skipped or missed, the time, and any reason you give for skipping.</td>
            <td>To show your history and reports, and to tell your guardians if you wish.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Appointments: date, time, doctor, place, reason and notes.</td>
            <td>To remind you and show your calendar.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Health diary and health logs: diary notes, and water, sleep, weight, blood pressure and heart rate entries.</td>
            <td>To keep your own health record and draw your charts.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Health cards: label, card number, expiry date, notes and optional photos of the front and back.</td>
            <td>So you can keep your insurance or health cards handy.</td>
            <td>Supabase database. Photos are kept in a private Supabase file store that only you can open.</td>
          </tr>
          <tr>
            <td>Contacts: names, phone numbers, emails, addresses and notes for your doctor, pharmacy, family or emergency contacts.</td>
            <td>To give you quick &quot;call&quot; buttons.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Brain game results: game, score, level and time taken.</td>
            <td>To show your progress.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Guardian details: the name and optional phone number of each person you invite, whether you share your diary with them, and their connection status.</td>
            <td>To let those people see how your day is going.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Notification settings and notification records: which reminders you want, quiet hours, snooze time, and a short record of which reminders were sent.</td>
            <td>To send reminders the way you asked, and to avoid sending the same one twice.</td>
            <td>Supabase database. Sent-reminder records are deleted after about 30 days.</td>
          </tr>
          <tr>
            <td>Device details for reminders: a push address that your phone&apos;s notification service gives the app, a device label, and the platform (for example Android).</td>
            <td>To deliver reminders to your device.</td>
            <td>Supabase database.</td>
          </tr>
          <tr>
            <td>Security records: short-lived counters that limit repeated sign-up and code attempts, and one-time tokens for the &quot;I took it&quot; button on a reminder.</td>
            <td>To keep accounts safe from abuse.</td>
            <td>Supabase database. These are deleted automatically after a day or two.</td>
          </tr>
          <tr>
            <td>Settings and drafts saved on your device: theme, text size, layout, which tips you have seen, an unfinished medicine form, and your language choice.</td>
            <td>So the app looks the way you like it and you do not lose work.</td>
            <td>Only on your own phone or browser (local storage and a cookie). Personal items are removed when you sign out.</td>
          </tr>
        </tbody>
      </table>
      <p>
        We do not collect your precise location. We do not read your contacts list, your photos or your files. The app uses your camera
        only when you choose to take a photo of a medicine or card.
      </p>
      <p>
        We do not use advertising, analytics or tracking tools, and we do not build an advertising profile of you.
      </p>

      <h2>3. Health and medicine information</h2>
      <p>
        Information about your medicines, doses, appointments, conditions, allergies and health logs is sensitive. We treat it with extra care:
      </p>
      <ul>
        <li>We never sell it.</li>
        <li>We never use it for advertising or marketing.</li>
        <li>We never share it with data brokers, insurers or employers.</li>
        <li>We use it only to provide the features of {app}: reminders, history, reports, charts, sharing with guardians you invite, and the AI features you choose to use.</li>
        <li>You decide what to enter. Nearly every health field is optional.</li>
      </ul>

      <h2>4. AI features</h2>
      <p>
        {app} has optional AI helpers: reading a photo of a medicine label, explaining what your medicines are for and how they work
        together, a chat about a diary note, follow-up questions about your medicines, the &quot;How to use {app}&quot; helper, and a helper that
        changes app settings from a typed request.
      </p>
      <p>
        <strong>Nothing is sent to an AI company unless you tap one of these features.</strong> When you do, your request goes first to
        our secure server function, which passes it on to an AI provider. The provider&apos;s key is kept on our server, never in the app.
      </p>
      <p>What is sent depends on the feature:</p>
      <ul>
        <li><strong>Photo scan:</strong> up to three photos you choose of a medicine box, bottle or label.</li>
        <li><strong>Medicine explanation and medicine chat:</strong> the name, dose and schedule of your medicines, your goal if you entered one, and the questions you type. We do not send your name or your medicine notes for the explanation.</li>
        <li><strong>Diary note chat:</strong> the note you are chatting about (type, title and text), titles of your few most recent notes, today&apos;s medicine names with whether each was taken, and your chat messages.</li>
        <li><strong>How-to helper and settings helper:</strong> what you type, and in the settings helper, your current app display settings.</li>
      </ul>
      <p>
        The AI providers we use are <strong>Google (Gemini)</strong> and <strong>OpenAI</strong>. We may use one or both. If one is busy or
        unavailable, your request may be sent to the other. Each provider handles your request under its own privacy policy and
        terms. We choose settings and providers meant for business use of their programming interfaces, but we do not control how they
        operate. We do not send your email address or account ID with these requests, and we do not store the photos you send for
        scanning on our server for this purpose. If you choose to save a medicine photo to your medicine, that photo is stored as
        described above.
      </p>
      <p>
        AI answers can be wrong. They are general information and not medical advice. Please see section 13.
      </p>

      <h2>5. Guardians and sharing</h2>
      <p>
        A guardian is a family member or friend you invite so they can see how you are going. You create an invite in the app, and they join
        using a one-time code. Nothing is shared until they join.
      </p>
      <p>A guardian can see:</p>
      <ul>
        <li>your name and time zone;</li>
        <li>your medicines (name, dose and note), today&apos;s doses and the last 60 days of dose history, including whether each dose was taken;</li>
        <li>your upcoming appointments (date, time, doctor, place and reason);</li>
        <li>the name, type and phone number of contacts that have a phone number;</li>
        <li>your ten latest diary notes, only if you turn on &quot;share diary&quot; for that guardian.</li>
      </ul>
      <p>
        A guardian can only look. They cannot change anything. They cannot see your health cards, health logs, profile health details, game
        scores, or contact addresses and notes. Guardians can also choose to receive reminder messages on their own device, for example when
        a dose has not been taken, and a daily summary.
      </p>
      <p>
        You can remove a guardian, or disconnect one of their devices, at any time in the app. This stops their access straight away.
        We do not share your information with anyone else you have not invited.
      </p>

      <h2>6. Notifications</h2>
      <p>
        With your permission, {app} sends push notifications for doses, missed doses, appointments, daily summaries and guardian alerts. A
        reminder shows the medicine name, dose and any note you wrote on it, so anyone who can see your phone&apos;s lock screen might see
        it. You can switch each type of reminder off, set quiet hours, or turn all of them off in the app. You can also turn notifications
        off in your phone&apos;s settings. We do not send marketing notifications.
      </p>
      <p>
        Reminders travel through the push service run by your device or browser maker (for example Google or Apple). That service sees that
        a message is being delivered to your device, and carries the message.
      </p>

      <h2>7. Service providers who handle data for us</h2>
      <p>We use these companies to run {app}. They may process your information only to provide their service to us.</p>
      <ul>
        <li><strong>Supabase:</strong> our database, sign-in service, file storage and the server functions that send reminders and power the AI features.</li>
        <li><strong>Cloudflare:</strong> hosts the {app} website and app files, and delivers them to you. Like any web host, it processes technical details such as your IP address when you load the app.</li>
        <li><strong>Google (Gemini) and OpenAI:</strong> AI processing, only when you tap an AI feature (see section 4).</li>
        <li><strong>Push notification services</strong> from Google, Apple, Mozilla or Microsoft, depending on your device, to deliver reminders.</li>
        <li><strong>Google sign-in:</strong> only if you choose &quot;Continue with Google&quot;.</li>
        <li><strong>Google Translate:</strong> only if you choose a language other than English. Google&apos;s page translator then translates the text on your screen, and may therefore see the text shown in the app.</li>
      </ul>
      <p>
        We may also share information if the law requires it, or to protect someone&apos;s safety or our legal rights. We would share only what is needed.
      </p>

      <h2>8. Where your data is stored, and how we protect it</h2>
      <ul>
        <li>All traffic between your device and our servers is encrypted in transit (HTTPS).</li>
        <li>Our database uses row-level security. This means the database itself only lets you read and change your own rows.</li>
        <li>Medicine and health card photos are in private storage. Only you can open them, using short-lived links.</li>
        <li>Your profile photo is stored so that it can be shown in the app. It has a long, hard-to-guess web address, but anyone who has that address could open the picture. Do not use a profile photo you want to keep private.</li>
        <li>Guardian access uses long random codes and device tokens, which can be switched off by you at any time.</li>
        <li>Our servers limit repeated sign-up and code attempts to stop abuse.</li>
        <li>Data stored by Supabase is held in the cloud region chosen for our project. Your information may therefore be stored and processed outside your own country. AI requests are processed by Google and OpenAI in their own data centres, which may also be overseas.</li>
      </ul>
      <p>
        No system is perfectly secure. Please use a strong password that you do not use elsewhere, and keep your phone locked. If we learn of a breach that affects you, we will tell you as the law requires.
      </p>

      <h2>9. How long we keep your data</h2>
      <ul>
        <li>We keep your account information for as long as your account is open.</li>
        <li>When you delete a medicine, appointment, note, contact, health card or photo, it is removed from the app. Deleting a medicine also removes its schedule and refill records.</li>
        <li>Records of sent reminders are deleted after about 30 days. Security counters and one-time reminder tokens are deleted after a day or two.</li>
        <li>When you delete your account, we delete your data as described in section 10.</li>
        <li>Anything saved only on your own device stays there until you sign out or clear the app&apos;s data.</li>
      </ul>

      <h2>10. Deleting your account and data</h2>
      <p>
        You can ask us to delete your account at any time. Go to <a href="/delete-account">our account deletion page</a> to see how, or email us at{' '}
        <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
      </p>
      <p>
        Deleting your account removes your profile, medicines, dose history, appointments, diary, health logs, health cards, contacts,
        game results, guardian links, reminder settings and device registrations, along with your stored photos. Backups kept by our hosting provider may hold
        copies for a short time before they are overwritten.
      </p>
      <p>
        You can also delete individual items inside the app whenever you like, without deleting your account.
      </p>

      <h2>11. Your rights</h2>
      <p>You can:</p>
      <ul>
        <li>see the information we hold about you (most of it is visible in the app, and you can ask us for a copy);</li>
        <li>correct information that is wrong (you can edit most of it yourself in the app);</li>
        <li>delete your information or your account;</li>
        <li>withdraw permission, for example by turning off notifications, removing a guardian, or not using the AI features;</li>
        <li>complain if you think we have mishandled your information.</li>
      </ul>
      <p>
        To use any of these rights, email <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>. We may need to check it is really you
        before we act. We will reply within a reasonable time, and within 30 days.
      </p>
      <p>
        In Canada, the Personal Information Protection and Electronic Documents Act (PIPEDA), and provincial laws such as
        Quebec&apos;s Law 25, give you the right to access and correct your personal information and to withdraw your consent. If you
        live in the European Economic Area or the United Kingdom, you have rights under the GDPR, including access, correction,
        deletion, restriction, objection and data portability. We rely on your consent for health information and for optional
        features, and on the need to provide the service you asked for. Other places have similar laws, and we respect the rights
        they give you. If we cannot sort out a complaint, you can contact the Office of the Privacy Commissioner of Canada
        (priv.gc.ca) or your local privacy regulator.
      </p>

      <h2>12. Children</h2>
      <p>
        {app} is made for adults, and especially older adults. It is not intended for children under 13, and we do not knowingly collect
        information from them. If you believe a child under 13 has given us information, please email us and we will delete it.
      </p>

      <h2>13. Not medical advice</h2>
      <p>
        {app} is a reminder and record-keeping aid. It is not a medical device and does not give medical advice, diagnosis or treatment. Reminders can
        fail, for example if your phone is off, notifications are blocked, or there is no internet, so do not rely on {app} alone for
        medicines you must not miss. AI answers can be wrong or out of date. Always follow the advice of your doctor or pharmacist, and check
        anything the app reads from a label against the real packaging. In an emergency, call your local emergency number straight away.
      </p>

      <h2>14. Changes to this policy</h2>
      <p>
        We may update this policy from time to time. When we make an important change, we will tell you in the app or by email before it takes effect, where
        we can. The date at the top of this page shows when it was last changed.
      </p>

      <h2>15. Contact us</h2>
      <p>
        {LEGAL.operator}<br />
        Email: <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
      </p>
    </LegalPage>
  );
}
