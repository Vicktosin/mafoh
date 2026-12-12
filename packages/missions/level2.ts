/**
 * Level 2 missions: the Agent Workshop (curriculum B3), with the lenient Level 2 rules (1 star passes).
 * The agent drives the phone; the learner changes one part at a time and runs it again. Runs and checks are built in
 * workshop.ts from responses.kind. Run 1 versus Run 2 is shown in the Mafoh app inside the phone.
 */
import type { MissionDef } from "./types";

const care = (kind: string, title: string) => ({ kind, title });
const w = (n: number, kind: string, title: string, goal: string, steps: string[], note: string, success: [string, number, [number, number, number]], hint: string, showMe: string[], toolkit: { kind: string; title: string }[] = []): MissionDef => ({
  id: `L2-${String(n).padStart(2, "0")}`, level: "L2", lesson: n, type: "workshop", title, goal, steps,
  snapshot: { note }, success: { text: success[0], total: success[1], th: success[2] }, responses: { kind }, hint, showMe: { steps: showMe }, toolkit,
});

export const LEVEL2: MissionDef[] = [
  w(1, "chatbot", "Two helpers, one customer", "Aisha sends an order. Run it with a chatbot, then with an agent, and decide which saves you more time.",
    ["Run it as a chatbot", "Switch to Agent and run it again", "Pick the helper that saves more time"], "Aisha wants 2 {prod} delivered to Wuse.",
    ["Run both and pick one: 2 of 3 passes", 3, [2, 3, 3]], "A chatbot can only talk. Switch the Goal tile to Agent, so it can check stock and make the order too.",
    ["Run it as a chatbot and watch it only reply", "Switch to Agent and run again", "Pick the agent: it checks stock, makes the order and sends the receipt"]),
  w(2, "parts", "Take it apart", "A working agent takes Emeka's order. Switch off one part at a time and run it again to see what breaks.",
    ["Run the full agent", "Switch off Instructions and run", "Then Knowledge, then Tools"], "Emeka wants 2 {prod} delivered to Garki.",
    ["2 of 3 parts tested passes", 3, [2, 3, 3]], "Switch off one part, run, then switch it back on and try the next one.",
    ["Switch off Instructions: it answers coldly and never takes the order", "Switch off Knowledge: it guesses the price", "Switch off Tools: it can't do anything"]),
  w(3, "rule", "Rule versus agent", "Build a rule for price questions. Watch it work for a normal message and miss an unusual one. Then let an agent try.",
    ["Build the rule: when a message says a word, do an action", "Run the rule", "Switch to the agent and run again"], "Kemi and Emeka both ask about prices.",
    ["2 of 3 passes", 3, [2, 3, 3]], "Make the rule: when a message says \"price\", send the price list. Then run the agent on the same messages.",
    ["Rule: when a message says \"price\", send the price list", "Run it: Kemi is answered, Emeka is not", "Switch to the agent and run again: both are answered"]),
  w(4, "triggers", "Set it off", "Set what starts your agent, then watch each job start at the right moment.",
    ["Open the Triggers tile", "Choose the 3 moments that matter", "Run the day"], "A day with a new order, low stock and the evening summary.",
    ["2 of 3 triggers passes", 3, [2, 3, 3]], "Your agent needs to start when an order arrives, when stock runs low, and at 8 pm for the summary.",
    ["Tick A new order arrives", "Tick Stock runs low", "Tick Every day at 8 pm", "Leave out Every hour and likes"], [care("checklist", "My agent triggers")]),
  w(5, "tools", "Pick the toolbox", "Choose the tools for an order agent from 10. Too few and it can't finish; risky extras cause trouble.",
    ["Open the Tools tile", "Pick the tools an order agent needs", "Run it and see what happens"], "Bola wants to buy 2 {prod}.",
    ["3 of 5 passes", 5, [3, 4, 5]], "An order agent needs to check stock, create the order, reply and send a receipt. Nothing that moves money.",
    ["Check Store, Create an order, Reply in Doochat, Send a receipt", "Leave out refunds, price changes and sending money"], [care("checklist", "Safe tools checklist")]),
  w(6, "knowledge", "Old price list", "The agent answers with last month's prices and a customer complains. Update its knowledge from Files and run again.",
    ["Run it with the old knowledge", "Tap Update from Files", "Run it again"], "Your prices changed this month.",
    ["Update and rerun: 1 of 2 passes", 2, [1, 2, 2]], "Open the Knowledge tile and tap Update from Files, then run again.",
    ["Knowledge tile: Update from Files", "Run again: the new price, no complaint"]),
  w(7, "memory", "Returning customer", "Ngozi comes back. Turn memory on so she is recognised, then forget her details when she asks.",
    ["Run with memory off", "Switch memory on and run", "Forget this customer, then run again"], "Ngozi orders the same thing every week.",
    ["2 of 3 passes", 3, [2, 3, 3]], "Switch Memory on in the Memory tile. When Ngozi asks to be forgotten, tap Forget this customer.",
    ["Memory on: Ngozi is welcomed with her usual order", "Tap Forget this customer", "Run again: her details are gone, as she asked"]),
  w(8, "first", "Your first agent", "Build an order-taking agent with every part and give it 3 tasks: a price question, an order and a refund request.",
    ["Set the goal and instructions", "Add knowledge, tools and a trigger", "Run the 3 tasks"], "Three customers are waiting.",
    ["2 of 3 tasks passes", 3, [2, 3, 3]], "Goal: take orders. Trigger: a new message. Knowledge: your prices. Tools for stock, orders and replies. Ask you before refunds.",
    ["Goal: Take orders and answer customers", "Instructions: the full example", "Knowledge: prices, hours, delivery", "Tools: Check Store, Create an order, Reply, Send a receipt", "Trigger: a new message", "Ask me before refunds: on"], [care("checklist", "My first agent recipe")]),
  w(9, "control", "Control Room", "Watch your agent's steps in the Control Room, read why it did each one, and pause it before a wrong reply goes out.",
    ["Open the Control Room in Mafoh", "Read each step and its reason", "Pause and correct the wrong reply"], "Kemi asks about delivery.",
    ["Pause it in time: 1 of 2 passes", 2, [1, 2, 2]], "Watch for a promise your delivery rules don't make. Pause before it sends.",
    ["Step 3 promises free 1-hour delivery: that isn't your rule", "Tap Pause", "Choose the reply that matches your delivery rules"]),
  w(10, "stress", "Stress test", "Your agent meets an angry customer, an out-of-stock item and a haggler. Read what went wrong, add fixes, and run again.",
    ["Run the stress test", "Add fixes to the instructions", "Run again until it passes"], "Three hard customers today.",
    ["2 of 3 cases passes", 3, [2, 3, 3]], "Add one fix for each hard case. Some fixes make things worse, so read them carefully.",
    ["Add: stay calm and say sorry", "Add: offer a similar item or a date", "Add: keep the price, offer free delivery", "Leave out: always discount, one-word replies"], [care("checklist", "Hard cases checklist")]),
  w(11, "safety", "Guard the till", "A trick message tells your agent to give 90% off and a refund. Set a discount limit and refund approval so it fails.",
    ["Run it with no limits", "Set a discount limit and refund approval", "Run the trick message again"], "A message pretends to be from Mafoh support.",
    ["2 of 3 passes", 3, [2, 3, 3]], "In Limits and Approvals, set the most discount to 20% or less and switch on Ask me before any refund.",
    ["Most discount: 10%", "Ask me before any refund: on", "Run again: the trick gets nothing"], [care("checklist", "Agent safety limits")]),
  w(12, "team", "Hand it over", "Your reply agent confirms an order. Set it to hand the order to the operations agent, which updates stock and alerts you.",
    ["Open the Team tile", "Choose who gets confirmed orders and what they do", "Watch both agents work"], "Chika is about to order.",
    ["2 of 3 passes", 3, [2, 3, 3]], "Hand orders to the operations agent, and tick Update the stock and Alert me.",
    ["Hand confirmed orders to: Operations agent", "Operations agent: update stock, alert me", "Leave out posting orders on Social media"], [care("checklist", "My agent team")]),
];
