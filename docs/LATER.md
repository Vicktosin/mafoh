# Later: planned agent work not built before launch

Scope correction of 5 December 2026: only the launch agent system is built now (see PLAN.md, "Agent system for launch").
The items below are planned. For each, this file names the hook the launch design leaves so it can be added
without a rewrite.

| Item | Not built now | Room left in the launch design |
|---|---|---|
| Teams and the manager agent | Sub-agent briefs and reports, the Business Manager super agent, `team_tasks` | The harness runs one agent per run behind a `Policy` interface; a manager is a policy that starts child runs. `runs` can take a `parent_run_id` column. |
| Event bus and scheduler | New DM, new order, low stock, scheduled time, approval decided; real triggers | Runs start through one `startRun()` function; an event bus later calls the same function. Trigger labels already exist in the agent catalogue. |
| Agent memory across runs | `agent_memory` notes, a viewer and a clear button | The context builder has a named slot for retrieved knowledge; it is empty at launch. |
| Context summarisation | Summarising older steps into short notes, token budgeting | Run limits keep launch runs short; the context builder is one function that can add summarisation. |
| Blueprint editor | Blueprint templates edited in admin | Agent behaviour is chosen by a `Policy`; a blueprint runner is a future policy. Agent versions keep their own JSON so a `blueprint_id` can be added. |
| Level gates on agent scores | A level passes only when the agent meets a target score | Every run stores a score; certificates go through one function in `packages/learning` that can add the gate. |
| Test scenario library | Saved business snapshots with known challenges, targets per level | Business state has a saved start copy and "reset to start"; named snapshots extend this. |
| Improvement loop | Regression suite of scenarios, cheapest model that passes | Every AI call and every step is recorded with model, tier, cost and result. |
| MCP toolshed server | Exposing tools over MCP for exported agents | Tools are defined once with zod schemas and model-facing descriptions, so an MCP server can expose the same registry. |
| Full monitoring dashboards | Error rates, cost per learner and agent, slow models, alerts | `ai_calls`, `run_steps` and `guard_checks` hold the data the dashboards need. |
| Extra model tiers | Guard, creative, simulator and judge as separate settings | The router maps each role to a tier name; adding a tier is a settings change plus one mapping line. |
| Live mode for the other 10 agents | Live runs beyond customer reply and sales | Every agent already runs through the same harness and tool registry; live mode is one flag per agent. |
| Live Studio image and video | A creative provider | Studio uses designed post tiles; the image prompt safety rule (Africans in images of people) already runs on every prompt. |
