# Questions for the founder

Open questions. The build continues on the stated assumption until answered.

1. **Mascot name spelling.** The spec and build prompts say "Foh". The prototype's code comments say "Fo" in one place. Assumption: Foh everywhere.
2. **Goal screen.** The prototype's goal screen lists 8 goals (3 business, 5 work). Spec section 4 says two cards (Business, Career) with a Career waitlist. Assumption: keep the prototype's goal list; work goals lead to a Career waitlist form for now.
3. **Business data cards.** The prototype has 7 cards (price list, photos, sales, customers, staff, expenses and receipts, policies). The spec lists "business info, documents" in place of receipts and policies. Assumption: follow the prototype.
4. **When sign-up happens.** Spec section 3 lists sign-up after the preview; the prototype asks for sign-up right after the Check-up ("Your Business Map is ready. Where should we save it?"), then the twin intro, then the Map. The acceptance check "sees their own business name on the Map" needs the name before the Map. Assumption: follow the prototype (sign-up after the Check-up). The Check-up itself stays anonymous until then.
5. **Answered 12 December 2026:** sign-in is Supabase Auth (email and password, Google), as in the founder's other apps; no SMS. Google needs a Google OAuth client id entered in Supabase (Authentication > Providers > Google).
7. **Answered 5 December 2026:** all 12 agents scripted; live only for customer reply (`wa`) and sales (`sb`), behind flags. No AI key yet: the product must work fully without one.
8. **Creative tier provider.** Live Studio needs an image and video generation provider that can reliably show African people. Which provider should we use, and what is the budget per image and per video? Until decided, Studio uses designed post tiles (no cost).
9. **Job runner.** D14 proposes Inngest. Confirm, or name another (Trigger.dev, or a Redis queue on your own server).
11. **Answered 5 December 2026 ("best possible experience"):** a run the learner starts by hand cuts short the unwatched rest of their own earlier hand-started run; runs started together and triggered runs still queue. Original question: The phone is one real-time timeline per business. If a learner starts a new task without watching the last one, the new run waits until the earlier run's phone time is used up (the builder shows "Your phone is busy" with a countdown). Option: let a run the learner starts by hand cut short the unwatched rest of their own earlier hand-started run, while agents started by triggers (later) still queue. Which do you prefer?
10. **Hosting and accounts.** Which Vercel, Supabase, Paystack, PostHog and Sentry accounts should be used? Keys go in environment variables only.
