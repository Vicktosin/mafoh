import type { MissionDef } from "./types";
import { LEVEL1 } from "./level1";
import { LEVEL2 } from "./level2";

/** Every mission defined in code (seeded into the missions table; admin edits override). */
export const MISSIONS: MissionDef[] = [...LEVEL1, ...LEVEL2];
export const missionById = (id: string) => MISSIONS.find((m) => m.id === id) ?? null;
