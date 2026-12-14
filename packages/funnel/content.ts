/** Funnel content (spec 5.1). Words match the prototype exactly. Admin-editable later. */

/** 2: the Check-up became two open pages (type or voice note); the structured answers are inferred from the words. */
export const QUESTION_VERSION = 2;

export type GoalId = "grow" | "struggling" | "replying" | "understand" | "easier" | "automate" | "worried" | "other";
export const GOALS: { id: GoalId; group: "biz" | "work"; label: string; path: "Business" | "Foundations" | "Career" }[] = [
  { id: "grow", group: "biz", label: "I want to grow my business", path: "Business" },
  { id: "struggling", group: "biz", label: "My business is struggling", path: "Business" },
  { id: "replying", group: "biz", label: "I spend too long replying to customers", path: "Business" },
  { id: "understand", group: "work", label: "I don't really understand AI yet", path: "Foundations" },
  { id: "easier", group: "work", label: "I want my work to be easier", path: "Career" },
  { id: "automate", group: "work", label: "I want to automate parts of my job", path: "Career" },
  { id: "worried", group: "work", label: "I'm worried AI will take my job", path: "Career" },
  { id: "other", group: "work", label: "Something else: tell us", path: "Career" },
];

export const REASSURE: Record<GoalId, [string, string]> = {
  understand: ["You're in the right place.", "Everyone starts somewhere. We'll explain AI in plain English, one small step at a time."],
  easier: ["Mafoh. Let's give you your time back.", "We'll find the tasks eating your week and show you how AI can carry some of the load."],
  automate: ["Mafoh. Let's put AI to work for you.", "You'll learn to build simple automations and agents that handle the repetitive parts of your job."],
  worried: ["Mafoh. You're not alone, and you're not too late.", "Most jobs will change. The people who learn to direct AI will be the ones who stay ahead. Let's get you ready."],
  grow: ["Mafoh. Let's grow it, safely.", "You've seen where AI fits in your business. Now a quick check finds where your lessons should start."],
  struggling: ["Mafoh. We've got you.", "We'll look at each part of your business, find the gaps, and test fixes in a safe simulation first."],
  replying: ["Mafoh. Let's get your evenings back.", "You'll learn to set up a reply assistant you control, and test it before any customer sees it."],
  other: ["Mafoh. Tell us more as you go.", "We'll shape your roadmap around what you told us."],
};

export type CheckupQuestionId = "type" | "about" | "ideal" | "size" | "channels" | "volume" | "time" | "prices" | "posts" | "ai" | "problem";
export interface CheckupQuestion {
  id: CheckupQuestionId;
  q: string;
  sub?: string;
  type: "one" | "many" | "text";
  max?: number;
  opts: string[];
  ph?: string;
}

export const CHECKUP_QUESTIONS: CheckupQuestion[] = [
  { id: "type", q: "What kind of business do you run?", type: "one", opts: ["Pharmacy", "Fashion and clothing", "Food and catering", "Beauty and salon", "Shop or supermarket", "Logistics and delivery", "School or training", "Something else"] },
  { id: "about", q: "Describe your business in one sentence.", sub: "Type it, or record a voice note.", type: "text", opts: [], ph: "We sell affordable medicines and health products in Yaba, Lagos, and deliver nearby" },
  { id: "ideal", q: "Describe your ideal customers or users.", sub: "Who buys from you most, or who you want more of. Type it, or record a voice note.", type: "text", opts: [], ph: "Mothers and older people near the shop who want medicines delivered fast" },
  { id: "size", q: "How many people work in it, including you?", type: "one", opts: ["Just me", "2 to 5", "6 to 20", "21 to 50", "More than 50"] },
  { id: "channels", q: "Where do customers reach you?", sub: "Pick all that apply.", type: "many", opts: ["WhatsApp", "Instagram", "Phone calls", "Walk-in", "Website", "Facebook", "TikTok", "Online marketplaces like Jumia or Jiji", "Referrals and word of mouth"] },
  { id: "volume", q: "Roughly how many customer messages do you get on a busy day?", type: "one", opts: ["Under 10", "10 to 30", "30 to 100", "More than 100"] },
  { id: "time", q: "Which of these take most of your time?", sub: "Pick up to 3.", type: "many", max: 3, opts: ["Replying to customers", "Making posts", "Sending prices and invoices", "Stock", "Staff", "Bookkeeping", "Booking appointments", "Chasing customers who owe me", "Finding new customers", "Deliveries and dispatch", "Buying from suppliers", "Handling complaints and returns", "Paperwork, receipts and records", "Running my website or online store", "Bringing back past customers", "Planning and making decisions", "Something else"] },
  { id: "prices", q: "How do you share prices today?", type: "one", opts: ["From memory", "A written list", "A catalogue", "A spreadsheet"] },
  { id: "posts", q: "How often do you post on social media?", type: "one", opts: ["Rarely or never", "About once a week", "A few times a week", "Every day"] },
  { id: "ai", q: "Do you or your staff use AI tools today?", type: "one", opts: ["Never", "Sometimes", "Daily"] },
  { id: "problem", q: "What is the biggest problem in your business right now?", sub: "Type it, or record a voice note.", type: "text", opts: [], ph: "Customers message me all day and I can't reply fast enough" },
];

/** Index of "Something else" in the business type and time questions. */
export const TYPE_OTHER = 7;
export const TIME_OTHER = 16;

export interface CheckupAnswers {
  type?: number;
  size?: number;
  channels?: number[];
  volume?: number;
  time?: number[];
  prices?: number;
  posts?: number;
  ai?: number;
  problem?: string;
  /** One sentence about the business, and its ideal customers (typed, or turned from a voice note into text). */
  about?: string;
  ideal?: string;
  typeOther?: string;
  timeOther?: string;
  voice?: boolean;
}

/** Per business type: a product for simulations and a sample price list. */
export const BUSINESS_SAMPLES: { prod: string; list: string }[] = [
  { prod: "paracetamol", list: "Paracetamol (pack) - 800\nVitamin C (bottle) - 3500\nHand sanitiser - 1500\nBlood pressure monitor - 25000" },
  { prod: "the black two-piece set", list: "Two-piece set - 18000\nPlain T-shirt - 6000\nJeans - 15000\nSneakers - 25000" },
  { prod: "a small tray of jollof rice", list: "Jollof rice tray (small) - 25000\nFried rice tray (small) - 27000\nSmall chops pack - 5000\nChapman (1 litre) - 3000" },
  { prod: "knotless braids", list: "Knotless braids - 25000\nWash and style - 8000\nManicure - 6000\nPedicure - 7000" },
  { prod: "a carton of noodles", list: "Carton of noodles - 9500\nBag of rice (5kg) - 12000\nGroundnut oil (1 litre) - 3800\nSugar (pack) - 1500" },
  { prod: "a same-day delivery", list: "Delivery within the city - 2500\nSame-day express - 4000\nInterstate parcel (small) - 6000" },
  { prod: "the school fees for next term", list: "Term fees (primary) - 120000\nUniform set - 15000\nBooks (per term) - 25000" },
  { prod: "your best-selling item", list: "Item A - 5000\nItem B - 12000\nItem C - 20000" },
];

export const PLAN_LINES = [
  "Build your own AI agents for customers, sales, marketing and operations",
  "Test every agent safely in practice mode before it touches a real customer",
  "Level 1 and 2 lessons: AI basics and agentic AI",
  "Business Level 3: Customers, Marketing, and Sales and prices",
  "Level 4 capstone when it is released, at no extra cost",
  "Your Toolkit and certificates",
];
export const SOON = ["Agents for your industry, made by Mafoh"];
