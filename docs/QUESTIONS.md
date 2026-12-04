# Questions for the founder

Open questions. The build continues on the stated assumption until answered.

1. **Mascot name spelling.** The spec and build prompts say "Foh". The prototype's code comments say "Fo" in one place. Assumption: Foh everywhere.
2. **Goal screen.** The prototype's goal screen lists 8 goals (3 business, 5 work). Spec section 4 says two cards (Business, Career) with a Career waitlist. Assumption: keep the prototype's goal list; work goals lead to a Career waitlist form for now.
3. **Business data cards.** The prototype has 7 cards (price list, photos, sales, customers, staff, expenses and receipts, policies). The spec lists "business info, documents" in place of receipts and policies. Assumption: follow the prototype.
4. **When sign-up happens.** Spec section 3 lists sign-up after the preview; the prototype asks for sign-up right after the Check-up ("Your Business Map is ready. Where should we save it?"), then the twin intro, then the Map. The acceptance check "sees their own business name on the Map" needs the name before the Map. Assumption: follow the prototype (sign-up after the Check-up). The Check-up itself stays anonymous until then.
5. **Google sign-in.** Not wired yet; needs a Google OAuth client id. Phone OTP works now (in development any 6 digits are accepted when no Termii key is set).
7. **Which agents run live at launch?** Spec 15.1 says customer reply (`wa`) and sales (`sb`) go live first. The architecture upgrade builds the Content Creator end to end first. Assumption: build the Content Creator first as instructed, then `wa` and `sb`. At launch, all 12 run scripted, and live mode is switched on per agent by flag once each passes its test scenarios.
8. **Creative tier provider.** Live Studio needs an image and video generation provider that can reliably show African people. Which provider should we use, and what is the budget per image and per video? Until decided, Studio uses designed post tiles (no cost).
9. **Job runner.** D14 proposes Inngest. Confirm, or name another (Trigger.dev, or a Redis queue on your own server).
10. **Hosting and accounts.** Which Vercel, Neon (or Supabase), Paystack, Termii, PostHog and Sentry accounts should be used? Keys go in environment variables only.
