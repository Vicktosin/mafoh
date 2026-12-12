import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage } from "../components/legal";

export const metadata: Metadata = { title: "Privacy policy · Mafoh" };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="Mafoh helps small business owners learn to use AI in their business. This page explains what we collect, why, who helps us run the service, and how you stay in control. We follow the Nigeria Data Protection Act 2023 and the data laws of the country you use Mafoh from."
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Your account:</strong> your email address and password, or your name and email from Google if you sign in with Google. We never see your Google password.</li>
          <li><strong>About you and your business:</strong> your first name, your business name and, only if you add it, your WhatsApp or phone number.</li>
          <li><strong>Your Check-up answers:</strong> the kind of business you run, its size, how customers reach you, what takes your time, and the problem you describe.</li>
          <li><strong>Files you upload:</strong> for example price lists, photos, sales records or customer lists, if you choose to add them.</li>
          <li><strong>Your progress:</strong> lessons, practice missions, scores, certificates and the agents you build.</li>
          <li><strong>Payments:</strong> which plan you paid for and when. Card details go to our payment provider and never reach us.</li>
          <li><strong>Basic usage:</strong> which pages and steps you use, so we can see where people get stuck and improve them.</li>
        </ul>
      </section>

      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To create your account, sign you in and keep it secure.</li>
          <li>To build your Business Map and suggest the lessons and agents that fit your business.</li>
          <li>To run practice sessions and agents on your business information when you ask for them.</li>
          <li>To send reminders and tips on WhatsApp or by SMS, only if you ticked the box for it. You can switch these off at any time in your profile.</li>
          <li>To handle payments and answer your questions.</li>
        </ul>
        <p>We use your information to provide the service you asked for (the legal basis is our agreement with you), and for messages, only with your consent.</p>
      </section>

      <section>
        <h2>What we never do</h2>
        <ul>
          <li>We do not sell your information.</li>
          <li>We do not use your answers, files or business information to train AI models, and our AI provider does not either.</li>
          <li>Your uploaded files are kept private. They are never shown to other users or made public.</li>
        </ul>
      </section>

      <section>
        <h2>Who helps us run Mafoh</h2>
        <p>These companies process information for us, only to run the service:</p>
        <ul>
          <li><strong>Supabase</strong> stores your account, your data and your files (servers in the European Union).</li>
          <li><strong>Vercel</strong> hosts the website.</li>
          <li><strong>Google</strong>, only if you choose to sign in with Google.</li>
          <li><strong>Anthropic</strong> provides the AI that runs agents and practice sessions. It receives only what a task needs and does not train on it.</li>
          <li><strong>Paystack</strong> processes payments.</li>
        </ul>
        <p>Some of these companies are outside Nigeria. When your information leaves Nigeria, we rely on their security commitments and the safeguards the Nigeria Data Protection Act requires.</p>
      </section>

      <section>
        <h2>How we keep it safe</h2>
        <p>Information travels over encrypted connections and is stored encrypted. Each account can only reach its own data, and staff access is limited and protected with two-step login.</p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>We keep your information while your account is open. When you close your account, we delete your sign-in and remove your name, email and phone number straight away. Payment records are kept as long as tax law requires.</p>
      </section>

      <section>
        <h2>Your choices and rights</h2>
        <ul>
          <li><strong>Delete your business data</strong> or <strong>close your account</strong> yourself, in one tap, from your profile.</li>
          <li>Change your name, business name, phone number and message choices in your profile.</li>
          <li>Ask us for a copy of your information, to correct it, or to stop using it, by emailing <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>. We reply within 30 days.</li>
          <li>If you are not happy with our answer, you can complain to the Nigeria Data Protection Commission.</li>
        </ul>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>We use a few small cookies that Mafoh needs to work: to keep you signed in, to remember your Check-up before you have an account, and to credit a friend who invited you. We do not use advertising cookies.</p>
      </section>

      <section>
        <h2>Children</h2>
        <p>Mafoh is for adults running or working in a business. You must be 18 or older to create an account.</p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If we change this policy in a way that matters, we will tell you in the app before the change applies.</p>
      </section>
    </LegalPage>
  );
}
