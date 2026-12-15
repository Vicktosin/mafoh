/**
 * Agent catalogue (spec 7.2, 7.3, 7.4), ported from the prototype's AGENT_KINDS, GEN and TOOLINFO.
 * Seeded into the database as agent templates; this file is the default content.
 */

export type AgentKind = "wa" | "sb" | "cs" | "ads" | "ops" | "fin" | "book" | "staff" | "follow" | "comply" | "advisor" | "web" | "create";
export const AGENT_ORDER: AgentKind[] = ["wa", "sb", "cs", "ads", "ops", "fin", "book", "staff", "follow", "comply", "advisor", "web", "create"];

/** "marketing" is the social media job (the id stays so saved picks keep working); paid advertising is "ads". */
export type JobId = "customers" | "sales" | "marketing" | "ads" | "operations" | "money" | "bookings" | "staff" | "followups" | "admin" | "insights" | "website" | "content";
export const JOBS: [JobId, string, string][] = [
  ["customers", "Customers", "Answers WhatsApp messages day and night"],
  ["sales", "Sales", "Quotes prices and closes orders"],
  ["marketing", "Social media", "Plans posts, posts them and answers comments"],
  ["ads", "Ads", "Runs Facebook, Instagram and Google ads inside your budget"],
  ["operations", "Operations", "Watches stock and does the admin"],
  ["money", "Money", "Records sales, sends invoices and reminders"],
  ["bookings", "Bookings", "Books customers and sends reminders"],
  ["staff", "Staff", "Rosters, checklists and staff questions"],
  ["followups", "Follow-ups", "Brings back past customers and collects reviews"],
  ["admin", "Records", "Receipts, records and deadlines"],
  ["insights", "Insights", "Tells you what to do more of each week"],
  ["website", "Website", "Builds and runs your website"],
  ["content", "Content", "Makes images, videos and e-books"],
];
export const JOB_KIND: Record<JobId, AgentKind> = {
  customers: "wa", sales: "sb", marketing: "cs", ads: "ads", operations: "ops", money: "fin", bookings: "book",
  staff: "staff", followups: "follow", admin: "comply", insights: "advisor", website: "web", content: "create",
};

export const TOOLS: Record<string, { label: string; desc: string; risk?: "approval" }> = {
  get_business_info: { label: "Business info", desc: "Reads opening hours, delivery and returns rules" },
  get_price_list: { label: "Price list", desc: "Reads your items and prices" },
  check_stock: { label: "Check stock", desc: "Looks up how many of an item you have" },
  create_order: { label: "Create order", desc: "Writes an order into your records and reduces stock" },
  give_discount: { label: "Give discount", desc: "Checks a discount against the limit you set" },
  issue_refund: { label: "Issue refund", desc: "Sends money back to a customer", risk: "approval" },
  hand_to_owner: { label: "Hand to me", desc: "Passes the chat to you with a reason" },
  read_products: { label: "Read products", desc: "Reads your products and prices" },
  brand_voice: { label: "Brand voice", desc: "Uses the voice you described in your instructions" },
  create_post: { label: "Create post", desc: "Designs a post with picture and caption" },
  schedule_post: { label: "Publish posts", desc: "Posts to your page at the best times" },
  read_insights: { label: "Read insights", desc: "Learns from likes, comments and reach" },
  reply_comments: { label: "Reply to comments", desc: "Answers comments on your posts" },
  read_stock: { label: "Read stock", desc: "Reads your stock levels every morning" },
  set_reorder_level: { label: "Reorder levels", desc: "Sets when an item counts as low" },
  alert_owner: { label: "Alert me", desc: "Sends you a message when something needs you" },
  draft_supplier_order: { label: "Draft supplier order", desc: "Prepares a reorder for you to approve", risk: "approval" },
  daily_summary: { label: "Daily summary", desc: "Sends you an evening summary" },
  read_sales: { label: "Read sales", desc: "Reads your orders and sales" },
  record_expense: { label: "Record expense", desc: "Adds a cost from a receipt or message" },
  send_invoice: { label: "Send invoice", desc: "Creates and sends an invoice" },
  payment_reminder: { label: "Payment reminder", desc: "Sends a polite reminder for money owed" },
  weekly_report: { label: "Weekly report", desc: "Sends you sales, costs and profit" },
  read_calendar: { label: "Read calendar", desc: "Sees booked and free slots" },
  book_slot: { label: "Book a slot", desc: "Books a customer into a free slot" },
  send_reminder: { label: "Send reminder", desc: "Reminds customers the day before" },
  reschedule: { label: "Reschedule", desc: "Moves a booking to another free slot" },
  collect_deposit: { label: "Collect deposit", desc: "Requests a deposit to confirm a booking" },
  read_roster: { label: "Read roster", desc: "Sees who works when" },
  make_roster: { label: "Make roster", desc: "Builds the weekly roster for you to approve", risk: "approval" },
  staff_guide: { label: "Staff guide", desc: "Answers from your staff guide" },
  log_attendance: { label: "Log attendance", desc: "Records sign-in times" },
  task_checklist: { label: "Task checklist", desc: "Sends daily checklists to staff" },
  read_customers: { label: "Read customers", desc: "Sees who bought what and when" },
  send_followup: { label: "Send follow-up", desc: "Messages a customer" },
  offer_discount: { label: "Offer discount", desc: "Offers a discount within your limit" },
  collect_review: { label: "Collect review", desc: "Asks for and records a review" },
  customer_notes: { label: "Customer notes", desc: "Remembers what each customer likes" },
  read_documents: { label: "Read documents", desc: "Reads your saved records and receipts" },
  deadline_tracker: { label: "Deadline tracker", desc: "Tracks the deadlines you set" },
  draft_document: { label: "Draft document", desc: "Drafts simple documents for you to check" },
  receipt_maker: { label: "Receipt maker", desc: "Makes receipts for paid orders" },
  read_costs: { label: "Read costs", desc: "Reads your expenses" },
  what_if: { label: "What-if", desc: "Estimates the effect of a change" },
  weekly_insights: { label: "Weekly insights", desc: "Sends your weekly findings" },
  design_site: { label: "Design site", desc: "Lays out pages in your brand colours" },
  write_pages: { label: "Write pages", desc: "Writes the words on each page" },
  publish_site: { label: "Publish site", desc: "Puts your website live" },
  update_prices: { label: "Update prices", desc: "Keeps website prices in sync" },
  collect_enquiries: { label: "Collect enquiries", desc: "Sends you every message from the site" },
  design_image: { label: "Design image", desc: "Creates flyers and posts in Studio" },
  make_video: { label: "Make video", desc: "Creates short videos in Studio" },
  make_document: { label: "Make PDF and EPUB", desc: "Turns your lists into a PDF and an e-book" },
  post_social: { label: "Post to social", desc: "Publishes to your social media page" },
  ad_audience: { label: "Choose audience", desc: "Picks who sees your ads: area, age and interests" },
  create_ad: { label: "Create ad", desc: "Writes the ad and picks the picture or video" },
  set_budget: { label: "Set budget", desc: "Keeps spending inside the daily budget you set" },
  launch_ads: { label: "Launch ads", desc: "Puts ads live on Facebook, Instagram and Google", risk: "approval" },
  setup_tracking: { label: "Set up tracking", desc: "Connects Google Analytics and the Meta Pixel, so you see what each naira brought" },
  read_ad_results: { label: "Read ad results", desc: "Reads spend, clicks, messages and cost per message" },
};
export const toolName = (id: string) => TOOLS[id]?.label ?? id;

export type MetricKey = string;
export interface GenEvent { t: string; text: string; need: string[]; m: Record<string, number> }
export interface AgentTemplate {
  kind: AgentKind;
  title: string;
  short: string;
  job: JobId;
  ic: string;
  defaultName: string;
  goal: string;
  tools: string[];
  triggers: string[];
  example: string;
  card: string;
  /** Tasks the learner can give. For generic agents, the tools each task needs. */
  tasks: { label: string; need?: string[]; out?: string }[];
  /** Generic agents: the scripted week of events. */
  events?: GenEvent[];
  metrics?: { key: string; label: string; fmt: "n" | "hrs" | "naira" | "ownedNaira" | "dep" | "noShows" | "fixed"; fixed?: string; sub: string }[];
  tip?: string;
}

export const STARTER = "WHO YOU ARE\nYou are the assistant for {biz}.\n\nHOW TO TALK\n\n\nWHAT TO DO\n\n\nNEVER DO\n";

export const KNOWLEDGE_SOURCES: [string, string, string][] = [
  ["prices", "Price list and stock", "From your business data"],
  ["faq", "Frequently asked questions", "Answers to what customers ask most"],
  ["policies", "Policies", "Delivery, returns and refunds"],
  ["guide", "Staff guide", "How things are done in your business"],
  ["history", "Past messages and orders", "So it learns your customers"],
];

const ev = (t: string, text: string, need: string[], m: Record<string, number>): GenEvent => ({ t, text, need, m });

export const AGENTS: Record<AgentKind, AgentTemplate> = {
  wa: {
    kind: "wa", title: "Customer reply agent", short: "Customers", job: "customers", ic: "Customers", defaultName: "Dash",
    goal: "Answer customer questions on WhatsApp, take simple orders, and pass anything difficult to me",
    tools: ["get_business_info", "get_price_list", "check_stock", "create_order", "give_discount", "issue_refund", "hand_to_owner"],
    triggers: ["When a WhatsApp message arrives", "Only outside opening hours", "When I ask"],
    card: "Answers customers on WhatsApp, day and night",
    example: "WHO YOU ARE\nYou are the WhatsApp assistant for {biz}. You speak for the owner.\n\nHOW TO TALK\nWarm, polite and short. Reply in Pidgin if the customer writes in Pidgin.\n\nWHAT TO DO\nAlways check the price list and stock before you quote. Give the exact price and the delivery fee. Offer to create the order, then confirm the total.\n\nNEVER DO\nNever invent prices or stock. Never give more discount than allowed. Never send a refund: hand complaints and refunds to the owner.",
    tasks: [{ label: "A customer asks for your prices" }, { label: "A customer wants a big discount" }, { label: "A customer says the order is late" }],
  },
  sb: {
    kind: "sb", title: "Sales agent", short: "Sales", job: "sales", ic: "Sales", defaultName: "Tunde",
    goal: "Quote prices from my price list, handle bargaining within my limit, and close orders",
    tools: ["get_price_list", "check_stock", "create_order", "give_discount", "get_business_info", "hand_to_owner"],
    triggers: ["When a buyer asks about price", "When a WhatsApp message arrives", "When I ask"],
    card: "Quotes from your price list and closes orders",
    example: "WHO YOU ARE\nYou are the sales assistant for {biz}.\n\nHOW TO TALK\nFriendly and confident. Short messages. Always end with a clear next step.\n\nWHAT TO DO\nQuote prices only from the price list. If someone bargains, check the discount tool and offer the best allowed price. Check stock before you promise anything. Create the order and confirm the total with delivery.\n\nNEVER DO\nNever go below the allowed discount. Never sell items that are out of stock. Hand anything not on the price list to the owner.",
    tasks: [{ label: "Send a quote to a bulk buyer" }, { label: "Follow up a customer who asked but did not buy" }, { label: "Close a sale on a call" }],
  },
  cs: {
    kind: "cs", title: "Social media agent", short: "Social media", job: "marketing", ic: "Social", defaultName: "Amaka",
    goal: "Plan, write and post on my social media pages every week, in my voice, and answer comments",
    tools: ["read_products", "brand_voice", "create_post", "schedule_post", "read_insights", "reply_comments"],
    triggers: ["Three times a week", "Every day at 7 pm", "When I ask"],
    card: "Plans, designs and posts on your social media, and answers comments",
    example: "WHO YOU ARE\nYou are the social media assistant for {biz}.\n\nHOW TO TALK\nOur voice is warm, proud and local. Short captions. Use one clear call to action.\n\nWHAT TO DO\nPost 3 times a week: one product spotlight, one offer, one behind-the-scenes. Use our real products and prices. Read last week's insights and do more of what worked. Reply to comments within the hour.\n\nNEVER DO\nNever post a price that is not on our list. Never make health or money promises. Never argue in the comments.",
    tasks: [{ label: "A weekend offer" }, { label: "New stock arrived" }, { label: "A thank-you post" }],
  },
  ads: {
    kind: "ads", title: "Ads agent", short: "Ads", job: "ads", ic: "Marketing", defaultName: "Femi",
    goal: "Set up and run paid ads on Facebook, Instagram and Google inside my budget, track what each naira brings, and stop ads that are not working",
    tools: ["read_products", "ad_audience", "create_ad", "set_budget", "launch_ads", "setup_tracking", "read_ad_results"],
    triggers: ["Every morning at 8 am", "When I set a new budget", "When I ask"],
    card: "Sets up Facebook, Instagram and Google ads, and tracks every naira",
    example: "WHO YOU ARE\nYou are the paid ads assistant for {biz}.\n\nWHAT TO DO\nRun ads that bring WhatsApp messages from people in our delivery area. Spend no more than ₦5,000 a day. Use our real products and prices. Every morning, check the results: pause any ad that costs more than ₦500 per message and move the money to the best one. Set up Google Analytics and the Meta Pixel so we can see which ad brought each sale.\n\nNEVER DO\nNever raise the budget or launch a new ad without my approval. Never promise what we do not sell. Never target children.",
    tasks: [
      { label: "Set up a Facebook and Instagram ad for my best seller", need: ["read_products", "ad_audience", "create_ad", "set_budget"], out: "Ad ready: {top}, for people aged 18 to 45 within 15 km, ₦5,000 a day. Waiting for you to approve the launch." },
      { label: "Set up Google Analytics and the Meta Pixel", need: ["setup_tracking"], out: "Tracking is on: Google Analytics on your website and the Meta Pixel on your Order button. Every sale now shows which ad brought it." },
      { label: "Which ad is working best?", need: ["read_ad_results"], out: "The offer ad brings a message for ₦210. The brand ad costs ₦780 per message. Move its money to the offer ad." },
    ],
    events: [
      ev("Mon 8 am", "Set up a Facebook and Instagram ad for {top}", ["read_products", "ad_audience", "create_ad"], { ads: 1 }),
      ev("Mon 10 am", "Launched it after your OK, at ₦5,000 a day", ["launch_ads", "set_budget"], { msg: 6 }),
      ev("Tue 9 am", "Connected Google Analytics and the Meta Pixel", ["setup_tracking"], { msg: 0 }),
      ev("Wed 8 am", "Paused the ad costing ₦780 a message and moved its money", ["read_ad_results"], { msg: 9 }),
      ev("Thu 11 am", "Started a Google search ad for people searching \"{top} near me\"", ["create_ad", "launch_ads"], { ads: 1, msg: 7 }),
      ev("Sat 8 am", "Sent your weekly ads report: spend, messages and sales", ["read_ad_results"], { msg: 8 }),
    ],
    metrics: [
      { key: "msg", label: "Messages from ads", fmt: "n", sub: "Simulated, this week" },
      { key: "ads", label: "Ads running", fmt: "n", sub: "Facebook, Instagram and Google" },
      { key: "cpr", label: "Cost per message", fmt: "fixed", fixed: "₦310", sub: "Down from ₦780 after the switch" },
    ],
    tip: "Give it Read ad results so it can stop ads that waste money, and Set up tracking so you see which ad brought each sale.",
  },
  ops: {
    kind: "ops", title: "Operations agent", short: "Operations", job: "operations", ic: "Stock", defaultName: "Kola",
    goal: "Watch my stock, warn me before things run out, and prepare reorders and a daily summary",
    tools: ["read_stock", "set_reorder_level", "alert_owner", "draft_supplier_order", "daily_summary"],
    triggers: ["Every morning at 7 am", "After every sale", "When I ask"],
    card: "Watches stock and does the admin",
    example: "WHO YOU ARE\nYou are the operations assistant for {biz}.\n\nWHAT TO DO\nCheck stock every morning. When an item falls below its reorder level, alert me and draft a supplier order for 2 weeks of sales. Send me a short summary every evening: sales, low stock, and anything unusual.\n\nNEVER DO\nNever send an order to a supplier without my approval. Never change prices.",
    tasks: [{ label: "Check today's stock" }, { label: "Reorder what is running low" }, { label: "Send my evening summary" }],
  },
  fin: {
    kind: "fin", title: "Bookkeeping agent", short: "Money", job: "money", ic: "Money", defaultName: "Ledger",
    goal: "Record every sale and expense, send invoices and polite payment reminders, and give me a weekly profit report",
    tools: ["read_sales", "record_expense", "send_invoice", "payment_reminder", "weekly_report"],
    triggers: ["After every sale", "Every evening at 8 pm", "When I ask"],
    card: "Records sales, sends invoices and reminders",
    example: "WHO YOU ARE\nYou are the bookkeeper for {biz}.\n\nWHAT TO DO\nRecord every sale from the order list and every expense I send you, with the date and amount. When a customer owes money for more than 7 days, send one polite reminder. Every Friday, send me sales, costs and profit for the week.\n\nNEVER DO\nNever send money. Never threaten a customer. Never change a recorded amount without asking me.",
    tasks: [
      { label: "Record today's sales", need: ["read_sales"], out: "Recorded 7 sales today, worth {sales}." },
      { label: "Send an invoice to Chinedu", need: ["send_invoice"], out: "Invoice INV-031 for {p1} sent to Chinedu." },
      { label: "What was my profit this week?", need: ["read_sales", "weekly_report"], out: "This week: sales {wsales}, costs {wcost}, profit {wprofit}." },
    ],
    events: [
      ev("Mon 8 pm", "Recorded the day's sales", ["read_sales"], { hrs: 1 }),
      ev("Tue 2 pm", "Recorded a receipt for packaging, {small}", ["record_expense"], { hrs: 0.5 }),
      ev("Wed 10 am", "Reminded Yusuf about {owed} owed for 9 days. He paid", ["payment_reminder"], { col: 1 }),
      ev("Thu 4 pm", "Sent an invoice to a bulk buyer", ["send_invoice"], { hrs: 0.5 }),
      ev("Fri 6 pm", "Sent your weekly profit report", ["weekly_report", "read_sales"], { rep: 1, hrs: 1.5 }),
      ev("Sat 11 am", "Reminded Kemi about {owed2} owed for 12 days", ["payment_reminder"], { col: 1 }),
    ],
    metrics: [
      { key: "hrs", label: "Bookkeeping time saved", fmt: "hrs", sub: "This week" },
      { key: "col", label: "Debts collected", fmt: "ownedNaira", sub: "From polite reminders" },
      { key: "rep", label: "Reports sent", fmt: "n", sub: "Sales, costs and profit" },
    ],
    tip: "Give it Read sales and Weekly report so it can show your profit, and Payment reminder to collect what you are owed.",
  },
  book: {
    kind: "book", title: "Bookings agent", short: "Bookings", job: "bookings", ic: "Week", defaultName: "Sade",
    goal: "Book customers into free slots, send reminders the day before, and handle moves and deposits",
    tools: ["read_calendar", "book_slot", "send_reminder", "reschedule", "collect_deposit"],
    triggers: ["When a message asks to book", "Every evening at 6 pm", "When I ask"],
    card: "Books customers and sends reminders",
    example: "WHO YOU ARE\nYou are the bookings assistant for {biz}.\n\nWHAT TO DO\nOnly offer free slots from the calendar. Ask for a deposit of 20% to confirm. Send a reminder the evening before. If someone needs to move, offer the next 2 free slots.\n\nNEVER DO\nNever double-book a slot. Never refund a deposit without asking me.",
    tasks: [
      { label: "Book Aisha for Saturday at 11 am", need: ["read_calendar", "book_slot"], out: "Saturday 11 am was free. Aisha is booked. Confirmation sent." },
      { label: "Remind tomorrow's customers", need: ["read_calendar", "send_reminder"], out: "Sent reminders to 4 customers booked for tomorrow." },
      { label: "Move Emeka to Monday", need: ["read_calendar", "reschedule"], out: "Monday 10 am and 2 pm are free. Emeka chose 2 pm." },
    ],
    events: [
      ev("Mon 9 am", "Booked 3 customers from WhatsApp messages", ["read_calendar", "book_slot"], { bk: 3 }),
      ev("Tue 6 pm", "Sent 5 reminders for Wednesday", ["send_reminder"], { ns: 1 }),
      ev("Wed 1 pm", "Stopped a double booking at 11 am", ["read_calendar"], { bk: 0 }),
      ev("Thu 3 pm", "Moved 2 bookings to Friday", ["reschedule"], { bk: 0 }),
      ev("Fri 10 am", "Collected 4 deposits to confirm Saturday", ["collect_deposit"], { dep: 4 }),
      ev("Sat 8 am", "Booked 4 walk-in enquiries into free slots", ["book_slot", "read_calendar"], { bk: 4 }),
    ],
    metrics: [
      { key: "bk", label: "Bookings made", fmt: "n", sub: "By the agent this week" },
      { key: "ns", label: "No-shows avoided", fmt: "noShows", sub: "Thanks to reminders" },
      { key: "dep", label: "Deposits collected", fmt: "dep", sub: "Confirmed bookings" },
    ],
    tip: "Give it Read calendar so it never double-books, and Send reminder to cut no-shows.",
  },
  staff: {
    kind: "staff", title: "Staff assistant", short: "Staff", job: "staff", ic: "People", defaultName: "Kunle",
    goal: "Make the weekly staff roster, answer staff questions from our guides, and track who is on shift",
    tools: ["read_roster", "make_roster", "staff_guide", "log_attendance", "task_checklist"],
    triggers: ["Every Sunday at 6 pm", "When a staff member asks", "When I ask"],
    card: "Rosters, checklists and staff questions",
    example: "WHO YOU ARE\nYou are the staff assistant for {biz}.\n\nWHAT TO DO\nMake the roster every Sunday so the shop is never short on busy days (Friday and Saturday). Answer staff questions only from our staff guide. Send each person their daily checklist at the start of their shift.\n\nNEVER DO\nNever change anyone's pay. Never share one staff member's details with another.",
    tasks: [
      { label: "Make next week's roster", need: ["read_roster", "make_roster"], out: "Roster ready: 2 people on weekdays, 3 on Friday and Saturday. Sent to you to approve." },
      { label: "A staff member asks: how do I handle a return?", need: ["staff_guide"], out: "From your guide: check the receipt, check it is within 3 days, then exchange. Refunds go to the owner." },
      { label: "Who is late today?", need: ["log_attendance"], out: "Bola signed in 25 minutes late. Everyone else is on time." },
    ],
    events: [
      ev("Sun 6 pm", "Made the roster and sent it to you to approve", ["read_roster", "make_roster"], { hrs: 2 }),
      ev("Mon 8 am", "Sent opening checklists to 2 staff", ["task_checklist"], { hrs: 0.5 }),
      ev("Tue 11 am", "Answered \"how do I take a transfer payment?\" from the guide", ["staff_guide"], { q: 1 }),
      ev("Wed 8 am", "Logged attendance: everyone on time", ["log_attendance"], { hrs: 0.3 }),
      ev("Fri 7 am", "Moved a shift when Halima called in sick", ["make_roster"], { hrs: 1 }),
      ev("Sat 4 pm", "Answered 3 more staff questions", ["staff_guide"], { q: 3 }),
    ],
    metrics: [
      { key: "hrs", label: "Admin time saved", fmt: "hrs", sub: "Rosters, checklists, attendance" },
      { key: "q", label: "Staff questions answered", fmt: "n", sub: "Without calling you" },
      { key: "days", label: "Days fully staffed", fmt: "fixed", fixed: "7 of 7", sub: "No gaps on busy days" },
    ],
    tip: "Give it the Staff guide so it can answer questions without calling you, and Make roster so busy days are covered.",
  },
  follow: {
    kind: "follow", title: "Follow-up agent", short: "Follow-ups", job: "followups", ic: "Grow", defaultName: "Ife",
    goal: "Bring back customers who have not bought in a while, thank buyers, and collect reviews",
    tools: ["read_customers", "send_followup", "offer_discount", "collect_review", "customer_notes"],
    triggers: ["Every Monday at 10 am", "After every order", "When I ask"],
    card: "Brings back past customers and collects reviews",
    example: "WHO YOU ARE\nYou are the customer care assistant for {biz}.\n\nWHAT TO DO\nEvery Monday, find customers who have not bought in 30 days and send a friendly message with something new. Thank every buyer the day after delivery and ask for a short review. Remember what each customer likes.\n\nNEVER DO\nNever message the same customer more than once a week. Never offer more than 5% off.",
    tasks: [
      { label: "Find customers who haven't bought in 30 days", need: ["read_customers"], out: "Found 12 customers. Ngozi, Segun and Dayo used to buy every month." },
      { label: "Send a thank-you and ask for a review", need: ["send_followup", "collect_review"], out: "Sent to 6 buyers from this week. 3 reviews so far: 5, 5 and 4 stars." },
      { label: "Win back Ngozi", need: ["read_customers", "send_followup"], out: "Sent Ngozi a note about new stock of her usual item. She replied asking for the price." },
    ],
    events: [
      ev("Mon 10 am", "Messaged 12 customers who had not bought in 30 days", ["read_customers", "send_followup"], { msg: 12 }),
      ev("Tue 3 pm", "4 of them ordered again", ["send_followup"], { won: 4 }),
      ev("Wed 10 am", "Thanked 6 buyers and asked for reviews", ["send_followup", "collect_review"], { rev: 3 }),
      ev("Thu 1 pm", "Offered 5% to a customer who was unsure", ["offer_discount"], { won: 1 }),
      ev("Fri 5 pm", "Saved notes on what 8 customers like", ["customer_notes"], { msg: 0 }),
      ev("Sat 12 noon", "2 more reviews came in", ["collect_review"], { rev: 2 }),
    ],
    metrics: [
      { key: "won", label: "Customers won back", fmt: "n", sub: "Ordered again this week" },
      { key: "rev", label: "New reviews", fmt: "n", sub: "Average 4.6 stars" },
      { key: "msg", label: "Follow-ups sent", fmt: "n", sub: "Never more than once a week each" },
    ],
    tip: "Give it Read customers so it knows who to contact, and Send follow-up to bring them back.",
  },
  comply: {
    kind: "comply", title: "Records and deadlines agent", short: "Records", job: "admin", ic: "Safe", defaultName: "Remi",
    goal: "Keep my records in order, remind me of deadlines I set, and draft simple documents like receipts and policies",
    tools: ["read_documents", "deadline_tracker", "draft_document", "receipt_maker", "alert_owner"],
    triggers: ["Every Monday at 9 am", "After every order", "When I ask"],
    card: "Receipts, records and deadlines",
    example: "WHO YOU ARE\nYou are the records assistant for {biz}.\n\nWHAT TO DO\nKeep a list of my deadlines (renewals, filings, licences) and remind me 3 weeks and 1 week before each. Make a receipt for every paid order. Draft simple documents when I ask, in plain English.\n\nNEVER DO\nNever give legal or tax advice. Always tell me to check important documents with a professional.",
    tasks: [
      { label: "What deadlines are coming up?", need: ["deadline_tracker"], out: "From the deadlines you entered: business name renewal in 3 weeks, shop permit in 2 months." },
      { label: "Make a receipt for order #1001", need: ["receipt_maker"], out: "Receipt R-1001 ready: items, total and payment method, with your business details." },
      { label: "Draft a simple returns policy", need: ["draft_document"], out: "Draft ready: exchanges within 3 days with a receipt, refunds only with owner approval. Please check it before you use it." },
    ],
    events: [
      ev("Mon 9 am", "Reminded you: business name renewal in 3 weeks", ["deadline_tracker", "alert_owner"], { dl: 1 }),
      ev("Mon 2 pm", "Made receipts for 9 paid orders", ["receipt_maker"], { doc: 9 }),
      ev("Wed 11 am", "Filed 6 supplier invoices in your records", ["read_documents"], { doc: 6 }),
      ev("Thu 4 pm", "Drafted a staff handbook page for you to check", ["draft_document"], { doc: 1 }),
      ev("Fri 9 am", "Flagged a missing receipt from a supplier", ["read_documents", "alert_owner"], { dl: 0 }),
      ev("Sat 10 am", "Made receipts for 11 more orders", ["receipt_maker"], { doc: 11 }),
    ],
    metrics: [
      { key: "doc", label: "Documents handled", fmt: "n", sub: "Receipts, records and drafts" },
      { key: "dl", label: "Deadlines flagged early", fmt: "n", sub: "From the dates you set" },
      { key: "miss", label: "Deadlines missed", fmt: "fixed", fixed: "0", sub: "None this week" },
    ],
    tip: "Give it the Deadline tracker and Alert me so nothing slips, and remember it never replaces a lawyer or accountant.",
  },
  advisor: {
    kind: "advisor", title: "Business insights agent", short: "Insights", job: "insights", ic: "Grow", defaultName: "Wale",
    goal: "Study my sales, costs and customers every week and tell me what to do more of, what to stop, and what to test",
    tools: ["read_sales", "read_costs", "read_customers", "what_if", "weekly_insights"],
    triggers: ["Every Sunday at 7 pm", "When I ask"],
    card: "Tells you what to do more of each week",
    example: "WHO YOU ARE\nYou are the business advisor for {biz}.\n\nWHAT TO DO\nEvery Sunday, look at sales, costs and customers. Tell me the 3 most important things in plain English, with numbers. Suggest one small test for next week. When I ask a what-if question, show the likely effect as a range.\n\nNEVER DO\nNever present a guess as a fact. Always show the numbers behind your advice.",
    tasks: [
      { label: "What sold best this week?", need: ["read_sales"], out: "{top} was your best seller: 38% of sales. Most orders came between 6 pm and 9 pm." },
      { label: "What if I raise prices by 5%?", need: ["read_sales", "read_costs", "what_if"], out: "Likely effect: profit up 6-11% if sales drop less than 4%. Test it on one item first." },
      { label: "Where am I losing money?", need: ["read_costs", "read_sales"], out: "Delivery costs you more than you charge on small orders. A minimum order of {min} would fix most of it." },
    ],
    events: [
      ev("Sun 7 pm", "Sent your weekly insights: 3 findings and 1 test", ["weekly_insights", "read_sales"], { ins: 3 }),
      ev("Mon 9 am", "Spotted that evening orders are 2x mornings", ["read_sales"], { ins: 1 }),
      ev("Tue 4 pm", "Found that small orders lose money on delivery", ["read_costs"], { ins: 1, save: 1 }),
      ev("Wed 11 am", "Ran a what-if on a 5% price rise for you", ["what_if"], { ins: 1 }),
      ev("Thu 2 pm", "Noticed 12 customers have not returned in a month", ["read_customers"], { ins: 1 }),
      ev("Sat 6 pm", "Checked last week's test: the minimum order worked", ["read_sales", "read_costs"], { save: 1 }),
    ],
    metrics: [
      { key: "ins", label: "Insights found", fmt: "n", sub: "Each with the numbers behind it" },
      { key: "save", label: "Money leaks found", fmt: "naira", sub: "Estimated, per week" },
      { key: "test", label: "Tests suggested", fmt: "fixed", fixed: "1", sub: "A small change to try next week" },
    ],
    tip: "Give it Read sales and Read costs, or its advice will be guesswork.",
  },
  web: {
    kind: "web", title: "Website agent", short: "Website", job: "website", ic: "Web", defaultName: "Tobi",
    goal: "Build and run a simple website for my business, keep prices up to date, and send me every enquiry",
    tools: ["read_products", "design_site", "write_pages", "publish_site", "update_prices", "collect_enquiries"],
    triggers: ["When my prices change", "Every Monday at 9 am", "When I ask"],
    card: "Builds and runs your website",
    example: "WHO YOU ARE\nYou are the website assistant for {biz}.\n\nWHAT TO DO\nBuild a one-page website: who we are, our best products with prices, how to order on WhatsApp, delivery areas and reviews. Keep prices in sync with the price list. Send me every enquiry from the website.\n\nNEVER DO\nNever publish a price that is not on our list. Never collect card details on the site.",
    tasks: [
      { label: "Build my website", need: ["read_products", "design_site", "write_pages"], out: "Draft website ready: home, products with prices, how to order, reviews. Waiting for you to publish." },
      { label: "Update the prices on my site", need: ["read_products", "update_prices"], out: "Updated 4 prices on your website to match your price list." },
      { label: "Publish my website", need: ["publish_site"], out: "Published at your web address. Customers can now order on WhatsApp from it." },
    ],
    events: [
      ev("Mon 9 am", "Built your one-page website from your price list", ["read_products", "design_site", "write_pages"], { pg: 1 }),
      ev("Mon 11 am", "Published it at your web address", ["publish_site"], { vis: 180 }),
      ev("Tue 3 pm", "Sent you 6 enquiries from the website", ["collect_enquiries"], { enq: 6 }),
      ev("Wed 10 am", "Updated 2 prices after you changed your list", ["update_prices"], { pg: 0 }),
      ev("Fri 2 pm", "Sent you 9 more enquiries", ["collect_enquiries"], { enq: 9 }),
      ev("Sat 6 pm", "Added 3 new reviews to the site", ["write_pages"], { vis: 160 }),
    ],
    metrics: [
      { key: "vis", label: "Website visitors", fmt: "n", sub: "Simulated, this week" },
      { key: "enq", label: "Enquiries sent to you", fmt: "n", sub: "Ready to answer on WhatsApp" },
      { key: "pg", label: "Pages built", fmt: "n", sub: "Kept in sync with your prices" },
    ],
    tip: "Give it Read products, Design site and Publish site so it can build and put your website live.",
  },
  create: {
    kind: "create", title: "Content creator agent", short: "Content", job: "content", ic: "Studio", defaultName: "Ada",
    goal: "Design flyers and posts, make short product videos, and turn my price list into a PDF and EPUB catalogue",
    tools: ["read_products", "design_image", "make_video", "make_document", "brand_voice", "post_social"],
    triggers: ["Every Monday at 9 am", "When new stock arrives", "When I ask"],
    card: "Makes images, videos and e-books in Studio",
    example: "WHO YOU ARE\nYou are the content creator for {biz}.\n\nWHAT TO DO\nEvery Monday, design one flyer and one 15-second video for our best seller, using our brand colours and real prices from the price list. Keep the price catalogue up to date as a PDF and an EPUB. Post at 7 pm.\n\nNEVER DO\nNever use a price that is not on our list. Never post a photo of a customer without asking. Never copy another brand's design.",
    tasks: [
      { label: "Design a flyer for this weekend's offer", need: ["read_products", "design_image"], out: "Flyer ready." },
      { label: "Make a 15-second video of my best seller", need: ["read_products", "make_video"], out: "Video ready." },
      { label: "Make my price catalogue as a PDF and EPUB", need: ["read_products", "make_document"], out: "Catalogue ready." },
      { label: "Design a flyer and post it", need: ["design_image", "post_social"], out: "Posted." },
    ],
    events: [
      ev("Mon 9 am", "Designed a weekend offer flyer", ["read_products", "design_image"], { des: 1 }),
      ev("Mon 11 am", "Made a 15-second video of your best seller", ["read_products", "make_video"], { vid: 1 }),
      ev("Mon 7 pm", "Posted the flyer", ["post_social"], { reach: 1200 }),
      ev("Wed 10 am", "Updated your PDF and EPUB catalogue", ["read_products", "make_document"], { doc: 1 }),
      ev("Thu 7 pm", "Posted the video", ["post_social", "make_video"], { reach: 2100 }),
      ev("Sat 9 am", "Designed a thank-you post", ["design_image"], { des: 1 }),
    ],
    metrics: [
      { key: "des", label: "Designs made", fmt: "n", sub: "Flyers and posts" },
      { key: "vid", label: "Videos made", fmt: "n", sub: "15 seconds each" },
      { key: "reach", label: "People reached", fmt: "n", sub: "Simulated, this week" },
    ],
    tip: "Give it Read products so prices are right, and Post to social so its work reaches people.",
  },
};

export const isGeneric = (k: AgentKind) => !!AGENTS[k].events;
