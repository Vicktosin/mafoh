/**
 * Curriculum defaults (spec 6), ported from the prototype's LEVELS and lab data.
 * Seeded into the database as drafts with placeholder video segments; the content team
 * replaces videos and questions in the Content studio.
 */

export type LevelCode = "L1" | "L2" | "BL3";
export type LabType = "myths" | "xray" | "prompt" | "hunt" | "safe" | "agent" | "pickopp" | "sim" | "week";

export interface LessonDef {
  t: string;
  mins: number;
  q: [string, string[], number];
  lab: LabType;
  pv?: "restock" | "post" | "reply" | "price";
  sim?: "wa" | "cs" | "sb";
  mod?: string;
}
export interface LevelDef { code: LevelCode; n: number; name: string; cert: string; business?: boolean; lessons: LessonDef[] }

const L = (t: string, mins: number, q: LessonDef["q"], lab: LabType, extra: Partial<LessonDef> = {}): LessonDef => ({ t, mins, q, lab, ...extra });

export const LEVELS: Record<LevelCode, LevelDef> = {
  L1: { code: "L1", n: 1, name: "AI basics", cert: "Mafoh AI Basics", lessons: [
    L("What AI really is, and isn't", 14, ["What does today's AI mostly do?", ["Thinks exactly like a person", "Predicts likely answers from patterns it has learned", "Looks up right answers in a database"], 1], "myths"),
    L('How AI "thinks": prediction', 12, ["When AI writes a sentence, it is mostly...", ["Choosing the most likely next word, again and again", "Copying a sentence from the internet", "Reading from a dictionary"], 0], "xray"),
    L("Types of AI: text, image, voice, video, data", 16, ["Which type of AI turns a voice note into text?", ["Image AI", "Voice AI", "Video AI"], 1], "prompt", { pv: "restock" }),
    L("The AI tools landscape", 18, ["Why compare the same task on different AI tools?", ["They always give the same answer", "Quality, speed and cost differ", "Only one tool works in Nigeria"], 1], "prompt", { pv: "restock" }),
    L("Prompting 1: clear instructions", 20, ['What is missing from the prompt "Write a post"?', ["Context and format", "Nothing", "The word please"], 0], "prompt", { pv: "restock" }),
    L("Prompting 2: examples and iteration", 17, ["The first answer is weak. What should you do?", ["Give up", "Give an example and ask again", "Type in capital letters"], 1], "prompt", { pv: "post" }),
    L("Giving AI your context", 15, ["How do you get AI to answer using your own price list?", ["Hope it already knows", "Give it the price list", "Ask the same question twice"], 1], "prompt", { pv: "reply" }),
    L("When AI is wrong: hallucinations and bias", 19, ['An AI "hallucination" is when AI...', ["Confidently states something false", "Refuses to answer", "Runs slowly"], 0], "hunt"),
    L("Checking AI's work", 13, ["Before sending an AI answer to a customer, you should...", ["Send it quickly", "Check facts, prices and names", "Make it longer"], 1], "hunt"),
    L("Privacy, safety and ethics", 14, ["Which is not safe to paste into a public AI tool?", ["Ideas for a sale post", "A customer's bank details", "A list of post topics"], 1], "safe"),
    L("AI for images, voice and video", 22, ["AI made a flyer with a wrong price. Who is responsible?", ["The AI tool", "You", "Nobody"], 1], "prompt", { pv: "post" }),
    L("Your personal AI toolkit", 12, ["What goes in your personal AI toolkit?", ["Prompts and templates that worked for you", "Every AI app you can find", "Your passwords"], 0], "prompt", { pv: "reply" }),
  ] },
  L2: { code: "L2", n: 2, name: "Agentic AI", cert: "Mafoh Agentic AI", lessons: [
    L("From chatbot to agent", 15, ["What can an agent do that a chatbot can't?", ["Answer questions", "Plan steps and use tools to finish a task", "Use nicer words"], 1], "agent"),
    L("Anatomy of an agent", 14, ["Which of these are parts of an agent?", ["Goal, tools, memory and steps", "A screen and a keyboard", "A phone number"], 0], "agent"),
    L("Workflows vs agents", 12, ["Sending the same report every Friday is a...", ["Workflow", "Agent", "Neither"], 0], "agent"),
    L("Automation basics: triggers and actions", 18, ["In 'when a form is filled, send an email', the form is the...", ["Action", "Trigger", "Agent"], 1], "agent"),
    L("Connecting AI to apps", 16, ["Why connect AI to your apps?", ["So it can read and act on your real information", "To make the apps slower", "The law requires it"], 0], "agent"),
    L("Build your first agent", 24, ["Your agent has 2 tools. What should you do before trusting it?", ["Test it on real requests", "Give it more tools", "Nothing"], 0], "agent"),
    L("Memory and context", 13, ["Memory lets an agent...", ["Remember earlier details", "Run without power", "Never make mistakes"], 0], "agent"),
    L("The Control Room", 15, ["Why watch every step an agent takes?", ["To see where it went wrong", "To slow it down", "It looks nice"], 0], "agent"),
    L("When agents fail", 17, ["An agent got stuck. What helps most?", ["Clearer instructions and limits", "Restarting your phone", "Paying more"], 0], "agent"),
    L("Safety: permissions and human approval", 16, ["Which action should always need your approval?", ["Sending money or refunds", "Checking the time", "Fixing spelling"], 0], "agent"),
    L("Agent teams", 14, ["In an agent team, the manager agent...", ["Splits the task and checks the work", "Does nothing", "Pays the other agents"], 0], "agent"),
    L("Agents for your work or business", 20, ["Which is a good first agent for a small business?", ["Answering stock questions", "Signing contracts", "Hiring staff"], 0], "agent"),
  ] },
  BL3: { code: "BL3", n: 3, name: "Apply it: your business", cert: "Mafoh AI for Business", business: true, lessons: [
    L("Business Map: choose your first move", 10, ["Where should you start?", ["Your top opportunity", "Everything at once", "The hardest part first"], 0], "pickopp", { mod: "Business Map" }),
    L("Safe AI for business", 14, ["A customer sends you their card number. You should...", ["Never paste it into an AI tool", "Paste it in to get help", "Share it in a staff group"], 0], "safe", { mod: "Safe AI" }),
    L("Customers A: reply guides that sound like you", 16, ["Which messages should your reply assistant hand to you?", ["Complaints and refunds", "Opening hours", "Delivery areas"], 0], "prompt", { pv: "reply", mod: "Customers" }),
    L("Customers B: test your reply assistant", 12, ["What makes a good reply guide?", ["Clear answers to your most common questions", "Long paragraphs", "Jokes in every reply"], 0], "sim", { sim: "wa", mod: "Customers" }),
    L("Marketing A: posts in your own voice", 18, ["A good post in your voice is...", ["Written the way you really talk to customers", "Full of big words", "Copied from a competitor"], 0], "prompt", { pv: "post", mod: "Marketing" }),
    L("Marketing B: a week of content", 12, ["Before posting AI content, check...", ["Prices, names and claims", "Only the colours", "Nothing"], 0], "sim", { sim: "cs", mod: "Marketing" }),
    L("Sales A: a clean price list", 15, ["Why give your sales assistant a clean price list?", ["So every quote is correct", "To look busy", "It makes no difference"], 0], "prompt", { pv: "price", mod: "Sales and prices" }),
    L("Sales B: test your sales bot", 12, ["A buyer asks for more discount than you allow. Your assistant should...", ["Hold your limit politely", "Agree to anything", "Stop replying"], 0], "sim", { sim: "sb", mod: "Sales and prices" }),
    L("Your week with AI", 14, ["How do you know AI is really helping?", ["Measure time and results before and after", "Guess", "Ask a friend"], 0], "week", { mod: "Your week" }),
  ] },
};
export const LEVEL_ORDER_BIZ: LevelCode[] = ["L1", "L2", "BL3"];
export const FREE_LESSONS = 3;

export const PRACTISE = [
  { q: "Which reply is better for an angry customer?", o: ['"Calm down."', '"I\'m sorry about this. Let me check your order now and get back to you within the hour."'], a: 1, why: "Name the problem, say what you will do, and give a time." },
  { q: "Which prompt gets a better answer?", o: ['"Write a post."', '"Write a short Instagram post for my bakery\'s weekend offer, friendly tone, end with a question."'], a: 1, why: "Role, task, context and format make the answer fit you." },
  { q: "Which AI answer should you double-check first?", o: ['"Here are 3 ideas for a sale post."', '"Your competitor sells this for ₦3,500."'], a: 1, why: "Facts and numbers are where AI most often gets things wrong." },
  { q: "Which task is safer to hand to AI first?", o: ["Drafting replies that you check before sending", "Sending money to suppliers on its own"], a: 0, why: "Start where you can check the work before anything happens." },
];

export const SORTS = {
  myths: { title: "Myth or fact?", sub: "Sort each statement.", labels: ["Myth", "Fact"], items: [["AI understands feelings the way people do", 0], ["AI can draft a message in seconds", 1], ["AI is always right", 0], ["AI works better when you give it context", 1]] as [string, number][] },
  safe: { title: "Safe to paste or not?", sub: "Would you paste this into a public AI tool?", labels: ["Not safe", "Safe"], items: [["A customer's phone number and address", 0], ["Ideas for a sale post", 1], ["Your bank login code", 0], ["Your public price list", 1], ["A staff member's medical note", 0]] as [string, number][] },
  flow: { title: "Workflow or agent?", sub: "Workflows follow fixed steps. Agents decide what to do next.", labels: ["Workflow", "Agent"], items: [["Send a weekly report every Friday", 0], ["Answer customer questions about stock", 1], ['Book a meeting when a client replies "yes"', 0], ["Plan the cheapest delivery route each morning", 1]] as [string, number][] },
};
export type SortKey = keyof typeof SORTS;

export const HUNT = {
  intro: 'You asked AI: "How do I register a small business in Nigeria?" Tap the claims that are false.',
  claims: [["You can register a business name with the CAC online.", false], ["Registration is free for every business.", true], ["A business name and a limited company are exactly the same thing.", true], ["Keep records of your sales from the first day.", false]] as [string, boolean][],
  tip: "Registration has fees, and a business name is not the same as a limited company. Always check facts like these with an official source.",
};

export const PROMPTS = {
  restock: { task: "Write a WhatsApp message telling customers {prod} is back in stock.", open: ["Hello.", "Good news from {biz}!", "Hi there! Good news from {biz}."], mid: ["{Prod} is available now.", "{Prod} is back in stock, and we deliver in town from ₦1,500."], close: ["Please buy it.", "Want us to keep one for you?"] },
  post: { task: "Write an Instagram post for {biz}'s offer this week.", open: ["We have an offer.", "This week at {biz}:", "Treat yourself this week at {biz}:"], mid: ["Buy now.", "buy 2 and get 10% off {prod}. Offer ends Sunday."], close: ["Thank you.", "Tag a friend who needs this."] },
  reply: { task: 'Write the reply-guide answer for "Do you deliver?"', open: ["Yes we deliver.", "Thanks for asking!", "Hi, thanks for asking!"], mid: ["There is a fee.", "Yes, we deliver in town from ₦1,500, same day if you order before 2 pm."], close: ["OK.", "Would you like to place an order?"] },
  price: { task: "Turn your price notes into a clean list your sales bot can use.", open: ["noodles 9500 rice 12000 oil 3800", "{biz} price list:", "{biz} price list (updated this week):"], mid: ["sugar also", "Carton of noodles: ₦9,500 · Bag of rice (5kg): ₦12,000 · Groundnut oil (1 litre): ₦3,800"], close: ["call me", "Delivery in town from ₦1,500. Pay by transfer or on delivery."] },
};
export const PCHIPS: [string, string, string][] = [["role", "Role", "Tell AI who it is"], ["ctx", "Context", "Facts it needs"], ["fmt", "Format", "Shape of the answer"], ["ex", "Example", "Show the style you want"]];
export const XRAY = { sentence: "Thank you for shopping with us. We hope to see you", words: [["again", 62], ["soon", 21], ["tomorrow", 9], ["never", 1]] as [string, number][] };

/** Simulate step: a task from the owner's week, with minutes before and with AI. */
export const SIMTASK: [string, [number, number], [number, number]][] = [["Reply to 10 customer messages", [25, 35], [8, 12]], ["Write 3 social media posts", [45, 60], [15, 20]], ["Send 5 price quotes", [20, 30], [5, 10]], ["Check stock and list what to reorder", [30, 40], [15, 20]], ["Write a task list for your staff", [20, 30], [8, 12]], ["Summarise the week's sales", [40, 60], [15, 20]], ["Book 8 appointments for the week", [30, 40], [5, 10]], ["Remind 5 customers who owe you", [30, 45], [5, 10]], ["Write 3 messages to find new customers", [40, 60], [10, 15]], ["Plan today's deliveries", [30, 45], [10, 15]], ["Prepare an order for your supplier", [25, 35], [8, 12]], ["Answer 3 complaints well", [30, 45], [10, 15]], ["Sort this week's receipts", [45, 60], [10, 15]], ["Update prices on your website", [30, 45], [5, 10]], ["Message 10 past customers", [40, 60], [8, 12]], ["Decide what to restock next week", [45, 60], [15, 20]], ["Your own task", [30, 45], [10, 15]]];

/** Placement assessment (spec 4, prototype PLACE). score:null questions are not scored. */
export const PLACE: { q: string; opts: string[]; a?: number; many?: boolean; pre?: "ai" }[] = [
  { q: "How often do you use AI tools?", opts: ["Never", "Sometimes", "Daily"], pre: "ai" },
  { q: "Which of these have you used?", opts: ["ChatGPT", "Gemini", "Claude", "Meta AI", "None of these"], many: true },
  { q: 'What is an AI "hallucination"?', opts: ["When AI confidently states something false", "When AI refuses to answer", "When AI runs out of memory"], a: 0 },
  { q: "Which prompt will give a better answer?", opts: ['"Write a post."', '"Write a short Instagram post for my shop\'s weekend offer, friendly tone, end with a question."'], a: 1 },
  { q: "Which task is AI not good at on its own?", opts: ["Drafting a polite message", "Knowing your private prices without being told", "Summarising a long document"], a: 1 },
  { q: "What is an AI agent?", opts: ["A chatbot that only answers questions", "AI that can plan steps and use tools to get a task done", "A person who sells AI software"], a: 1 },
  { q: "Which of these could an agent do on its own?", opts: ["Check stock, reply to a customer and log the order", "Decide your staff salaries", "Sign a contract for you"], a: 0 },
  { q: "Which part of your business would benefit most from AI first?", opts: ["Answering customers", "Marketing posts", "Prices and orders", "Bookkeeping"] },
];

/** Recommended level from placement answers (prototype scorePlace, business mode). */
export function scorePlacement(ans: Record<string, number | number[] | undefined>): LevelCode {
  const ok = (i: number) => ans[i] === PLACE[i].a;
  const b = [2, 3, 4].filter(ok).length + (ans.task === 1 ? 1 : 0);
  const a = [5, 6].filter(ok).length;
  return b < 3 ? "L1" : a < 2 ? "L2" : "BL3";
}

/** Challenge: 5 questions spread across the level (prototype pickQs). */
export function challengeLessonIndexes(n: number): number[] {
  return [...new Set([0, Math.floor(n * 0.25), Math.floor(n * 0.5), Math.floor(n * 0.75), n - 1])];
}
export const PASS_MARK = 4;
