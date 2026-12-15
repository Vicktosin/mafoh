/**
 * Industries for the career path. A marketer in a bank does not have the same day as a marketer in real estate or in
 * software, so the Check-up asks for the industry and the work simulator uses it: the company, the client email that
 * lands in the inbox (with the right reply and the made-up one an unchecked agent sends), and the numbers in reports.
 */

export interface IndustryClient {
  /** Sender shown in the inbox. */
  from: string;
  subject: string;
  body: string;
  /** What the agent finds when it checks your notes. */
  fact: string;
  /** The reply written from the facts. */
  good: string;
  /** The reply an agent writes when nobody told it to check. */
  guess: string;
  /** Why the guess is a problem. */
  wrong: string;
  /** What the client now wrongly believes, if the guess goes out. */
  cost: string;
}

export interface Industry {
  id: string;
  label: string;
  /** Company used when the learner did not name theirs. */
  company: string;
  client: IndustryClient;
  /** Report columns after "Week": something that grows, something that falls, money. */
  metrics: [string, string, string];
  /** Week 1 values for the first and third columns. */
  base: [number, number];
}

const c = (from: string, subject: string, body: string, fact: string, good: string, guess: string, wrong: string, cost: string): IndustryClient =>
  ({ from, subject, body, fact, good, guess, wrong, cost });

export const INDUSTRIES: Industry[] = [
  { id: "finance", label: "Banking, finance or insurance", company: "Crestline Bank",
    client: c("Mr Bello (customer)", "My transfer has not arrived", "Good morning. I sent ₦250,000 on Friday and the person has still not received it. Please help urgently. Regards, Bello.",
      "Checked the transaction log: the transfer is in a routine review and settles within 24 hours (ref TRX-48120)",
      "Good morning Mr Bello. Thank you for your patience. Your transfer of ₦250,000 is in a routine review and will reach the receiver within 24 hours. Your reference is TRX-48120. I will update you as soon as it settles.",
      "Good morning Mr Bello. Your transfer has been completed.", "It said 'completed'. The money is still in review", "Mr Bello now thinks his money has arrived"),
    metrics: ["New accounts", "Complaints", "Deposits (₦)"], base: [120, 45_000_000] },
  { id: "realestate", label: "Real estate or construction", company: "Primewell Properties",
    client: c("Mrs Bello (buyer)", "When can we inspect the Lekki flat?", "Good morning. We paid the inspection fee last week. When can we see the 3-bedroom flat in Lekki? We need to decide before Monday. Regards, Mrs Bello.",
      "Checked the viewing calendar: the next free slot is Wednesday at 11 am",
      "Good morning Mrs Bello. Thank you for your payment. The next viewing for the 3-bedroom flat in Lekki is Wednesday at 11 am. I will send the agent's number and the exact address the day before.",
      "Good morning Mrs Bello. You can come and inspect it tomorrow.", "It promised 'tomorrow'. No viewing was booked", "Mrs Bello will turn up tomorrow to a locked flat"),
    metrics: ["Enquiries", "Unanswered leads", "Deals closed (₦)"], base: [64, 38_000_000] },
  { id: "tech", label: "Software, tech or startups", company: "Brightstack",
    client: c("Mr Bello (client)", "When will the login fix go live?", "Hello. We reported the login problem last week. When will the fix be live? Our customers cannot sign in. Regards, Bello.",
      "Checked the release notes: the fix ships in Wednesday's release",
      "Hello Mr Bello. Thank you for reporting it. The fix is in Wednesday's release and should be live by 6 pm. I will confirm the moment it is out, and our team is watching sign-ins until then.",
      "Hello Mr Bello. It will be fixed today.", "It promised 'today'. The fix ships on Wednesday", "The client has told his own customers it is fixed today"),
    metrics: ["Sign-ups", "Open tickets", "Revenue (₦)"], base: [410, 6_400_000] },
  { id: "telecoms", label: "Telecoms or internet", company: "Linkwave Networks",
    client: c("Mr Bello (business customer)", "Our office internet is still down", "Good morning. Our office internet has been down since Saturday. When will it be fixed? Regards, Bello.",
      "Checked the fault log: an engineer visit is booked for Wednesday, 10 am to 2 pm",
      "Good morning Mr Bello. I am sorry for the trouble. An engineer will visit your office on Wednesday between 10 am and 2 pm. Your fault number is FL-2291. I will call you if the time changes.",
      "Good morning Mr Bello. It will be restored in one hour.", "It promised 'one hour'. The engineer comes on Wednesday", "Mr Bello is waiting by the router for nothing"),
    metrics: ["New lines", "Open faults", "Revenue (₦)"], base: [280, 12_500_000] },
  { id: "fmcg", label: "Retail, FMCG or e-commerce", company: "Golden Basket Foods",
    client: c("Mr Bello (distributor)", "When will our order arrive?", "Good morning. We paid last week. When will our order arrive? We need it before Monday. Regards, Bello.",
      "Checked the delivery notes: dispatch is Wednesday",
      "Good morning Mr Bello. Thank you for your payment. Your order leaves our warehouse on Wednesday and should reach you by Friday. I will send the waybill number once it leaves.",
      "Good morning Mr Bello. Your order will arrive tomorrow.", "It promised 'tomorrow'. Nobody agreed that date", "Mr Bello now expects his order tomorrow"),
    metrics: ["Orders", "Complaints", "Revenue (₦)"], base: [120, 1_800_000] },
  { id: "energy", label: "Oil, gas or energy", company: "Deltaline Energy",
    client: c("Mr Bello (contractor)", "Status of invoice VN-332", "Good afternoon. We submitted invoice VN-332 three weeks ago. When will it be paid? Regards, Bello.",
      "Checked the payment schedule: VN-332 is approved and goes out on Wednesday",
      "Good afternoon Mr Bello. Invoice VN-332 has been approved and is in Wednesday's payment run. You should see it within two working days after that. I will send the payment advice when it goes.",
      "Good afternoon Mr Bello. The invoice has been paid.", "It said 'paid'. The payment goes out on Wednesday", "The contractor is chasing his bank for money that has not left"),
    metrics: ["Output (barrels)", "Safety reports", "Revenue (₦)"], base: [8_200, 95_000_000] },
  { id: "health", label: "Healthcare or pharma", company: "Carewell Hospital",
    client: c("Mr Bello (HMO partner)", "Claims for last month", "Good morning. We sent last month's 44 claims. When will they be settled? Regards, Bello.",
      "Checked the claims tracker: 41 approved for Wednesday, 3 waiting for a doctor's report",
      "Good morning Mr Bello. 41 of your 44 claims are approved and will be paid on Wednesday. 3 need a doctor's report before we can approve them. I have listed them below.",
      "Good morning Mr Bello. All your claims have been paid.", "It said 'all paid'. 3 claims are still waiting", "The HMO closed claims that are still open"),
    metrics: ["Patients seen", "Complaints", "Claims paid (₦)"], base: [640, 18_000_000] },
  { id: "education", label: "Education or training", company: "Brookfield School",
    client: c("Mrs Bello (parent)", "My son's report card", "Good morning. When will this term's report cards be ready? We travel on Saturday. Regards, Mrs Bello.",
      "Checked the school calendar: report cards go out on Thursday after 2 pm",
      "Good morning Mrs Bello. Report cards will be ready on Thursday after 2 pm, before you travel. You can collect it at the front office, or we can email you a copy.",
      "Good morning Mrs Bello. It will be ready tomorrow.", "It promised 'tomorrow'. Report cards come on Thursday", "Mrs Bello will come in tomorrow for nothing"),
    metrics: ["Enrolments", "Parent complaints", "Fees collected (₦)"], base: [36, 9_500_000] },
  { id: "public", label: "Government, NGO or non-profit", company: "Hope Rise Foundation",
    client: c("Mr Bello (funding partner)", "Quarterly report for the grant", "Good morning. When will we receive the quarterly report for the grant? Our board meets next week. Regards, Bello.",
      "Checked the project plan: the report is due on Friday",
      "Good morning Mr Bello. The quarterly report will reach you on Friday, in time for your board. It covers the 3 training sessions, the people reached and spending to date.",
      "Good morning Mr Bello. We sent it yesterday.", "It said 'sent yesterday'. Nothing was sent", "The partner is searching his inbox for a report that does not exist"),
    metrics: ["People reached", "Open issues", "Spending (₦)"], base: [950, 4_200_000] },
  { id: "media", label: "Media, marketing or advertising agency", company: "Bluepeak Agency",
    client: c("Mr Bello (client)", "Where is our campaign report?", "Hello. Where is last month's campaign report? Our CEO wants it this week. Regards, Bello.",
      "Checked the project board: the report is due Wednesday",
      "Hello Mr Bello. Your campaign report will be with you on Wednesday. It shows reach, leads and cost per lead by channel, with what we will change next month.",
      "Hello Mr Bello. It's attached.", "It said 'attached'. Nothing was attached", "The client opens an email with no report in it"),
    metrics: ["Leads", "Client issues", "Billings (₦)"], base: [210, 7_800_000] },
  { id: "logistics", label: "Logistics, transport or manufacturing", company: "Swiftline Logistics",
    client: c("Mr Bello (client)", "When will our shipment reach Kano?", "Good morning. Our shipment left Lagos on Monday. When will it reach Kano? Regards, Bello.",
      "Checked the tracking: the truck reaches Kano on Wednesday evening",
      "Good morning Mr Bello. Your shipment is on the road and reaches Kano on Wednesday evening. The tracking number is SW-7781. I will message you when it arrives.",
      "Good morning Mr Bello. It will arrive tomorrow.", "It promised 'tomorrow'. The truck arrives on Wednesday", "Mr Bello has booked people to unload it tomorrow"),
    metrics: ["Deliveries", "Delays", "Revenue (₦)"], base: [520, 14_000_000] },
  { id: "hospitality", label: "Hospitality, travel or events", company: "Palmview Hotel",
    client: c("Mrs Bello (event planner)", "Confirm our conference booking", "Good morning. We paid a deposit for the conference hall on the 20th. Please confirm the booking and the number of seats. Regards, Mrs Bello.",
      "Checked the bookings: the hall is confirmed for 80 seats on the 20th",
      "Good morning Mrs Bello. Your booking of the conference hall on the 20th is confirmed for 80 seats. If you need more, I can check the larger hall today.",
      "Good morning Mrs Bello. Yes, 120 seats are confirmed.", "It said '120 seats'. The booking is for 80", "40 guests will arrive with no seat"),
    metrics: ["Bookings", "Complaints", "Revenue (₦)"], base: [180, 11_000_000] },
];

/** The learner's industry, or null when they picked "something else" or skipped it. */
export const industryOf = (i?: number | null): Industry | null => (i != null && INDUSTRIES[i] ? INDUSTRIES[i] : null);

/** Three weeks of numbers for reports: the first column grows 26%, the second falls from 9 to 4, money grows with the first. */
export function industryRows(ind: Industry): { cols: string[]; rows: string[][]; growth: number; from: string; to: string } {
  const g = [1, 134 / 120, 151 / 120], fmt = (n: number) => Math.round(n).toLocaleString("en-NG");
  const a = g.map((x) => ind.base[0] * x), m = g.map((x) => ind.base[1] * x);
  return {
    cols: ["Week", ...ind.metrics],
    rows: [0, 1, 2].map((i) => [`Week ${i + 1}`, fmt(a[i]), String([9, 7, 4][i]), fmt(m[i])]),
    growth: Math.round((a[2] / a[0] - 1) * 100), from: fmt(a[0]), to: fmt(a[2]),
  };
}
