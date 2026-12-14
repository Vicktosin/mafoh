/**
 * Curriculum defaults (spec 6), ported from the prototype's LEVELS and lab data.
 * Seeded into the database as drafts with placeholder video segments; the content team
 * replaces videos and questions in the Content studio.
 */

export { LEVELS, LEVEL_ORDER, HABITS, type LevelCode, type LabType, type LessonDef, type LevelDef, type Habit, type VideoBrief } from "./curriculum";
import type { LevelCode } from "./curriculum";

/** Levels with lessons learners can take now (Level 4 is added when published). */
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
  worksafe: { title: "Safe to paste at work?", sub: "Would you paste this into a public AI tool without your company's approval?", labels: ["Not safe", "Safe"], items: [["A client contract with bank details", 0], ["Ideas for a team training plan", 1], ["A colleague's salary and medical leave", 0], ["A public job advert you are applying to", 1], ["This quarter's unreleased sales figures", 0], ["Your own CV, with your phone number removed", 1]] as [string, number][] },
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
  email: { task: "Reply to a client who asks when their order will arrive. Delivery is on Friday.", open: ["ok.", "Good morning Mr Bello,", "Good morning Mr Bello, thank you for your patience."], mid: ["It will come soon.", "Your order leaves our warehouse on Wednesday and will reach you by Friday."], close: ["Bye.", "I will send the waybill number as soon as it leaves. Kind regards."] },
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
