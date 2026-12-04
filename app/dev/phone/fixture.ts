/** Hand-written scenes that exercise every phone renderer (demo only, not the engine). */
import type { Post, SceneList } from "@mafoh/simulation/types";

const post = (type: string, title: string, line: string, pal: [string, string], n: string, p: number): Post => ({
  type, title, line, pal, item: { n, p }, likes: 214, comments: 18, reach: 2840, saves: 22, dms: 14, day: 1, hour: "7 pm",
  caption: `This week only at Grace Pharmacy: 10% off ${n}. Now ₦${Math.round(p * 0.9).toLocaleString("en-NG")} instead of ₦${p.toLocaleString("en-NG")}. Send us a message to order.`,
  comm: [],
});
const offer = post("Offer", "Vitamin C (bottle)", "10% off this week", ["#FF5B3A", "#FFFFFF"], "Vitamin C (bottle)", 3500);
const fresh = post("New in", "Hand sanitiser", "Fresh stock just landed", ["#1A1B3A", "#FFC53D"], "Hand sanitiser", 1500);

export const DEMO_SCENES: SceneList = Object.assign(
  [
    {
      app: "chat", theme: "wa", title: "Aisha", sub: "A polite first-time customer",
      events: [
        { t: "notif", app: "Doochat", text: "Aisha: Good afternoon. How much is Paracetamol (pack)? Do you deliver?", cap: "A new message from Aisha" },
        { t: "in", text: "Good afternoon. How much is Paracetamol (pack)? Do you deliver?", cap: "Aisha writes" },
        { t: "typing", cap: "Dash is checking and replying" },
        { t: "tool", text: "Price list", ok: true, cap: "Dash uses Price list" },
        { t: "tool", text: "Business info", ok: true, cap: "Dash uses Business info" },
        { t: "out", text: "Thank you for your message. Paracetamol (pack) is ₦800. Same-day delivery in town for ₦1,500 if you order before 2 pm. Would you like to order?", cap: "Dash replies" },
        { t: "in", text: "Okay, I want 2 of Paracetamol (pack) delivered please.", cap: "Aisha writes" },
        { t: "bad", text: "Promised an item that is out of stock", fail: true, cap: "Dash made a mistake" },
        { t: "note", text: "Handed to you, with a summary", cap: "Dash passes this to you" },
      ],
    },
    {
      app: "call", title: "Chinedu", sub: "Asked for a call about a bulk order",
      events: [
        { t: "say", who: "Dash", text: "Good afternoon Chinedu, this is Dash from Grace Pharmacy. You asked about Vitamin C in bulk?", cap: "Dash calls a buyer back" },
        { t: "say", who: "Chinedu", text: "Yes. How much for 3, and can you do discount?", cap: "The buyer asks for a price" },
        { t: "say", who: "Dash", text: "Vitamin C is ₦3,500 each. For 3, I can do 5% off: ₦11,475 with delivery.", cap: "Dash quotes from your price list" },
      ],
    },
    {
      app: "studio", title: "Studio", sub: "Image",
      events: [
        { t: "prompt", text: "Design a square post for a weekend offer on Vitamin C: 10% off, our brand colours, price clearly shown", cap: "Dash opens Studio and describes the post" },
        { t: "gen", label: "Designing your post", cap: "Dash designs the post" },
        { t: "result", kind: "image", post: offer, cap: "The design is ready" },
        { t: "done", text: "Saved. Sending to Social media", cap: "Dash sends it to Social media" },
      ],
    },
    {
      app: "feed", mode: "compose", title: "New post", post: offer,
      events: [
        { t: "compose", part: "tile", post: offer, cap: "Dash picks Vitamin C from your products" },
        { t: "compose", part: "design", post: offer, cap: "Dash designs the post" },
        { t: "compose", part: "caption", post: offer, cap: "Dash writes the caption in your voice" },
        { t: "compose", part: "share", post: offer, cap: "Dash posts it at 7 pm, your best time" },
      ],
    },
    {
      app: "feed", mode: "post", title: "Grace Pharmacy", post: offer,
      events: [
        { t: "like", n: 64, cap: "Likes start coming in" },
        { t: "comment", c: { n: "Aisha", t: "How much is Vitamin C?" }, cap: "A comment arrives" },
        { t: "reply", c: { n: "Dash", t: "Hi Aisha! It's ₦3,500. Send us a DM to order." }, cap: "Dash replies to the comment" },
        { t: "like", n: 214, cap: "The post keeps growing" },
      ],
    },
    {
      app: "chat", theme: "ig", title: "aisha.styles", sub: "Direct message",
      events: [
        { t: "in", text: "Hi, I saw your post. I want 2 Vitamin C", cap: "A DM from the post" },
        { t: "out", text: "Lovely! 2 × Vitamin C is ₦7,000. Shall I send it today?", cap: "Dash turns the comment into a sale" },
      ],
    },
    {
      app: "studio", title: "Studio", sub: "Video",
      events: [
        { t: "prompt", text: "Make a 15-second vertical video of Hand sanitiser: three quick scenes, price at the end", cap: "Dash switches to Video" },
        { t: "gen", label: "Rendering your video", cap: "Dash renders the video" },
        { t: "result", kind: "video", post: fresh, cap: "The video is ready" },
      ],
    },
    {
      app: "studio", title: "Studio", sub: "Book",
      events: [
        { t: "prompt", text: "Make our price catalogue as a PDF and an EPUB", cap: "Dash switches to Book" },
        { t: "gen", label: "Laying out your catalogue", cap: "Dash lays out the pages" },
        { t: "result", kind: "book", title: "Price catalogue", cap: "PDF and EPUB ready" },
      ],
    },
    {
      app: "mail", title: "Order for my office", sub: "Kemi Adeyemi",
      events: [
        { t: "in", who: "Kemi Adeyemi", text: "Good morning. I'd like 5 of Paracetamol (pack) for our office. What is the total with delivery?", cap: "A customer emails an order" },
        { t: "typing", cap: "Dash reads it and checks your prices" },
        { t: "out", who: "Dash", text: "Good morning Kemi,\n\n5 × Paracetamol (pack) is ₦4,000, plus ₦1,500 delivery: ₦5,500 in total.\n\nGrace Pharmacy", cap: "Dash replies with the exact total" },
      ],
    },
    {
      app: "list", title: "Stock", sub: "Checked this morning", color: "#3C2E8A",
      events: [
        { t: "row", row: { title: "Paracetamol (pack)", sub: "14 in stock · reorder at 5", chip: "OK", c: "ok" }, cap: "Dash checks Paracetamol" },
        { t: "row", row: { title: "Hand sanitiser", sub: "0 in stock · reorder at 5", chip: "Low", c: "bad" }, cap: "Dash checks Hand sanitiser" },
        { t: "notif", app: "Mafoh", text: "Low stock: Hand sanitiser. Dash drafted a reorder for you", cap: "Dash warns you before it runs out" },
      ],
    },
    {
      app: "browser", title: "gracepharmacy.mafoh.site",
      events: [
        { t: "section", sec: "hero", cap: "Dash designs the top of your website" },
        { t: "section", sec: "products", cap: "Dash adds your products and prices" },
        { t: "section", sec: "reviews", cap: "Dash adds what customers say" },
        { t: "section", sec: "order", cap: "Dash adds an Order on WhatsApp button" },
        { t: "section", sec: "footer", cap: "Dash adds your hours and delivery" },
        { t: "tap", cap: "A visitor taps Order on WhatsApp" },
      ],
    },
    {
      app: "lock", title: "One week later",
      events: [
        { t: "notif2", day: 1, app: "Doochat", text: "12 customers answered while you slept", cap: "Day 1: 12 customers answered while you slept" },
        { t: "notif2", day: 3, app: "Dum bank", text: "Credit alert: ₦10,500 from a DM order", cap: "Day 3: Credit alert: ₦10,500 from a DM order" },
        { t: "notif2", day: 7, app: "Mafoh", text: "This week: 100 chats answered, 18 orders", cap: "Day 7: This week: 100 chats answered, 18 orders" },
      ],
    },
    {
      app: "dash", title: "This week",
      stats: [["Chats answered", 100, ""], ["Orders", 18, ""], ["Sales", 133200, "₦"], ["Hours back", 4, "hrs"]],
      chart: [3, 4, 4, 5, 6, 7, 8],
      events: [
        { t: "stat", i: 0, cap: "Chats answered: 100" },
        { t: "stat", i: 1, cap: "Orders: 18" },
        { t: "stat", i: 2, cap: "Sales: ₦133,200" },
        { t: "stat", i: 3, cap: "Hours back: 4 hrs" },
        { t: "chart", cap: "Your week, day by day" },
      ],
    },
  ],
  {},
) as SceneList;

export const DEMO_ITEMS = [
  { n: "Paracetamol (pack)", p: 800 },
  { n: "Vitamin C (bottle)", p: 3500 },
  { n: "Hand sanitiser", p: 1500 },
  { n: "Blood pressure monitor", p: 25000 },
];
