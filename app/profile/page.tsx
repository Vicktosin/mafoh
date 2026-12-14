import { Suspense } from "react";
import { Shell, Skeleton } from "@mafoh/ui/shell";
import { marketingConsents } from "@mafoh/identity/users";
import { learnerSummary } from "../lib/learner";
import { Rail, XpCard } from "../components/parts";
import { GuideReplay } from "../components/guide";
import { ProfileView } from "./view";

async function Inner() {
  const s = await learnerSummary();
  const consent = await marketingConsents(s.uid);
  return (
    <Shell active="profile" rail={<Rail s={s} />}>
      <h1 style={{ fontSize: 28 }}>Profile and settings</h1>
      <ProfileView career={s.career} name={s.user.name ?? ""} phone={[s.user.email, s.user.phone].filter(Boolean).join(" · ")} bizName={s.biz?.name ?? ""} paid={s.paid} consent={consent}
        certs={s.levels.filter((l) => l.passed).map((l) => ({ code: l.code, cert: l.cert }))} />
      <XpCard s={s} full />
      <GuideReplay />
    </Shell>
  );
}

export default function Profile() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
