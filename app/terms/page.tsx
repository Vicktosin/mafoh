import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_CONTACT, LegalPage } from "../components/legal";

export const metadata: Metadata = { title: "Terms of service · Mafoh" };

export default function Terms() {
  return (
    <LegalPage
      title="Terms of service"
      intro="These terms are the agreement between you and Mafoh when you use the Mafoh website and app. By creating an account you agree to them. Please read them; they are short."
    >
      <section>
        <h2>What Mafoh is</h2>
        <p>Mafoh teaches small business owners and workers how to use AI, through a free Check-up, lessons, practice missions and AI agents you build and test on your own business information.</p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You must be 18 or older.</li>
          <li>Give true information and keep your password private. You are responsible for what happens in your account.</li>
          <li>One account per person. Do not share it or sell it.</li>
        </ul>
      </section>

      <section>
        <h2>Plans and payments</h2>
        <ul>
          <li>The Check-up and some lessons are free. Paid plans unlock more, at the price shown before you pay.</li>
          <li>Payments are handled by Paystack. You will see the price and currency before you confirm.</li>
          <li>If a payment goes wrong, or you paid by mistake, email us within 14 days and we will look into a refund.</li>
        </ul>
      </section>

      <section>
        <h2>Your content</h2>
        <p>Your answers, files and business information stay yours. You let us store and use them only to run Mafoh for you, as our <Link href="/privacy">privacy policy</Link> explains. Only upload things you have the right to use.</p>
      </section>

      <section>
        <h2>About AI answers</h2>
        <p>Agents and practice sessions use AI. AI can be wrong. Check what an agent says or prepares before you send it to a customer or act on it, especially prices, money and anything legal or medical. Mafoh is a place to learn and test, and its results are not professional advice.</p>
      </section>

      <section>
        <h2>Fair use</h2>
        <p>Do not use Mafoh to break the law, mislead or harm people, send spam, upload harmful files, or try to get into other people&apos;s accounts or our systems. We may limit or close accounts that do.</p>
      </section>

      <section>
        <h2>Our content</h2>
        <p>Lessons, missions, the Mafoh name, Foh the cat and the app itself belong to Mafoh. You may use them for your own learning and your own business, but not copy or resell them.</p>
      </section>

      <section>
        <h2>Ending your account</h2>
        <p>You can close your account at any time from your profile. We may suspend or close an account that breaks these terms, and we will tell you why unless the law stops us.</p>
      </section>

      <section>
        <h2>Our responsibility</h2>
        <p>We work hard to keep Mafoh running and correct, but we provide it as it is, and it may sometimes be unavailable. As far as the law allows, we are not responsible for business losses that come from using Mafoh or from AI answers, and our total responsibility is limited to what you paid us in the last 12 months. Nothing here takes away rights the law gives you as a consumer.</p>
      </section>

      <section>
        <h2>Changes and law</h2>
        <p>If we change these terms in a way that matters, we will tell you in the app first. These terms are governed by the laws of the Federal Republic of Nigeria.</p>
        <p>Questions or complaints: <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>.</p>
      </section>
    </LegalPage>
  );
}
