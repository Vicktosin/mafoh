import { useId } from "react";

/** Foh, the Mafoh cat (spec 10.2). Ported from the prototype's FOSRC. */
export type FohMood = "calm" | "reassuring" | "thinking" | "cheering" | "proud" | "sleepy" | "oops";

const CR = "#FFF1E4", PK = "#FF9DB0", INK = "#1A1B3A";

function build(mood: FohMood, uid: string): string {
  const F = `url(#foFur${uid})`, H = `url(#foHead${uid})`, EYE = `url(#foEye${uid})`;
  const defs = `<defs><radialGradient id="foHead${uid}" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#FF9A6E"/><stop offset=".6" stop-color="#FF6A42"/><stop offset="1" stop-color="#E2421F"/></radialGradient><radialGradient id="foFur${uid}" cx="40%" cy="25%" r="80%"><stop offset="0" stop-color="#FF8A5E"/><stop offset="1" stop-color="#E0461F"/></radialGradient><radialGradient id="foEye${uid}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#3D3F7A"/><stop offset="1" stop-color="#121330"/></radialGradient></defs>`;
  const shadow = `<ellipse cx="60" cy="116" rx="30" ry="3.5" fill="#1A1B3A" opacity=".12"/>`;
  const tail = `<g class="fo-tail"><path d="M80 100 C98 100 104 86 100 72 C98 64 106 60 110 66" fill="none" stroke="#E8501F" stroke-width="9" stroke-linecap="round"/><path d="M104 63 C108 60 112 64 110 67" fill="none" stroke="${CR}" stroke-width="9" stroke-linecap="round"/></g>`;
  const body = `<ellipse cx="60" cy="96" rx="25" ry="19" fill="${F}"/><ellipse cx="60" cy="100" rx="14" ry="13" fill="${CR}"/><ellipse cx="48" cy="113" rx="9" ry="5" fill="${CR}"/><ellipse cx="72" cy="113" rx="9" ry="5" fill="${CR}"/><path d="M45 112v3M49 112v3M69 112v3M73 112v3" stroke="#E8C9B0" stroke-width="1.2" stroke-linecap="round"/>`;
  const ears = `<g class="fo-earL"><path d="M28 42 C24 26 26 14 30 10 C36 12 46 22 50 30 Z" fill="${H}"/><path d="M32 34 C30 26 31 19 33 16 C37 19 42 25 44 30 Z" fill="${PK}"/></g><g class="fo-earR"><path d="M92 42 C96 26 94 14 90 10 C84 12 74 22 70 30 Z" fill="${H}"/><path d="M88 34 C90 26 89 19 87 16 C83 19 78 25 76 30 Z" fill="${PK}"/></g>`;
  const head = `<ellipse cx="60" cy="54" rx="35" ry="30" fill="${H}"/><path d="M53 26 q2 6 0 10M60 25 v11M67 26 q-2 6 0 10" stroke="#D63C1A" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".55"/><ellipse cx="36" cy="66" rx="7" ry="4.5" fill="${PK}" opacity=".55"/><ellipse cx="84" cy="66" rx="7" ry="4.5" fill="${PK}" opacity=".55"/><ellipse cx="51.5" cy="68" rx="10.5" ry="8" fill="${CR}"/><ellipse cx="68.5" cy="68" rx="10.5" ry="8" fill="${CR}"/><path d="M56.5 61.5 h7 l-3.5 4z" fill="#FF6F8E" stroke="#E2577A" stroke-width=".8" stroke-linejoin="round"/>`;
  const whisk = `<g class="fo-wh" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".9"><path d="M40 68 l-17 -3M40 71 l-17 2M80 68 l17 -3M80 71 l17 2"/></g>`;
  const eyesOpen = (dx = 0, dy = 0) => `<g class="fo-eyes"><ellipse cx="46" cy="50" rx="9.5" ry="11" fill="#fff"/><ellipse cx="74" cy="50" rx="9.5" ry="11" fill="#fff"/><circle cx="${47 + dx}" cy="${51 + dy}" r="7" fill="${EYE}"/><circle cx="${73 + dx}" cy="${51 + dy}" r="7" fill="${EYE}"/><circle cx="${49.5 + dx}" cy="${47.5 + dy}" r="2.8" fill="#fff"/><circle cx="${75.5 + dx}" cy="${47.5 + dy}" r="2.8" fill="#fff"/><circle cx="${45 + dx}" cy="${54 + dy}" r="1.2" fill="#fff" opacity=".8"/><circle cx="${71 + dx}" cy="${54 + dy}" r="1.2" fill="#fff" opacity=".8"/></g>`;
  const eyesHappy = `<path d="M37 52 q9 -11 18 0M65 52 q9 -11 18 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const eyesSleepy = `<path d="M38 52 q8 5 16 0M66 52 q8 5 16 0" stroke="${INK}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
  const smile = `<path d="M53 71 q3.5 4 7 0 q3.5 4 7 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const openMouth = `<path d="M52 70.5 q8 0 16 0 q-1 11 -8 11 q-7 0 -8 -11z" fill="#8E2433"/><path d="M55 77.5 q5 -3 10 0 q-2 3.6 -5 3.6 q-3 0 -5 -3.6z" fill="#FF7E92"/>`;
  const paw = (x: number, y: number, rot: number) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="0" cy="0" rx="6.5" ry="9" fill="${F}"/><ellipse cx="0" cy="-5" rx="5" ry="4" fill="${CR}"/></g>`;
  const base = (inner: string, extra = "", arms = "") => `${defs}${shadow}<g class="fo-all">${tail}${body}${arms}<g class="fo-head">${ears}${head}${whisk}${inner}</g>${extra}</g>`;
  const lids = (t: number) => `<path d="M35.5 38 h21 v${t} q-10.5 -3 -21 0z" fill="#FF6F48"/><path d="M63.5 38 h21 v${t} q-10.5 -3 -21 0z" fill="#FF6F48"/><path d="M35.5 ${38 + t - 1} q10.5 -3 21 0M63.5 ${38 + t - 1} q10.5 -3 21 0" stroke="#1A1B3A" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const spark = (a: string) => `<g class="fo-spark">${a}</g>`;
  const S: Record<FohMood, string> = {
    calm: base(eyesOpen() + smile, "", paw(38, 92, 20) + `<g class="fo-wave">${paw(86, 84, -35)}</g>`),
    reassuring: base(eyesHappy + smile, `<g class="fo-heart"><path d="M60 104 c-7 -5 -11 -8.5 -11 -12.5 a5.5 5.5 0 0 1 11 -1.4 a5.5 5.5 0 0 1 11 1.4 c0 4 -4 7.5 -11 12.5z" fill="#FF5B7A" stroke="#fff" stroke-width="1.6"/></g><g class="fo-hearts"><path d="M18 34 c-4 -3 -6 -5 -6 -7 a3 3 0 0 1 6 -1 a3 3 0 0 1 6 1 c0 2 -2 4 -6 7z" fill="#FF7A5C"/><path d="M102 26 c-3 -2.4 -5 -4 -5 -5.6 a2.5 2.5 0 0 1 5 -.8 a2.5 2.5 0 0 1 5 .8 c0 1.6 -2 3.2 -5 5.6z" fill="#FF5B7A"/></g>`, paw(48, 96, 30) + paw(72, 96, -30)),
    thinking: base(eyesOpen(3, 1) + lids(10) + `<path d="M55 73 q5 -2 10 1" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, `<g class="fo-dots"><circle cx="98" cy="30" r="3.5" fill="#B9A7FF"/><circle cx="106" cy="19" r="5" fill="#B9A7FF"/><circle cx="113" cy="6" r="6.5" fill="#B9A7FF"/></g>`, paw(38, 94, 15) + paw(64, 80, -60)),
    cheering: base(eyesHappy + openMouth, spark(`<path d="M14 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFC53D"/><path d="M104 40 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" fill="#FFC53D"/>`), `<g class="fo-armL"><path d="M44 86 Q30 74 22 52" stroke="#F0582E" stroke-width="11" fill="none" stroke-linecap="round"/>${paw(21, 47, 160)}</g><g class="fo-armR"><path d="M76 86 Q90 74 98 52" stroke="#F0582E" stroke-width="11" fill="none" stroke-linecap="round"/>${paw(99, 47, -160)}</g>`),
    proud: base(eyesHappy + `<path d="M52 71 q8 6 16 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`, `<g class="fo-medal"><path d="M54 80 l6 10 6 -10" fill="#6B5BE0"/><circle cx="60" cy="96" r="8" fill="#FFC53D" stroke="#E8A20C" stroke-width="1.6"/><path d="M60 91.5 l1.4 3 3.2.4 -2.4 2.2.6 3.2 -2.8 -1.6 -2.8 1.6.6 -3.2 -2.4 -2.2 3.2 -.4z" fill="#fff"/></g>` + spark(`<path d="M16 28 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFC53D"/><path d="M102 22 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" fill="#FFC53D"/>`), paw(40, 90, 40) + paw(80, 90, -40)),
    sleepy: base(eyesSleepy + `<path d="M56 72 q4 3 8 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`, `<g class="fo-z"><text x="92" y="30" font-size="13" font-weight="800" fill="#6B5BE0" font-family="Plus Jakarta Sans,Arial">z</text><text x="102" y="18" font-size="10" font-weight="800" fill="#6B5BE0" font-family="Plus Jakarta Sans,Arial">z</text></g>`, paw(48, 98, 30) + paw(72, 98, -30)),
    oops: base(eyesOpen(0, 3) + `<g class="fo-tears"><path d="M37 56 q9 8 18 0 v4 q-9 6 -18 0z" fill="#7CC8FF" opacity=".9"/><path d="M65 56 q9 8 18 0 v4 q-9 6 -18 0z" fill="#7CC8FF" opacity=".9"/></g><path d="M36 35 q7 -4 14 2M84 35 q-7 -4 -14 2" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M54 75 q6 -5 12 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, `<path class="fo-drop" d="M39 66 q3 5 0 8 q-3 -3 0 -8z" fill="#7CC8FF"/><path class="fo-drop d2" d="M81 66 q3 5 0 8 q-3 -3 0 -8z" fill="#7CC8FF"/>`, paw(44, 94, 30) + paw(76, 94, -30)),
  };
  return `<g class="fo fo-${mood}">${S[mood]}</g>`;
}

export function Foh({ mood = "calm", size = 96, className = "" }: { mood?: FohMood; size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Foh, the Mafoh cat, ${mood}`}
      style={{ overflow: "visible", flex: "none" }}
      dangerouslySetInnerHTML={{ __html: build(mood, uid) }}
    />
  );
}
