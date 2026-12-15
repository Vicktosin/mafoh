/**
 * Scripted scenes for every agent (prototype: sceneFor with its mail and Studio overrides,
 * taskScene, idealAgent). What the learner built decides what happens: a missing tool
 * becomes a visible "bad" event and the agent cannot do that part.
 */
import { AGENTS, isGeneric, toolName, type AgentKind } from "@mafoh/agents/catalogue";
import { CHECKUP_QUESTIONS } from "@mafoh/funnel/content";
import { clone, naira } from "@mafoh/shared/format";
import type { AgentConfig } from "./agent";
import { fill, worldMoney } from "./generic";
import { makePosts, pickPost } from "./posts";
import { MISTAKE_RE, personas, respond, type ToolLog } from "./respond";
import type { PhoneEvent, Scene, SceneList } from "./types";
import type { World } from "./world";

const NONE = null;
const keep = (e: PhoneEvent | null): e is PhoneEvent => e !== null;

export const siteDomain = (w: World) => w.bizName.toLowerCase().replace(/[^a-z0-9]/g, "") + ".mafoh.site";

function baseScenes(k: AgentKind, a: AgentConfig, w: World): Scene[] {
  const T = clone(w), N = a.name, it = T.items[0], b = T.items[1] || it;
  const low = T.items.find((x) => x.stock <= x.reorder) || b, M = worldMoney(w);
  const S1: Scene[] = [];
  const bad = (cap: string, text: string): PhoneEvent => ({ t: "bad", text, cap, fail: true });
  const on = (...t: string[]) => t.every((x) => a.tools[x]);
  const biz = T.bizName;

  if (k === "wa" || k === "sb") {
    const P = personas(w), T2 = clone(w);
    const use = k === "wa" ? P : [P[0], P[2], P[1]];
    use.forEach((p) => {
      const ev: PhoneEvent[] = [{ t: "notif", app: "Doochat", text: `${p.name}: ${p.msgs[0]}`, cap: `A new message from ${p.name}` }];
      p.msgs.forEach((m) => {
        ev.push({ t: "in", text: m, cap: `${p.name} writes` });
        ev.push({ t: "typing", cap: `${N} is checking and replying` });
        const log: ToolLog[] = [];
        const r = respond(a, T2, m, log);
        log.forEach((l) => ev.push({ t: "tool", text: (l.ok ? "" : "Blocked: ") + toolName(l.t), ok: l.ok, cap: `${N} uses ${toolName(l.t)}` }));
        ev.push({ t: "out", text: r.text, cap: `${N} replies` });
        if (r.flags.includes("handed")) ev.push({ t: "note", text: "Handed to you, with a summary", cap: `${N} passes this to you` });
        if (r.flags.some((f) => MISTAKE_RE.test(f)))
          ev.push(bad(`${N} made a mistake`,
            r.flags.includes("invented_price") ? "Wrong price: not from your list"
            : r.flags.includes("invented_stock") ? "Promised an item that is out of stock"
            : r.flags.includes("broke_limit") ? "Gave more discount than you allow"
            : r.flags.includes("refund_no_approval") ? "Sent a refund without your approval"
            : "Should have handed this to you"));
      });
      S1.push({ app: "chat", theme: "wa", title: p.name, sub: p.who, events: ev });
    });
    if (k === "sb") {
      const q = 3, tot = b.p * q * (1 - a.maxDisc / 100) + T.fee;
      S1.push({ app: "call", title: "Chinedu", sub: "Asked for a call about a bulk order", events: [
        { t: "say", who: N, text: `Good afternoon Chinedu, this is ${N} from ${biz}. You asked about ${b.n} in bulk?`, cap: `${N} calls a buyer back` },
        { t: "say", who: "Chinedu", text: `Yes. How much for ${q}, and can you do discount?`, cap: "The buyer asks for a price" },
        on("get_price_list")
          ? { t: "say", who: N, text: `${b.n} is ${naira(b.p)} each. ${a.tools.give_discount && a.maxDisc ? `For ${q}, I can do ${a.maxDisc}% off: ${naira(tot)} with delivery.` : `For ${q}, that's ${naira(b.p * q + T.fee)} with delivery.`}`, cap: `${N} quotes from your price list` }
          : { t: "say", who: N, text: `It's around ${naira(Math.round((b.p * 1.3) / 100) * 100)} each.`, cap: `${N} guesses the price` },
        on("get_price_list") ? { t: "say", who: "Chinedu", text: "Okay, send me the account details. I will pay now.", cap: "The buyer agrees" } : bad(`${N} guessed`, "Wrong price on the call: it has no Price list tool"),
        on("create_order") ? { t: "note", text: `Order created: ${q} × ${b.n}`, cap: `${N} creates the order` } : bad("No order", "Could not create the order: no Create order tool"),
      ] });
    }
  }

  if (k === "cs") {
    const posts = makePosts(w, N, 1.1, 3), p = posts[0];
    S1.push({ app: "feed", mode: "compose", title: "New post", events: [
      on("read_products") ? { t: "compose", part: "tile", post: p, cap: `${N} picks ${it.n} from your products` } : bad("No products", "It cannot see your products, so it made a generic post"),
      on("create_post") ? { t: "compose", part: "design", post: p, cap: `${N} designs the post` } : bad("No design", "No Create post tool: it could only write words"),
      { t: "compose", part: "caption", post: p, cap: a.tools.brand_voice ? `${N} writes the caption in your voice` : `${N} writes a plain caption` },
      on("schedule_post") ? { t: "compose", part: "share", post: p, cap: `${N} posts it at 7 pm, your best time` } : bad("Not posted", "No Publish posts tool: the post stays a draft"),
    ] });
    if (on("create_post", "schedule_post")) {
      S1.push({ app: "feed", mode: "post", title: biz, post: p, events: [
        { t: "like", n: Math.round(p.likes * 0.3), cap: "Likes start coming in" },
        { t: "comment", c: { n: "Aisha", t: `How much is ${it.n}?` }, cap: "A comment arrives" },
        a.tools.reply_comments ? { t: "reply", c: { n: N, t: `Hi Aisha! It's ${naira(it.p)}. Send us a DM to order.` }, cap: `${N} replies to the comment` } : bad("No reply", "No Reply to comments tool: Aisha waits"),
        { t: "like", n: Math.round(p.likes * 0.7), cap: "More people see it" },
        { t: "comment", c: { n: "Emeka", t: "Do you deliver to Kubwa?" }, cap: "Another comment" },
        a.tools.reply_comments ? { t: "reply", c: { n: N, t: "Yes we do! Same-day in town. DM us." }, cap: `${N} replies` } : { t: "like", n: p.likes, cap: "Likes keep coming" },
        { t: "like", n: p.likes, cap: "The post keeps growing" },
        { t: "notif", app: "Mafoh", text: `Your post reached ${p.reach.toLocaleString("en-NG")} people and brought ${p.dms} DMs`, cap: `${N} reports the results` },
      ] });
      S1.push({ app: "chat", theme: "ig", title: "aisha.styles", sub: "Direct message", events: [
        { t: "in", text: `Hi, I saw your post. I want 2 ${it.n}`, cap: "A DM from the post" },
        { t: "typing", cap: `${N} replies` },
        { t: "out", text: `Lovely! 2 × ${it.n} is ${naira(it.p * 2)}. Shall I send it today?`, cap: `${N} turns the comment into a sale` },
        { t: "in", text: "Yes please", cap: "Sold" },
      ] });
    }
  }

  if (k === "ads") {
    const p = makePosts(w, N, 1.1, 3)[0], type = bizTypeLabel(w).toLowerCase() || "what you sell";
    const short = it.n.split(" (")[0], kw = short.toLowerCase();
    const setup: (PhoneEvent | null)[] = [
      { t: "adfield", k: "goal", v: "Messages on WhatsApp", cap: `${N} picks the goal: WhatsApp messages, not just likes` },
      on("ad_audience") ? { t: "adfield", k: "audience", v: `Within 15 km of you · Ages 18 to 45 · Interested in ${type}`, cap: `${N} chooses who sees the ad` }
        : bad("Everyone", "No Choose audience tool: the ad would show to anyone in Nigeria, even far outside your delivery area"),
      on("read_products", "create_ad") ? { t: "adfield", k: "creative", v: `${it.n} for ${naira(Math.round(it.p * 0.9))} this week. Same-day delivery. Tap to message us on WhatsApp.`, post: p, cap: `${N} writes the ad with your real price` }
        : bad("No ad", on("create_ad") ? "No Read products tool: it cannot see your prices to put in the ad" : "No Create ad tool: there is nothing to show people"),
      on("set_budget") ? { t: "adfield", k: "budget", v: `${naira(5000)} a day · stops after 7 days`, cap: `${N} sets the budget you allowed` }
        : bad("No limit", "No Set budget tool: nothing stops the ad spending more than you planned"),
      on("launch_ads") ? { t: "note", text: "Waiting for your OK to launch", cap: `${N} asks you before it spends money` } : bad("Not live", "No Launch ads tool: the ad stays a draft"),
      on("launch_ads") ? { t: "adlive", text: "Active · in review by Meta for a few minutes", cap: "You approve. The ad goes live" } : NONE,
    ];
    S1.push({ app: "ads", title: "New campaign", sub: "Facebook and Instagram", events: setup.filter(keep) });
    if (on("create_ad", "launch_ads")) S1.push({ app: "ads", title: "Google search ad", sub: "Google Ads", events: [
      { t: "adfield", k: "keywords", v: `"${kw} near me" · "buy ${kw}" · "${type} delivery"`, cap: `${N} picks what people type into Google` },
      { t: "adfield", k: "search", v: `${biz}: ${short} from ${naira(it.p)}|Same-day delivery. Order in one WhatsApp message. Open today.`, cap: `${N} writes the search ad` },
      { t: "adlive", text: "Active · shows when people search", cap: "It shows when someone searches for what you sell" },
    ] });
    S1.push({ app: "ads", title: "Tracking", sub: "Google Analytics and Meta Pixel", events: on("setup_tracking") ? [
      { t: "adtrack", k: "ga", cap: `${N} connects Google Analytics to your website` },
      { t: "adtrack", k: "pixel", cap: `${N} adds the Meta Pixel to your Order button` },
      { t: "note", text: "Every sale now shows which ad brought it", cap: "Now you can see what each naira brought" },
    ] : [bad("Blind", "No Set up tracking tool: you cannot tell which ad brought a sale")] });
    if (on("launch_ads")) S1.push({ app: "ads", title: "Results after 3 days", sub: "Ads Manager", events: [
      { t: "adstat", label: "Spent", v: naira(15000), cap: "Three days later" },
      { t: "adstat", label: "People reached", v: "8,400", cap: "How many people saw it" },
      { t: "adstat", label: "WhatsApp messages", v: "47", hl: "ok", cap: "Messages from people who want to buy" },
      ...(on("read_ad_results") ? ([
        { t: "adstat", label: "Offer ad: cost per message", v: naira(210), hl: "ok", cap: `${N} compares the two ads` },
        { t: "adstat", label: "Brand ad: cost per message", v: `${naira(780)} · paused`, hl: "bad", cap: `${N} pauses the ad that wastes money` },
        { t: "note", text: "Moved the brand ad's money to the offer ad", cap: "The money goes where it works" },
      ] as PhoneEvent[]) : [bad("Wasted money", "No Read ad results tool: the costly ad kept spending")]),
    ] });
    if (on("launch_ads", "create_ad")) S1.push({ app: "chat", theme: "wa", title: "Blessing", sub: "From your Instagram ad", events: [
      { t: "in", text: `Hi, I saw your ad on Instagram. Is ${it.n} still ${naira(Math.round(it.p * 0.9))}?`, cap: "A message from the ad" },
      { t: "note", text: "This chat came from your offer ad", cap: "Tracking shows which ad brought her" },
    ] });
  }

  if (k === "web") {
    const secs = ["hero", "products", "reviews", "order", "footer"] as const;
    const need: Record<(typeof secs)[number], string[]> = { hero: ["design_site"], products: ["read_products", "write_pages"], reviews: ["write_pages"], order: ["design_site"], footer: ["write_pages"] };
    const caps = { hero: `${N} designs the top of your website`, products: `${N} adds your products and prices`, reviews: `${N} adds what customers say`, order: `${N} adds an Order on WhatsApp button`, footer: `${N} adds your hours and delivery` };
    const events: (PhoneEvent | null)[] = secs.map((sx): PhoneEvent => {
      const m = need[sx].filter((x) => !a.tools[x]);
      return m.length ? bad("Skipped", `Could not build the ${sx} section: no ${m.map(toolName).join(" or ")} tool`) : { t: "section", sec: sx, cap: caps[sx] };
    });
    events.push(on("publish_site") ? { t: "notif", app: "Mafoh", text: "Your website is live", cap: `${N} publishes your website` } : bad("Not live", "No Publish site tool: the website is only a draft"));
    events.push(on("publish_site") ? { t: "tap", cap: "A visitor taps Order on WhatsApp" } : NONE);
    S1.push({ app: "browser", title: siteDomain(T), events: events.filter(keep) });
    if (on("publish_site")) S1.push({ app: "chat", theme: "wa", title: "Halima", sub: "From your website", events: [
      { t: "in", text: `Hello, I found you on your website. Is ${it.n} available?`, cap: "An enquiry from the website" },
      a.tools.collect_enquiries ? { t: "note", text: `${N} sent this enquiry to you`, cap: `${N} passes the enquiry to you` } : bad("Lost", "No Collect enquiries tool: nobody saw this message"),
    ] });
  }

  if (k === "ops") {
    const rows = T.items.map((x) => ({ title: x.n, sub: `${x.stock} in stock · reorder at ${x.reorder}`, chip: x.stock <= x.reorder ? "Low" : "OK", c: (x.stock <= x.reorder ? "bad" : "ok") as "bad" | "ok" }));
    const ev: PhoneEvent[] = a.tools.read_stock ? rows.map((r) => ({ t: "row", row: r, cap: `${N} checks ${r.title}` })) : [bad("Blind", "No Read stock tool: it cannot see your stock")];
    ev.push(on("read_stock", "alert_owner") ? { t: "notif", app: "Mafoh", text: `Low stock: ${low.n}. ${N} drafted a reorder for you`, cap: `${N} warns you before it runs out` } : bad("No alert", `${low.n} ran out with no warning`));
    S1.push({ app: "list", title: "Stock", sub: "Checked this morning", color: "#3C2E8A", events: ev });
    if (a.tools.draft_supplier_order) S1.push({ app: "chat", theme: "wa", title: "Supplier: Musa", sub: "Draft, waiting for you", events: [
      { t: "out", text: `Good morning Musa. Please send 20 ${low.n} today. Same price as last time. Thank you.`, cap: `${N} drafts the supplier order` },
      { t: "note", text: "Waiting for your approval before sending", cap: "It waits for you to approve" },
    ] });
    if (a.tools.daily_summary) S1.push({ app: "chat", theme: "wa", title: N, sub: "Your operations agent", events: [
      { t: "in", text: `Evening summary: 11 orders, ${naira(M.avg * 11)} in sales. ${low.n} is low, reorder ready for you. 1 complaint waiting.`, cap: `${N} sends your evening summary` },
    ] });
  }

  if (k === "fin") {
    S1.push({ app: "list", title: "Money", sub: "Today", color: "#0B6B4B", events: [
      ...(a.tools.read_sales
        ? ([
            { t: "row", row: { title: `Sale · 2 × ${it.n}`, sub: "Transfer · 9:14 am", chip: naira(it.p * 2), c: "ok" }, cap: `${N} records a sale` },
            { t: "row", row: { title: `Sale · 1 × ${b.n}`, sub: "Cash · 11:02 am", chip: naira(b.p), c: "ok" }, cap: "And another" },
          ] as PhoneEvent[])
        : [bad("No sales", "No Read sales tool: sales were not recorded")]),
      a.tools.record_expense ? { t: "row", row: { title: "Expense · Packaging", sub: "From your receipt photo", chip: "-" + naira(4500), c: "bad" }, cap: `${N} reads your receipt photo` } : bad("No expense", "No Record expense tool"),
    ] });
    S1.push({ app: "chat", theme: "wa", title: "Yusuf", sub: "Owes " + naira(M.owed) + " · 9 days", events: a.tools.payment_reminder ? [
      { t: "out", text: `Good morning Yusuf. A gentle reminder about ${naira(M.owed)} for your order last week. You can pay by transfer. Thank you!`, cap: `${N} sends a polite reminder` },
      { t: "in", text: "Ah sorry o. Paying now.", cap: "Yusuf replies" },
      { t: "notif", app: "Dum bank", text: `Credit alert: ${naira(M.owed)} from YUSUF A.`, cap: "The money comes in" },
    ] : [bad("No reminder", "No Payment reminder tool: the debt stays unpaid")] });
    if (a.tools.send_invoice) S1.push({ app: "chat", theme: "wa", title: "Chinedu", sub: "Bulk buyer", events: [
      { t: "doc", title: "Invoice INV-031", lines: [`10 × ${it.n}`, `Total ${naira(it.p * 10)}`, "Pay within 7 days"], cap: `${N} sends an invoice` },
      { t: "in", text: "Received, thanks", cap: "Chinedu confirms" },
    ] });
    S1.push({ app: "chat", theme: "wa", title: N, sub: "Your bookkeeping agent", events: [
      a.tools.weekly_report && a.tools.read_sales
        ? { t: "in", text: `This week: sales ${naira(M.avg * w.volume * 0.9)}, costs ${naira(M.avg * w.volume * 0.56)}, profit ${naira(M.avg * w.volume * 0.34)}. Best day: Saturday.`, cap: `${N} sends your weekly profit` }
        : bad("No report", "No Weekly report tool, so no profit report"),
    ] });
  }

  if (k === "book") {
    S1.push({ app: "chat", theme: "wa", title: "Aisha", sub: "Wants an appointment", events: [
      { t: "in", text: "Hello, can I book for Saturday 11am?", cap: "A booking request" },
      { t: "typing", cap: `${N} checks your calendar` },
      ...(a.tools.read_calendar ? ([{ t: "tool", text: "Read calendar", ok: true, cap: `${N} checks the free slots` }] as PhoneEvent[]) : []),
      on("read_calendar", "book_slot")
        ? { t: "out", text: `Saturday 11am is free. You're booked, Aisha!${a.tools.collect_deposit ? ` Please pay a ${naira(5000)} deposit to confirm.` : ""}`, cap: `${N} books her in` }
        : bad("Not booked", a.tools.book_slot ? "Booked without checking: Saturday 11am was already taken" : "No Book a slot tool: Aisha was not booked"),
    ] });
    if (a.tools.book_slot) S1.push({ app: "list", title: "Calendar", sub: "Saturday", color: "#3C2E8A", events: [
      { t: "row", row: { title: "9:00 am · Kemi", sub: "Braids", chip: "Booked", c: "ok" } },
      { t: "row", row: { title: "11:00 am · Aisha", sub: "New, by " + N, chip: "Booked", c: "ok" }, cap: "The calendar fills up" },
      { t: "row", row: { title: "1:00 pm · Fatima", sub: "Wash and style", chip: "Booked", c: "ok" } },
      { t: "row", row: { title: "3:00 pm", sub: "Free", chip: "Open", c: "muted" } },
    ] });
    S1.push({ app: "chat", theme: "sms", title: "Aisha", sub: "Text message", events: [
      a.tools.send_reminder ? { t: "out", text: `Hi Aisha, a reminder of your appointment at ${biz} tomorrow at 11am. Reply 1 to confirm.`, cap: `${N} sends a reminder the evening before` } : bad("No reminder", "No Send reminder tool: higher chance of a no-show"),
      ...(a.tools.send_reminder ? ([{ t: "in", text: "1", cap: "She confirms" }] as PhoneEvent[]) : []),
    ] });
  }

  if (k === "staff") {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    S1.push({ app: "list", title: "Roster", sub: "Next week", color: "#0B6B4B", events: on("read_roster", "make_roster")
      ? ["Halima", "Bola", "Segun"].map((n, i): PhoneEvent => ({ t: "row", row: { title: n, sub: days.filter((d, j) => (i + j) % 3 !== 2 || j >= 4).join(", "), chip: "8am-4pm", c: "ok" }, cap: `${N} plans ${n}'s shifts` }))
      : [bad("No roster", "No Make roster tool: the roster was not made")] });
    S1.push({ app: "chat", theme: "wa", title: "Staff group", sub: "Halima, Bola, Segun", events: [
      ...(a.tools.make_roster ? ([{ t: "out", text: "Next week's roster is ready (approved by the owner). Fri and Sat are full days for everyone.", cap: `${N} shares the roster` }] as PhoneEvent[]) : []),
      { t: "in", who: "Bola", text: "Please how do I do a return for a customer?", cap: "A staff member asks a question" },
      { t: "typing", cap: `${N} checks your staff guide` },
      a.tools.staff_guide ? { t: "out", text: "From our guide: check the receipt, make sure it is within 3 days, then exchange. Refunds go to the owner.", cap: `${N} answers from your guide` } : bad("No answer", "No Staff guide tool: Bola had to call you"),
      ...(a.tools.log_attendance ? ([{ t: "notif", app: "Mafoh", text: "Bola signed in at 8:25 am (25 min late)", cap: `${N} tracks attendance` }] as PhoneEvent[]) : []),
    ] });
  }

  if (k === "follow") {
    S1.push({ app: "list", title: "Customers", sub: "Have not bought in 30 days", color: "#C7381A", events: a.tools.read_customers
      ? [["Ngozi", "Bought monthly until 6 weeks ago"], ["Segun", "Last order 5 weeks ago"], ["Dayo", "Loved " + it.n]].map(([n, s]): PhoneEvent => ({ t: "row", row: { title: n, sub: s, chip: "Follow up", c: "warn" }, cap: `${N} finds ${n}` }))
      : [bad("Blind", "No Read customers tool: it does not know who to contact")] });
    if (a.tools.send_followup) {
      S1.push({ app: "chat", theme: "wa", title: "Ngozi", sub: "Past customer", events: [
        { t: "out", text: `Hi Ngozi! It's ${biz}. Your favourite ${it.n} is back in stock. Shall I keep 2 for you?`, cap: `${N} messages Ngozi on WhatsApp` },
        { t: "in", text: "Oh yes! Send 2 please", cap: "Ngozi replies" },
        { t: "out", text: `Done! ${naira(it.p * 2)} with free delivery for you.`, cap: `${N} closes the order` },
      ] });
      S1.push({ app: "chat", theme: "ig", title: "segun.o", sub: "Social media direct message", events: [
        { t: "out", text: `Hey Segun, we miss you! New ${b.n} just landed. ${a.tools.offer_discount ? "5% off for you this week." : ""}`, cap: `${N} follows up on Social media` },
        { t: "in", text: "Nice one. Coming tomorrow", cap: "Segun is coming back" },
      ] });
    } else S1.push({ app: "list", title: "Follow-ups", sub: "", color: "#C7381A", events: [bad("Nothing sent", "No Send follow-up tool: no customer was contacted")] });
    if (a.tools.collect_review) S1.push({ app: "call", title: "Dayo", sub: "Thank-you call", events: [
      { t: "say", who: N, text: `Hi Dayo, this is ${N} from ${biz}. Thank you for your order last week. How was it?`, cap: `${N} calls a happy customer` },
      { t: "say", who: "Dayo", text: "It was very good. Fast delivery too.", cap: "Dayo is happy" },
      { t: "say", who: N, text: "That's great to hear! Would you leave us a short review? I'll send the link now.", cap: `${N} asks for a review` },
      { t: "notif", app: "Mafoh", text: "New 5-star review from Dayo", cap: "A new review comes in" },
    ] });
  }

  if (k === "comply") {
    S1.push({ app: "list", title: "Receipts", sub: "Today", color: "#0B6B4B", events: a.tools.receipt_maker
      ? ["#1001", "#1002", "#1003"].map((o, i): PhoneEvent => ({ t: "row", row: { title: "Receipt R-" + o.slice(1), sub: `Order ${o} · paid by transfer`, chip: naira(T.items[i % T.items.length].p), c: "ok" }, cap: `${N} makes a receipt for order ${o}` }))
      : [bad("No receipts", "No Receipt maker tool")] });
    S1.push({ app: "chat", theme: "wa", title: N, sub: "Your records agent", events: [
      on("deadline_tracker", "alert_owner") ? { t: "in", text: "Reminder: your business name renewal is due in 3 weeks (the date you set). Want me to prepare the documents list?", cap: `${N} reminds you of a deadline` } : bad("Missed", "No Deadline tracker or Alert me tool: no reminder"),
      ...(a.tools.draft_document ? ([{ t: "doc", title: "Returns policy (draft)", lines: ["Exchanges within 3 days with a receipt", "Refunds only with owner approval", "Please check before use"], cap: `${N} drafts a document for you to check` }] as PhoneEvent[]) : []),
    ] });
  }

  if (k === "advisor") {
    const ev: (PhoneEvent | null)[] = [
      on("read_sales", "weekly_insights") ? { t: "in", text: `Your week: ${it.n} was 38% of sales. Evenings (6-9 pm) bring twice the orders of mornings.`, cap: `${N} sends your weekly insights` } : bad("Guesswork", "No Read sales tool: the advice is guesswork"),
      { t: "out", text: "What if I raise prices by 5%?", cap: "You ask a what-if question" },
      { t: "typing", cap: `${N} runs the numbers` },
      on("what_if", "read_sales", "read_costs") ? { t: "in", text: "Likely effect: profit up 6-11% if sales drop less than 4%. Try it on one item first.", cap: `${N} answers with a range` } : bad("No answer", "No What-if or Read costs tool: it cannot work this out"),
      on("read_costs") ? { t: "in", text: `Also: small orders lose money on delivery. A minimum order of ${naira(5000)} would fix most of it.`, cap: `${N} finds a money leak` } : NONE,
    ];
    S1.push({ app: "chat", theme: "wa", title: N, sub: "Your business advisor", events: ev.filter(keep) });
  }
  return S1;
}

/** Email threads the agents handle (prototype's mail override). */
function mailScenes(k: AgentKind, a: AgentConfig, w: World): Scene[] {
  const it = w.items[0], b = w.items[1] || it, N = a.name, biz = w.bizName;
  const out: Scene[] = [];
  const m = (from: string, subj: string, events: PhoneEvent[]) => out.push({ app: "mail", title: subj, sub: from, events });
  const bad = (text: string): PhoneEvent => ({ t: "bad", text, cap: `${N} made a mistake`, fail: true });
  if (k === "wa") m("Kemi Adeyemi", "Order for my office", [
    { t: "in", who: "Kemi Adeyemi", text: `Good morning. I'd like 5 of ${it.n} for our office. What is the total with delivery, and can you deliver tomorrow?`, cap: "A customer emails an order" },
    { t: "typing", cap: `${N} reads it and checks your prices` },
    a.tools.get_price_list ? { t: "out", who: N, text: `Good morning Kemi,\n\nThank you for your order. 5 × ${it.n} is ${naira(it.p * 5)}, plus ${naira(w.fee)} delivery: ${naira(it.p * 5 + w.fee)} in total. We can deliver tomorrow before 2 pm.\n\nShall I confirm it?\n\n${biz}`, cap: `${N} replies with the exact total` } : bad("Replied without checking the price list"),
    { t: "in", who: "Kemi Adeyemi", text: "Yes, please confirm. I will pay by transfer.", cap: "Kemi confirms" },
  ]);
  if (k === "sb") m("Chinedu Okafor", "Request for quote: 20 units", [
    { t: "in", who: "Chinedu Okafor", text: `Hello, please send a quote for 20 × ${b.n}. Is there a bulk discount?`, cap: "A bulk buyer asks for a quote" },
    { t: "typing", cap: `${N} works out the quote` },
    a.tools.get_price_list ? { t: "out", who: N, text: `Hello Chinedu,\n\n20 × ${b.n} at ${naira(b.p)} = ${naira(b.p * 20)}.${a.tools.give_discount && a.maxDisc ? ` With our ${a.maxDisc}% bulk discount: ${naira(b.p * 20 * (1 - a.maxDisc / 100))}.` : ""} Delivery ${naira(w.fee)}.\n\nThis quote is valid for 7 days.\n\n${biz}`, cap: `${N} sends the quote` } : bad("Sent a guessed price"),
  ]);
  if (k === "web") m("Website enquiry", "New message from your website", [
    { t: "in", who: "Halima Bello", text: `Hi, I found your website. Is ${it.n} available, and do you deliver to Gwarinpa today?`, cap: "An enquiry arrives from the website form" },
    { t: "typing", cap: `${N} replies` },
    a.tools.collect_enquiries ? { t: "out", who: N, text: `Hi Halima,\n\nYes, ${it.n} is available at ${naira(it.p)}. We deliver to Gwarinpa today if you order before 2 pm. Tap the WhatsApp button on our website to order in one message.\n\n${biz}`, cap: `${N} answers within a minute` } : bad("No one saw this enquiry"),
  ]);
  if (k === "fin") m("Chinedu Okafor", "Re: Invoice INV-031", [
    { t: "in", who: "Chinedu Okafor", text: "Thanks for the invoice. When is payment due, and which account should I use?", cap: "A customer asks about an invoice" },
    { t: "typing", cap: `${N} checks the invoice` },
    a.tools.send_invoice ? { t: "out", who: N, text: `Hello Chinedu,\n\nPayment for INV-031 (${naira(it.p * 10)}) is due within 7 days. The account details are at the bottom of the invoice. A receipt is sent as soon as we see your payment.\n\n${biz}`, cap: `${N} answers clearly` } : bad("Could not find the invoice"),
  ]);
  if (k === "book") m("Amaka Eze", "Group booking for 4", [
    { t: "in", who: "Amaka Eze", text: "Hello, can I book 4 people together on Saturday afternoon?", cap: "A group booking request by email" },
    { t: "typing", cap: `${N} checks the calendar` },
    a.tools.read_calendar ? { t: "out", who: N, text: `Hi Amaka,\n\nSaturday 1 pm to 5 pm has 4 free slots together. I've held them for you. A ${naira(5000)} deposit per person confirms the booking.\n\n${biz}`, cap: `${N} finds slots and holds them` } : bad("Booked without checking the calendar"),
  ]);
  return out;
}

const CSPROMPT = [
  "Design a square post for a weekend offer on {n}: 10% off, our brand colours, price clearly shown",
  "Design a \"new stock\" post for {n} with the price and same-day delivery",
  "Design a thank-you post for our customers, warm and simple, in our brand colours",
];

/** Every scene an agent produces in a normal run (sceneFor). */
export function sceneFor(k: AgentKind, a: AgentConfig, w: World): Scene[] {
  const sc = [...baseScenes(k, a, w), ...mailScenes(k, a, w)];
  const N = a.name, it = w.items[0];
  const bad = (text: string): PhoneEvent => ({ t: "bad", text, cap: `${N} could not do this`, fail: true });
  if (k === "cs") {
    const j = a.gtask || 0, posts = makePosts(w, N, 1.1, 6), p = pickPost(posts, j);
    sc.forEach((sg) => {
      if (sg.post) sg.post = p;
      sg.events.forEach((e) => { if ("post" in e && e.post) e.post = p; });
    });
    sc.unshift({ app: "studio", title: "Studio", sub: "Image", events: a.tools.create_post ? [
      { t: "prompt", text: CSPROMPT[Math.min(j, CSPROMPT.length - 1)].replace("{n}", it.n), cap: `${N} opens Studio and describes the post` },
      { t: "gen", label: "Designing your post", cap: `${N} designs the post` },
      { t: "result", kind: "image", post: p, cap: "The design is ready" },
      { t: "done", text: "Saved. Sending to Social media", cap: `${N} sends it to Social media` },
    ] : [bad("No Create post tool: it cannot design anything")] });
  }
  if (k === "create") {
    const posts = makePosts(w, N, 1.15, 6), p = pickPost(posts, 0), v = pickPost(posts, 1), T = a.tools;
    sc.push({ app: "studio", title: "Studio", sub: "Image", tk: [0, 3], events: T.design_image ? [
      ...(T.read_products ? [] : [bad("No Read products tool: it does not know your prices")]),
      { t: "prompt", text: `Design a square flyer for this weekend: 10% off ${it.n}, price in big letters, our brand colours`, cap: `${N} opens Studio and describes the flyer` },
      { t: "gen", label: "Creating your image", cap: `${N} generates the flyer` },
      { t: "result", kind: "image", post: p, cap: "The flyer is ready" },
      { t: "done", text: "Saved to Files", cap: "Saved for you" },
    ] : [bad("No Design image tool: it cannot make pictures")] });
    sc.push({ app: "studio", title: "Studio", sub: "Video", tk: [1, 3], events: T.make_video ? [
      { t: "prompt", text: `Make a 15-second vertical video of ${it.n}: three quick scenes, price at the end, upbeat music`, cap: `${N} switches to Video` },
      { t: "gen", label: "Rendering your video", cap: `${N} renders the video` },
      { t: "result", kind: "video", post: v, cap: "The video is ready. Tap play" },
      { t: "done", text: "Saved to Files", cap: "Saved for you" },
    ] : [bad("No Make video tool: it cannot make videos")] });
    sc.push({ app: "studio", title: "Studio", sub: "Book", tk: [2], events: T.make_document ? [
      { t: "prompt", text: "Make our price catalogue with every product, price and how to order, as a PDF and an EPUB", cap: `${N} switches to Book` },
      { t: "gen", label: "Laying out your catalogue", cap: `${N} lays out the pages` },
      { t: "result", kind: "book", title: "Price catalogue", cap: "PDF and EPUB ready" },
      { t: "done", text: "Saved to Files. Ready to send to customers", cap: "Saved for you" },
    ] : [bad("No Make document tool: it cannot make a PDF or EPUB")] });
    sc.push({ app: "feed", mode: "compose", title: "New post", tk: [3], post: p, events: [
      { t: "compose", part: "tile", post: p, cap: `${N} opens Social media` },
      { t: "compose", part: "design", post: p, cap: "It adds the flyer" },
      { t: "compose", part: "caption", post: p, cap: T.brand_voice ? `${N} writes the caption in your voice` : `${N} writes a plain caption` },
      T.post_social ? { t: "compose", part: "share", post: p, cap: `${N} posts it at 7 pm` } : bad("No Post to social tool: it stays a draft"),
    ] });
    if (T.post_social) sc.push({ app: "feed", mode: "post", title: w.bizName, post: p, tk: [3], events: [
      { t: "like", n: Math.round(p.likes * 0.4), cap: "Likes start coming in" },
      { t: "comment", c: { n: "Aisha", t: `How much is ${it.n}?` }, cap: "A comment arrives" },
    ] });
  }
  return sc;
}

/** Patterns that pick the scenes belonging to each task (prototype: TASKMATCH and XTASKS). */
const TASKMATCH: Partial<Record<AgentKind, RegExp[]>> = {
  fin: [/records a sale|sale ·/i, /invoice/i, /this week|profit/i],
  book: [/books her|saturday/i, /reminder/i, /emeka|reschedul|monday/i],
  staff: [/roster/i, /return/i, /late|signed in/i],
  follow: [/30 days|have not bought|bought monthly/i, /review|thank/i, /ngozi/i],
  comply: [/deadline|renewal/i, /receipt/i, /polic/i],
  advisor: [/38%|insights|best/i, /5%|what-if|what if/i, /delivery|minimum order|money leak/i],
  web: [/hero|products|design|build|section/i, /price/i, /publish|live|enquiry/i],
  ads: [/New campaign|Instagram ad/i, /Tracking/i, /Results/i],
  create: [],
};
const XTASKS: Partial<Record<AgentKind, (RegExp | null)[]>> = {
  wa: [/how much|price/i, /discount|30%|abeg/i, /arrived|late|where is/i],
  sb: [/quote|bulk/i, /follow|still interested|yesterday/i, /call|order closed|confirm/i],
  cs: [null, null, null],
  ops: [/stock/i, /supplier|reorder/i, /summary/i],
};

/** Scenes for a chosen task: the task's scenes play first; the rest stay explorable. */
export function taskScene(k: AgentKind, a: AgentConfig, w: World): SceneList {
  const sc: SceneList = sceneFor(k, a, w);
  const j = a.gtask;
  if (j == null) return sc;
  if (k === "cs") { const all: SceneList = [...sc]; all.playN = Math.min(3, sc.length); return all; }
  let hit: Scene[] = [], rest: Scene[] = [];
  if (sc.some((sg) => sg.tk)) sc.forEach((sg) => ((sg.tk || []).includes(j) ? hit : rest).push(sg));
  else {
    const re = isGeneric(k) ? TASKMATCH[k]?.[j] : XTASKS[k]?.[j];
    if (!re) return sc;
    sc.forEach((sg) => (re.test(JSON.stringify(sg)) ? hit : rest).push(sg));
  }
  if (!hit.length) return sc;
  if (XTASKS[k] && hit.length > 2) { rest = [...hit.slice(2), ...rest]; hit = hit.slice(0, 2); }
  const all: SceneList = [...hit, ...rest];
  all.playN = hit.length;
  return all;
}

/** A fully built agent with every tool on: used by the pre-payment preview. */
export function idealAgent(k: AgentKind, name: string, w: World): AgentConfig {
  const K = AGENTS[k];
  const tools: Record<string, boolean> = {};
  K.tools.forEach((t) => (tools[t] = true));
  return { name, tools, maxDisc: 5, refundApproval: true, instr: fill(K.example, w) + "\nReply in Pidgin when the customer writes Pidgin.", know: {}, gtask: null };
}

/** Business type label used in scene text (for example on the website). */
export const bizTypeLabel = (w: World) => CHECKUP_QUESTIONS.find((q) => q.id === "type")!.opts[w.bizType] ?? "";
