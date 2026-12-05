import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { listTemplates } from "@mafoh/admin/api";
import { adminGate } from "../ui";
import { TemplateForm } from "./form";

async function Inner() {
  return adminGate(["content_admin"], "/admin/agents", async (a) => {
    const list = await listTemplates(a);
    return (
      <>
        <h1 style={{ fontSize: 28 }}>Agent templates</h1>
        <p className="soft">What learners see when they build each agent: its default name, job, example instructions, triggers and tasks. Tools and safety rules are fixed in code.</p>
        {list.map((t) => (
          <TemplateForm key={t.kind} kind={t.kind} t={{ title: t.title, defaultName: t.defaultName, goal: t.goal, exampleInstructions: t.exampleInstructions, triggers: t.triggers as string[], tip: t.tip, tasks: t.tasks.map((x) => x.label), status: t.status as "draft" | "published" }} />
        ))}
      </>
    );
  });
}

export default function Agents() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
