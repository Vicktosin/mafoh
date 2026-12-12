/**
 * Checked creator videos, embedded from YouTube (nothing is uploaded or stored).
 * Source: Mafoh_Checked_Videos_v3.1 (main, second and backup picks, each checked against its full transcript).
 *
 * The seed fills a lesson from this list only while the lesson still has its placeholder video,
 * so anything changed in admin is never overwritten.
 *
 * level + order: the lesson's level code and 0-based position in that level (see curriculum.ts).
 * role: main plays first · second plays after main · backup / second_backup stay hidden until
 *       admin marks the main / second video unavailable.
 * note: shown to learners under the video, for points the video does not cover.
 */
import type { LevelCode } from "./curriculum";

export type VideoRole = "main" | "second" | "backup" | "second_backup";
export interface VideoPick { level: LevelCode; order: number; role: VideoRole; id: string; title: string; channel: string; start: string; end: string; note?: string }

const v = (level: LevelCode, order: number, role: VideoRole, id: string, title: string, channel: string, start: string, end: string, note?: string): VideoPick =>
  ({ level, order, role, id, title, channel, start, end, note });

const BIAS = "AI can also be out of date. It may not know about new prices, exchange rates, fuel costs or new rules, so check anything that changes often. AI can also be unfair. It learns from text written by people, so it can repeat their stereotypes, for example about who is a nurse or who is a boss. Read what AI writes about people, prices and customers before you use it, and change anything that treats a group unfairly";
const DATA_LAW = "Never paste bank or card numbers, PINs, passwords, BVN or NIN, or a customer's full name with their phone number or address into an AI tool. Remove or change names first. Claude and Gemini have similar privacy settings to the ones in this video, so check them too. Most countries have a data protection law, for example the NDPA in Nigeria, the Data Protection Act in Kenya and Ghana, POPIA in South Africa and the GDPR in Europe. They share the same basics: only collect the customer details you need, keep them safe and tell customers what you do with them. Be honest too. If AI wrote a message or made a picture for your business, say so when a customer asks";
const VOICE = "Use your own product photos where you can. Upload a clear photo and ask AI to change only the background. Do not copy other brands' logos or characters, or a famous artist's style. Make your own look. Only use a real person's face or voice with their clear permission, and tell people when a picture, voice or video is made by AI. AI can also make voice. You can turn text into speech for a voice note or a short ad, and turn recordings into text. Model names and free limits change often, so your screen may look a little different";
const CONTEXT = "AI does not know your prices, opening hours or rules until you tell it. Write a short business brief with your prices, hours, delivery areas, payment details and how you like to talk to customers. Put it in the project instructions or files, not a joke rule like the cookie emoji. On ChatGPT or Gemini you can paste the same brief at the start of a chat or save it in your settings under custom instructions. Update it when your prices change";
const CHECKING = "Before you send anything AI wrote, read it all the way through. Check prices, dates, phone numbers and amounts against your own records, like your price list, stock book or receipts. You do not need special tools. Asking a second AI app, or a person you trust, is enough for most daily work. For anything about money, the law or a promise to a customer, ask a person before you act";
const SCAMS = "If someone calls or sends a voice note asking you to send money fast, even if they sound like your boss, a family member or a supplier, stop. Call them back on the number you already have saved. Agree a secret word with family and staff for emergencies. Be honest yourself too, and never use AI to copy another person's face or voice without their permission";
const FLOW = "Flow uses credits. You get only a few for free, and you may need a paid Google AI plan or find it is not offered in your country yet. Plan your video in text first, because changing text is free. Only make an avatar of yourself, or of someone who has clearly agreed. Tell customers when an ad is made with AI";
const VOICE_STUDIO = "This video shows how to make a voice with AI, free within daily limits. Only copy someone's voice with their clear permission, and tell people when a voice is made by AI";
const WHAT_AI = "This video is from 2023. Bard, which it mentions, is now called Gemini. AI is very good at drafting, summarising, giving ideas and translating. It is weak at facts it was not given, and it cannot make judgement calls for you. If AI gets something wrong, you are still the one responsible. Always check before you send or sign";
const WHAT_AI_BACKUP = "This video explains what AI is, but not what it gets wrong. AI can sound sure and still be wrong. It can make up facts, names and numbers. Use it for drafts, summaries, ideas and translations, then check the result yourself";
const PREDICT = "AI picks the next most likely words. It does not look up a fact and check it. That is why it can sound very sure and still be wrong. A smooth, confident answer is not proof. Check names, numbers, dates and prices yourself";
const TYPES = "This video is from early 2024, so the model names are old. The types of AI are the same today. When it says \"Einstein in your basement\", it means a very clever helper you can ask anything. Text: ChatGPT, Gemini, Claude or Meta AI in WhatsApp. Images: Canva, or the image tool in ChatGPT or Gemini. Voice and notes: speak to the Gemini or ChatGPT app. Free versions are enough to start. Pay only when you hit a limit you feel every week. Video and voice use a lot of data. Use Wi-Fi for those when you can, and text chat when data is tight";
const PROMPT1 = "A prompt is simply the message you type to the AI. Say what you want done, give the background, and say how the answer should look";
const PROMPT2 = "The video calls these role prompts \"agents\". In this course, an agent means AI that takes actions for you. Here it simply means giving the AI a role, like \"act as a hiring manager\". Keep your best prompts in a note on your phone so you can reuse them. If the answer is not right, just tell the AI what to change: shorter, warmer, simpler";
const FOLLOW_UPS = "The same idea works after the booking. Ask AI to write your reminder and \"come back\" messages in your own words, and check each one before it goes out. A records agent can keep your orders, invoices and deadlines, like rent, tax and licence renewals, in one list and remind you a week before each one. Keep your approval on for anything that sends money or makes a promise";

// Gap lessons: picks found later (clip at least 75% on topic, checked against the full transcript); the note covers the rest.
const DELEGATE = "The video uses three words. Automation means AI does the task. Augmentation means you and AI do it together. Agency means AI acts for you. A quick check before you hand a task to AI. Give it to AI when the task repeats, a mistake is easy to fix and you will read the result, like drafting a post, a reply or a summary. Keep it yourself when it involves money, a promise, private details or an important relationship, like setting a price for a big order or answering an angry customer. Either way you stay in the loop: AI drafts, you decide";
const TOOLKIT = "You do not need paid tools for this. Keep your best prompts in the Notes app on your phone or in a WhatsApp chat with yourself, and paste them when you need them. Your phone can also type a long prompt from a short code. On iPhone go to Settings, General, Keyboard, Text Replacement. On Android with Gboard, add a shortcut in your personal dictionary. Pick one or two AI tools and get good at them before you try new ones";
const AGENT_FIX = "Some words from the video: a loop is when an agent repeats the same step again and again. A tool is an action the agent can take, like sending a message. To test an agent, write 5 to 10 real messages your customers send, run them, and check each answer. When one goes wrong, change one thing in the instructions, then run all the tests again. Most tools let you set a limit on steps or retries. Turn it on, so a stuck agent stops instead of running up your bill";
const AGENT_TEAMS = "When the video says \"harness\", it means the set-up around the agent: its instructions, its tools and its checks. Two words from the video: an agent's \"desk\" or context window is everything it can keep in mind while it works, and tokens are the pieces of text you pay the AI company for, so a team that passes lots of messages costs more. In a small business that usually means one well-instructed agent first, and a second agent only for a separate job, like checking orders before they go out";
const AGENT_TEAMS_IBM = "The video says teams of agents always do better. That isn't true. For most small-business jobs, one well-instructed agent is cheaper and easier to check. Start with one agent. Split the work into a team only when one agent has too many different jobs. Teams are not always better: every handoff is a chance for a detail to get lost, so a manager agent should check the work before anything reaches a customer";
const PRICE_LIST = "To make a clean price list with AI, paste your items and prices as they are, even if messy. Ask it to turn them into a neat table with item, size and price. Check every price yourself. Then put the clean list into your WhatsApp catalog and the agent's purchasing information, so it quotes the right prices. AI should never set or change your prices. You decide them, AI only tidies them up";
const META_COST = "Before you switch it on, check what it costs on your account. In the WhatsApp Business app it is free up to a limit. After that, Meta asks you to pay for a Meta One plan or wait for the limit to reset. It is not on every account yet. The agent cannot bargain. It can only share your prices, so add the instruction \"Never give a discount. Pass discount requests to me.\" Give it a name that shows it is an AI helper, like \"Ada, Kemi's AI assistant\". Test it with a few chats first";

// Level 2 notes (from the transcript review)
const L2N = {
  "CHATBOT_AGENT": "A chatbot answers. An agent acts. It uses tools, like your email, your calendar or your order sheet, to get a job done. Think of a shop: a chatbot tells a customer your opening hours, but an agent can check the order, update the sheet and send the delivery message",
  "AGENT_PARTS": "The video uses a website error as its example. Picture your own business instead. Skills are the agent's instructions: the steps to follow. MCP is how it plugs into your apps, its tools. RAG means it looks up your own documents, like your price list. Memory is what it learned from past jobs. Two parts the video skips: the trigger, which is what starts the agent (a new message, an order, a time of day), and limits, which are the things it must never do without asking you",
  "RULES": "A \"business rule\" is a fixed workflow: the same steps every time. \"Deterministic\" means the same input always gives the same answer",
  "ZAPIER": "Every automation has a trigger, which is what starts it (a form, a message, an order), and actions, which are what it does next. A condition is a fork in the road, like \"50 cookies or more goes to the sales team\". This Zapier feature needs a paid plan and early access, so watch it for the idea. You can build the same trigger and actions in an ordinary Zap. Triggers can also be a time, like \"every Monday at 8am\". Most tools call this a schedule",
  "TRIGGERS": "A trigger starts the work. An action is what happens next. Some tools also let you add a condition, like \"only if the order is over ₦50,000\"",
  "TOOLS_SAFE": "A tool is an action you let the agent take, like reading your orders or sending a WhatsApp message. Give each agent only the tools its job needs. Start with \"read only\" or \"draft only\", so the agent prepares and you press send. Anything that sends a message to a customer, spends money or deletes something should need your approval first. Ignore the parts about credentials and wrappers: those are for software builders",
  "MCP_API": "You won't need to build an MCP server. In no-code tools you just switch on a connection, like Gmail or Google Sheets. Notice the \"send email\" and \"cancel order\" tools in the example. Tools like these change things for real, so keep them behind your approval",
  "KNOWLEDGE": "The bot doesn't read all your files every time. It searches them for the few lines that match the customer's question. That's why clear, short documents work best. Good sources: an up-to-date price list, delivery and refund policies, and an FAQ in plain words. Bad sources: old price lists, blurry photos of documents, and long chats with mixed-up facts. Test it with a question your documents can't answer. It should say \"Sorry, I don't know\", not guess",
  "KNOWLEDGE_BASE": "Your knowledge is the agent's memory of your business. Keep each page short and about one thing, like delivery areas, prices or returns. When something changes, update the page the same day",
  "MEMORY": "Inside one chat, the AI remembers what's on the screen. That's its short-term memory, and it has a size limit, so very long chats start to lose early details. Across chats it only keeps a few saved facts about you. That's its long-term memory. You can see and delete those saved facts in your settings. Don't let it remember customers' phone numbers, bank details or anything private. Many tools also have \"projects\", which keep the memory for one job separate from everything else",
  "FIRST_AGENT": "This one answers questions but can't act yet. That's a safe first agent. Once your tests pass, you can give it one tool at a time, like saving an enquiry to a sheet. Write 5 to 10 real messages your customers send, plus one rude or tricky one, and run them after every change",
  "FIRST_AGENT_COWORK": "Skip 4:02 to 5:29. It's an advert. This needs a paid Claude plan on a computer. For your shop, swap the news example for something like \"every morning, list yesterday's unanswered customer messages\"",
  "WATCHING": "Most no-code tools keep a run history or activity log: a list of every time the agent ran, what it read, what it did and what it answered. Open it every day at first. Know where the off switch is before you turn an agent on, and keep your approval step for anything that goes to a customer",
  "OBSERVE": "\"Observability\" just means being able to see what your agent did and why. In your tool, that's the run history: what came in, what the agent decided and what it sent out",
  "REVIEW_CHATS": "Once your agent is live, read 10 to 20 of its real conversations every week or two. Mark each one: nailed it, close, or not quite. Fix one or two things at a time, then check again. If you work alone, that's fine. You don't need a team to do this",
  "INJECTION": "The middle part is about how AI companies build defences. You can skip it. What you can do: give the agent only the tools it needs, make it ask you before it sends anything or spends money, and set a daily limit on how many steps or messages it can run",
  "INJECTION_IBM": "You won't need to build the \"firewall\" in the video. What you can do is keep payments and card details away from your agent, and make it ask you before it buys or sends anything"
};

// Level 3 and 4 notes (from the transcript review)
const L34N = {
  "REPLY_GUIDE": "This is Meta's own AI agent inside the free WhatsApp Business app. It may not show on every account yet. Your reply guide is the most important part. Under \"Respond to customer questions\", copy in your 10 most common questions with the answers you really send. Write them the way you talk. Under \"Instructions\", add your rules, like \"Never promise a delivery date\" or \"Pass refunds to me\". Only let it learn from your past chats if they are polite and up to date",
  "FASTBOTS": "This uses FastBots, a paid tool. It links to WhatsApp through Meta's business platform, which can charge per message once you pass the free amount. Try the free AI agent in the WhatsApp Business app first",
  "TEST_REPLY": "In the WhatsApp Business app, tap \"Test your AI\" and chat with it like a customer. Try your 3 most common questions, one question it should not answer, a full order, and an angry customer. Fix your instructions and test again. Then let it answer only new chats or ad chats for a few days, and read every reply. You can tap \"Respond manually\" to take over any chat",
  "TEST_SHORT": "Always test two kinds of question: one your information answers, and one it does not. For the second, the bot should say it does not know and pass the chat to you, not guess",
  "VOICE_POSTS": "Paste 3 of your real posts or WhatsApp messages into ChatGPT, one at a time, and ask: \"Analyze this text for tone of voice and style.\" Keep the words that keep coming up. That is your voice. Start every post request with \"My brand voice is …\" and read each draft out loud before you post",
  "WEEK_POSTS": "Swap in your own business: your products, your customers' real questions and 3 real moments from your week. AI drafts the week. You check every price and promise before anything goes out",
  "CALENDAR": "Change \"for April\" to \"for next week\" and your own products. Then check every caption for wrong facts, prices or promises before you schedule it",
  "REVIEWS": "Most of this works by hand: send the review request yourself on WhatsApp within a day of the sale, and one reminder at most. Replying to reviews shows customers you care. Whether it helps your Google ranking is not confirmed. Read every AI-drafted reply before you post it",
  "HANDOVER": "Let the agent act alone on safe questions like hours, prices and location. Make it ask you first before refunds, discounts, exceptions or anything that sends money. Tell your staff what the agent can promise, and tell customers they are chatting with an AI helper",
  "TELL_CUSTOMERS": "Start every AI chat with a line like \"Hi, I'm Kemi's AI helper. Type 'person' to reach the team\""
};

export const VIDEO_PICKS: VideoPick[] = [
  // Level 1
  v("L1", 0, "main", "-J3YJxNnzDc", "Five things you really need to know about AI", "BBC", "0:00", "5:22", WHAT_AI),
  v("L1", 0, "backup", "y6rz71ZBcrU", "What Exactly Is Artificial Intelligence? (And How Does It Really Work?)", "History of Simple Things", "1:01", "7:46", WHAT_AI_BACKUP),
  v("L1", 1, "main", "LPZh9BOjkQs", "Large Language Models explained briefly", "3Blue1Brown", "0:00", "4:13", PREDICT),
  v("L1", 1, "backup", "005JLRt3gXI", "Why do AI models hallucinate?", "Anthropic", "0:07", "4:46", PREDICT),
  v("L1", 2, "main", "2IK3DFHRFfw", "Generative AI in a Nutshell", "Henrik Kniberg", "5:24", "8:16", TYPES),
  v("L1", 3, "main", "EljzyfdYkrc", "Lesson 4: A closer look at Delegation | AI Fluency: Framework & Foundations Course", "Anthropic", "0:00", "5:49", DELEGATE),
  v("L1", 3, "backup", "_eB_cEjv9Xs", "5 Things Small Businesses Should NOT Use AI For", "Plus 1 Technology", "0:00", "3:42", DELEGATE),
  v("L1", 4, "main", "o3qfL2fcSx4", "Google's 6 Hour Prompt Engineering Course in 10 Minutes", "Parker Prompts", "0:23", "2:17", PROMPT1),
  v("L1", 4, "backup", "7pwvukgFMPI", "Give me 15 MINS and I'll teach you the AI Prompting Skills Most People Take 2 Years To Learn", "AI Founders", "1:19", "5:27", PROMPT1),
  v("L1", 5, "main", "o3qfL2fcSx4", "Google's 6 Hour Prompt Engineering Course in 10 Minutes", "Parker Prompts", "2:17", "10:37", PROMPT2),
  v("L1", 5, "backup", "9qdgEBVkWR4", "Discover Few-Shot Prompting", "Google", "0:00", "4:31", PROMPT2),
  v("L1", 6, "main", "w7_yWjYyxjE", "How to Use Claude Projects (Full Tutorial)", "Kevin Stratvert", "0:00", "4:58", CONTEXT),
  v("L1", 6, "backup", "4kUNx1Yq_x0", "How I Organise ChatGPT Projects to Get Better Results", "MinorCo", "2:44", "5:31", CONTEXT),
  v("L1", 7, "main", "005JLRt3gXI", "Why do AI models hallucinate?", "Anthropic", "0:00", "4:47", BIAS),
  v("L1", 7, "backup", "f7GOf-dg7WI", "Why AI Gets It Wrong: Hallucinations, Sycophancy & Bias Explained", "Kourosh Parand", "0:00", "3:46", BIAS),
  v("L1", 8, "main", "iG8RgVVMYcU", "How to Fact Check AI Outputs", "Joshua Ebner", "3:27", "12:14", CHECKING),
  v("L1", 8, "backup", "cUUei_rH5Os", "How to Fact-Check AI: Verify Claims, Citations, and Sources", "Prof. Ghassemi", "0:00", "15:41", CHECKING),
  v("L1", 9, "main", "M1Cw1hXlZ5k", "Is ChatGPT Sharing Your Data? 6 Settings To Protect Your Privacy", "Privacy International", "0:00", "5:04", DATA_LAW),
  v("L1", 9, "second", "Y3yrAm5LsNI", "Deepfakes & AI Scams: How to Spot Them and Stay Safe", "NZCS", "0:00", "2:58", SCAMS),
  v("L1", 10, "main", "EqEdnI3B23g", "ChatGPT Image Generator Tutorial (Exact Prompts I Use)", "Jake Dawson", "0:30", "13:06", VOICE),
  v("L1", 10, "second", "0vQ7UEe7rLg", "How to Use Google Flow (Step-by-Step Tutorial)", "Kevin Stratvert", "0:00", "9:02", FLOW),
  v("L1", 10, "second_backup", "shpOEg__ICo", "Create FREE Realistic AI Voices with Google AI Studio", "Kevin Stratvert", "0:00", "5:28", VOICE_STUDIO),
  v("L1", 11, "main", "j63bBK_ct-M", "You're Not Behind: Become AI-Native (without the overwhelm)", "Jeff Su", "0:30", "9:59", TOOLKIT),
  v("L1", 11, "backup", "f3IeLIT_HRc", "Why You Need an AI Prompt Library Now & How to Build One", "Marketing Explained", "0:00", "6:29", TOOLKIT),

  // Level 2
  v("L2", 0, "main", "P5sKKnWCvzk", "You're Not Behind (Yet): Learn AI Agents in 13 Minutes", "Sandeep Swadia", "0:31", "9:30", L2N.CHATBOT_AGENT),
  v("L2", 0, "backup", "orx8LLG1_hI", "I Wish Someone Had Explained What an AI Agent Actually Is", "Cal Hyslop", "0:00", "6:22"),
  v("L2", 1, "main", "X4FVEEegCbk", "Skills vs MCP vs RAG vs Memory: What AI Agents Need to Know", "IBM Technology", "0:00", "9:11", L2N.AGENT_PARTS),
  v("L2", 2, "main", "i1ZmNUbRGD4", "AI Agents vs Business Rules: Which Should Make Decisions?", "IBM Technology", "0:00", "10:25", L2N.RULES),
  v("L2", 2, "backup", "_ZqSFVi6UDY", "Knowing When Not to Use AI: AI Agents vs Rules vs ML", "IBM Technology", "0:00", "10:35", L2N.RULES),
  v("L2", 3, "main", "3D_oZSUFhzI", "How to Use Zapier Next Gen Zaps (Step-by-Step Tutorial)", "Kevin Stratvert", "1:15", "7:00", L2N.ZAPIER),
  v("L2", 3, "backup", "NQ9TW_ciqCA", "AI Automation for Beginners | Learn Triggers, Actions & Workflows", "Lokesh Automates", "0:00", "3:31", L2N.TRIGGERS),
  v("L2", 4, "main", "gNzgxEhurNA", "How to Give AI Agents Tool Access Safely", "CyberRiderX", "0:00", "8:13", L2N.TOOLS_SAFE),
  v("L2", 4, "backup", "7yNvsFrwpp0", "MCP vs API Explained: Do We Still Need API After MCP?", "Cloud X Berry", "0:00", "6:42", L2N.MCP_API),
  v("L2", 5, "main", "3vWIfCpwlEA", "Build a Free AI Chatbot in Minutes (No Coding Required)", "Kevin Stratvert", "1:03", "5:10", L2N.KNOWLEDGE),
  v("L2", 5, "backup", "0EZR5FY7Yp4", "How to Build a Knowledge Base for AI", "Customerly", "0:33", "3:41", L2N.KNOWLEDGE_BASE),
  v("L2", 6, "main", "cEEw1AbeysI", "My AI Remembers Everything", "Jeff Su", "0:00", "3:55", L2N.MEMORY),
  v("L2", 7, "main", "hoBW-5LrSiY", "Build an AI Assistant in ChatGPT to Answer Customer Questions", "Cup of Concepts", "0:35", "9:38", L2N.FIRST_AGENT),
  v("L2", 7, "backup", "7ReHiROdPbE", "Build Your First AI Agent in 10 Minutes: No Coding", "The Tech Girl", "0:00", "9:31", L2N.FIRST_AGENT_COWORK),
  v("L2", 8, "main", "cmEJ-5zYKHA", "Why AI Agents Need A Human in the Loop Now", "IBM Technology", "0:00", "7:27", L2N.WATCHING),
  v("L2", 8, "backup", "UjQBgwTcvng", "Rogue AI Agents: How AI Observability Builds Autonomous Trust", "IBM Technology", "0:00", "4:48", L2N.OBSERVE),
  v("L2", 9, "main", "D37Ijn2o5U0", "Why Agentic AI Fails: Infinite Loops, Planning Errors, and More", "IBM Technology", "1:33", "12:30", AGENT_FIX),
  v("L2", 9, "backup", "rMd6yUwaCPg", "How to approach testing your AI Agent", "Fin", "0:00", "5:47", L2N.REVIEW_CHATS),
  v("L2", 10, "main", "KDcayRssGbw", "Prompt Injection, Clearly Explained", "ByteByteGo", "0:00", "5:24", L2N.INJECTION),
  v("L2", 10, "backup", "5ZA1lTxTH3c", "Securing AI Agents: How to Prevent Hidden Prompt Injection Attacks", "IBM Technology", "0:00", "10:08", L2N.INJECTION_IBM),
  v("L2", 11, "main", "nYcTd6dMEWA", "One Agent or Many? When Multi-Agent Teams Help (and When They Don't)", "Agentic AI Hub", "0:00", "7:30", AGENT_TEAMS),
  v("L2", 11, "backup", "sWH0T4Zez6I", "Multi Agent Systems Explained: How AI Agents & LLMs Work Together", "IBM Technology", "0:00", "7:44", AGENT_TEAMS_IBM),

  // Level 3 (the document checked each pair for both A and B; A and B get different videos so learners do not watch the same one twice)
  v("BL3", 2, "main", "x0w1lqa-seI", "Meta Business Agent for WhatsApp Business | Complete Setup Guide", "GreenAds Global", "0:00", "4:32", L34N.REPLY_GUIDE),
  v("BL3", 2, "backup", "DZrYkII7Kvs", "I Built a WhatsApp Chatbot That Knows My Business", "Jason West", "0:31", "4:28", L34N.FASTBOTS),
  v("BL3", 3, "main", "BNSMLOM-rmQ", "Meta Business Agent: How to Set Up Meta's WhatsApp AI Agent (Step by Step)", "ChatMaxima", "8:00", "9:45", L34N.TEST_REPLY),
  v("BL3", 3, "backup", "3vWIfCpwlEA", "Build a Free AI Chatbot in Minutes (No Coding Required)", "Kevin Stratvert", "8:43", "9:35", L34N.TEST_SHORT),
  v("BL3", 4, "main", "4B9VMQFrKQE", "Using ChatGPT to Create Brand Voice Guidelines", "Brittany Miller", "0:28", "9:00", L34N.VOICE_POSTS),
  v("BL3", 4, "backup", "Cnv3iXzVa-U", "How to Write a Week of Social Posts with ChatGPT", "Small Biz Prompt Playbook", "0:00", "4:25", L34N.WEEK_POSTS),
  v("BL3", 5, "main", "Cnv3iXzVa-U", "How to Write a Week of Social Posts with ChatGPT", "Small Biz Prompt Playbook", "0:00", "9:28", L34N.WEEK_POSTS),
  v("BL3", 5, "backup", "kMXf7Srq8xc", "Create a Content Calendar in 10 minutes", "Social Sam", "1:52", "6:35", L34N.CALENDAR),
  // Sales A and B share one video, split by time (like Prompting 1 and 2): A teaches the bot your products, prices and policies; B sets its rules, tests it and hands over
  v("BL3", 6, "main", "Su9mdm7gL1w", "Automate Your WhatsApp Business: Close Deals 24/7 with Free Meta AI", "Favour Kemjii Okoro", "0:57", "5:42", PRICE_LIST),
  v("BL3", 7, "main", "Su9mdm7gL1w", "Automate Your WhatsApp Business: Close Deals 24/7 with Free Meta AI", "Favour Kemjii Okoro", "5:41", "13:30", META_COST),

  // Level 4 (draft until next year)
  v("L4", 2, "main", "sRHFAVIy7XM", "3 AI Tools That Help a Small Business Book Appointments and Send Reminders Automatically", "Everyday Explained", "0:00", "10:05", FOLLOW_UPS),
  v("L4", 2, "backup", "LrRHSnuMMk0", "Get 5-Star Reviews on Autopilot With FREE AI Tools (Step by Step)", "Business AI in Plain English", "0:00", "5:30", L34N.REVIEWS),
  v("L4", 5, "main", "4elyC2Njt0Y", "Can a Small Business Trust an AI Chatbot With Customers?", "Practical AI & Money", "0:00", "9:48", L34N.HANDOVER),
  v("L4", 5, "backup", "e8E0SoRjueI", "How to Tell Customers They're Talking to AI on Social Media Without Losing Trust", "B Squared Media", "9:17", "15:01", L34N.TELL_CUSTOMERS),
];

export const toSeconds = (t: string) => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
