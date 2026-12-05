"use client";
import { useMemo, useRef } from "react";
import { PhonePlayer } from "@mafoh/ui/phone";
import { usePrefs } from "@mafoh/ui/prefs";
import { sceneApps, trafficNotif } from "@mafoh/simulation";
import type { World } from "@mafoh/simulation/world";
import type { Scene } from "@mafoh/simulation/types";

export function PhoneView({ scenes, world, agentName, bizType, live }: { scenes: Scene[]; world: World; agentName: string; bizType: number; live: boolean }) {
  const prefs = usePrefs();
  const apps = useMemo(() => sceneApps(scenes), [scenes]);
  const seed = useRef(1);
  return (
    <PhonePlayer
      source={{ kind: "scenes", scenes }}
      mode="explore"
      agentName={agentName}
      bizName={world.bizName}
      bizType={bizType}
      items={world.items.map((i) => ({ n: i.n, p: i.p }))}
      hours={world.hours}
      delivery={world.delivery}
      volume={world.volume}
      lowData={!!prefs.lowdata}
      soundDefault={!!prefs.sound}
      // Switched-on agents keep working: background notifications every few seconds (spec 8.5).
      traffic={live ? () => trafficNotif(world, agentName, apps, seed.current++) : undefined}
    />
  );
}
