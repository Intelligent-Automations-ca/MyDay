import { LegalPage } from '../components/LegalPage.jsx';
import { LEGAL } from '../lib/legal.js';

const DISCLAIMER = "MyDay helps you remember — it doesn't replace advice from your doctor or pharmacist. Always follow your prescription label.";

export default function Terms() {
  const { appName, operator, contactEmail, country } = LEGAL;
  return (
    <LegalPage title="Terms of use" updated={LEGAL.updated}>
      <div className="legal__callout">
        <p><strong>The short version.</strong> {appName} is a free app that helps you remember medicines, appointments and health notes. {DISCLAIMER} Reminders can fail, and the AI helper can be wrong. In an emergency, call your local emergency number. You own what you put in the app, and you can delete your account at any time.</p>
      </div>

      <h2>1. Agreeing to these terms</h2>
      <p>These terms are an agreement between you and {operator} ("we", "us"), who provides {appName}. By creating an account or using {appName}, you agree to them. If you do not agree, please do not use the app.</p>

      <h2>2. Who can use {appName}</h2>
      <p>You must be at least 13 years old to use {appName}. If you are under the age of legal adulthood where you live, you may use it only with the supervision and permission of a parent or guardian.</p>
      <p>A family member or carer may help an older person set up and use the app. The person using the app remains responsible for how it is used.</p>

      <h2>3. Important: medical disclaimer</h2>
      <p><strong>{DISCLAIMER}</strong></p>
      <ul>
        <li>{appName} is not a medical device. It does not diagnose, treat, cure or prevent any condition.</li>
        <li>It does not replace your doctor, pharmacist or any other health professional.</li>
        <li>Always follow the instructions on your prescription label and the advice of your health professional, even if the app shows something different.</li>
        <li>Do not rely only on {appName} reminders. Reminders can fail or arrive late if your phone is switched off, notifications are blocked, battery saving is on, or there is no internet connection. Please keep another way of remembering your medicines, and check your medicines yourself.</li>
        <li>Dose records and charts show only what was entered or tapped in the app. They may be incomplete or wrong.</li>
        <li><strong>In an emergency, or if you think you or someone else may be in danger, call your local emergency number straight away.</strong> Do not use {appName} to get help in an emergency.</li>
      </ul>

      <h2>4. The AI helper</h2>
      <p>{appName} includes an AI helper that can read a photo of a medicine box, explain in plain words what your medicines are for, answer questions, and show you how to use the app.</p>
      <ul>
        <li>AI answers can be wrong, out of date or incomplete, even when they sound sure.</li>
        <li>The helper gives general information only. It cannot tell you how much to take, or whether to start, stop or change a medicine.</li>
        <li>Always check with a pharmacist or doctor before acting on anything it says, and check anything read from a photo against the real label.</li>
      </ul>
      <p>To answer you, the text or photo you send to the helper is processed by an outside AI provider. Our <a href="/privacy">privacy policy</a> explains what is sent and how it is handled.</p>

      <h2>5. Guardians</h2>
      <p>{appName} lets you invite a family member or friend to be a "guardian". A guardian can see whether your doses were taken, so they can check you are doing well.</p>
      <ul>
        <li>Only invite people you trust.</li>
        <li>Guardians can see dose status. Make sure you are comfortable with that before you send an invitation.</li>
        <li>You can remove a guardian at any time, and they will lose access.</li>
        <li>If you are a guardian, use what you see only to care for the person who invited you. Do not share it with others without their permission.</li>
        <li>Guardian alerts are an extra help, not a safety service. They do not replace checking in with the person yourself.</li>
      </ul>

      <h2>6. Your account and keeping it secure</h2>
      <ul>
        <li>Give us accurate details and keep them up to date.</li>
        <li>Keep your password and any sign-in codes private. Do not share your account.</li>
        <li>If you think someone else has used your account, change your password and contact us.</li>
        <li>You are responsible for what happens under your account.</li>
      </ul>

      <h2>7. Acceptable use</h2>
      <p>Please do not:</p>
      <ul>
        <li>use {appName} for anything unlawful, or to harm, harass or deceive anyone;</li>
        <li>enter other people's information without their permission;</li>
        <li>try to break into, overload or interfere with the service or other people's accounts;</li>
        <li>copy, reverse-engineer or resell the app, except where the law allows it;</li>
        <li>misuse the AI helper, for example to get around its safety limits or to produce harmful content.</li>
      </ul>
      <p>We may suspend or close accounts that break these rules.</p>

      <h2>8. Your content</h2>
      <p>What you put into {appName} (such as your medicines, appointments, diary notes and photos) stays yours. You give us a limited licence to store, process and display that content only so we can run {appName} for you, for example to show your reminders, share dose status with your guardians, and send your questions to the AI helper. We do not sell your content, and the licence ends when your content is deleted, except for short-term backups.</p>

      <h2>9. The service is provided "as is"</h2>
      <p>{appName} is free and is provided "as is" and "as available". We try to keep it working well, but we do not promise that it will be uninterrupted, error-free or always available, or that reminders and alerts will always arrive. We may change, add or remove features, or stop the service, at any time. If we plan to close the service we will try to give you notice so you can keep your information.</p>

      <h2>10. Limits on our responsibility</h2>
      <p>To the extent the law allows, we are not liable for any loss or harm that comes from using {appName} or being unable to use it. This includes missed or late reminders, wrong or incomplete information, mistakes in AI answers, and decisions made based on the app. We are also not liable for indirect or consequential loss.</p>
      <p>Nothing in these terms excludes or limits anything that cannot be excluded or limited by law, including any consumer guarantees or rights you have under the law where you live, or liability for death or personal injury caused by negligence, or for fraud.</p>

      <h2>11. Ending your account</h2>
      <p>You can stop using {appName} and delete your account whenever you like. See <a href="/delete-account">how to delete your account</a>. We may suspend or end your access if you break these terms or if we have to close the service. What happens to your information afterwards is explained in our <a href="/privacy">privacy policy</a>.</p>

      <h2>12. Changes to these terms</h2>
      <p>We may update these terms from time to time. When we make an important change we will tell you in the app or by email before it starts. The date at the top of this page shows when they were last changed. If you keep using {appName} after a change, you accept the new terms. If you do not agree, you can delete your account.</p>

      <h2>13. Governing law</h2>
      <p>These terms are governed by the laws of the Province of Ontario and the federal laws of {country} that apply there, and the courts of Ontario can decide disputes about them, except that you keep any rights you have under the mandatory consumer laws of the place you live.</p>

      <h2>14. Contact</h2>
      <p>Questions about these terms? Email <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.</p>
      <p>To learn how we handle your information, read our <a href="/privacy">privacy policy</a>.</p>
    </LegalPage>
  );
}
