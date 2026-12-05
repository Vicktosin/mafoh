import { getSession } from "@mafoh/identity/session";
import { resetTwin } from "@mafoh/simulation/store";

/** POST /api/business/reset: put the practice business back to its start. Learner progress is not touched. */
export async function POST() {
  const s = await getSession();
  if (!s) return Response.json({ error: "Please log in." }, { status: 401 });
  const ok = await resetTwin(s.uid);
  return Response.json({ ok });
}
