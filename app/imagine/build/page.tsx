"use client";
import Link from "next/link";
import { Icon, Logo } from "@mafoh/ui";
import { bizNameOf, useFunnel } from "@mafoh/funnel/store";
import { PhoneHomeStill } from "@mafoh/ui/phone";

export default function ImagineBuild() {
  const { s } = useFunnel();
  const name = s.agentName.trim() || "Dash";
  const steps: [string, string][] = [
    ["Writing its instructions", "How it talks, what it does, what it must never do"],
    ["Giving it tools", "Your price list, stock, orders, posts and inbox"],
    ["Setting your rules", "Discount limit, refunds need your approval"],
    ["Connecting it to your business", "Your products, prices and customers"],
    ["Testing it with practice customers", "Polite, angry, late-night and bargaining"],
    [`${name} is ready`, "Now watch it work"],
  ];
  return (
    <div className="ob">
      <div className="row between"><Logo /><span className="chip lilac">Preview</span></div>
      <div className="stack" style={{ gap: 6 }}>
        <span className="over coral">Building {name}</span>
        <h1 style={{ fontSize: 28 }}>{name} is being set up on your phone</h1>
        <p className="soft">In your plan, you do each step yourself. For this preview, we&apos;re doing it for you.</p>
      </div>
      <PhoneHomeStill bizName={bizNameOf(s)}>
        <div className="inst">
          <div className="inst-ic"><strong>{name}</strong><span>AI agent for {bizNameOf(s)}</span></div>
          {steps.map(([t, d], j) => (
            <div key={t} className="bs-row inst-row" style={{ animationDelay: `${j * 0.55}s` }}>
              <span className="bs-dot"><Icon name="check" size={12} /></span>
              <span className="stack" style={{ gap: 0 }}><strong>{t}</strong><span>{d}</span></span>
            </div>
          ))}
        </div>
      </PhoneHomeStill>
      <Link className="btn btn-primary btn-block bs-go" style={{ animationDelay: "3.3s" }} href="/preview/day">Watch {name} work</Link>
    </div>
  );
}
