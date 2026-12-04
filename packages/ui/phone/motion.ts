/**
 * Phone motion (spec 8.3), ported from the prototype: finger taps with ripple, app open from its
 * icon, close with the home gesture, smooth scroll with a finger swipe. Runs on the real DOM with
 * the Web Animations API, inside an effects layer React never re-renders.
 */
export interface Pt { x: number; y: number; w: number; h: number; W: number; H: number }

export function relRect(scr: HTMLElement, el: Element): Pt {
  const a = scr.getBoundingClientRect(), b = el.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height, W: a.width, H: a.height };
}

export function fingerTap(scr: HTMLElement, fx: HTMLElement, finger: HTMLElement, target: Element | null, { delay = 0, dur = 850 } = {}): number {
  if (!target) return 0;
  const r = relRect(scr, target);
  const sx = r.W * 0.55, sy = r.H * 0.86;
  finger.animate(
    [
      { left: sx + "px", top: sy + "px", opacity: 0, transform: "translate(-50%,-50%) scale(1.1)" },
      { opacity: 1, offset: 0.15 },
      { left: r.x + "px", top: r.y + "px", opacity: 1, transform: "translate(-50%,-50%) scale(1.1)", offset: 0.75 },
      { left: r.x + "px", top: r.y + "px", opacity: 1, transform: "translate(-50%,-50%) scale(.78)", offset: 0.88 },
      { left: r.x + "px", top: r.y + "px", opacity: 0, transform: "translate(-50%,-50%) scale(1)" },
    ],
    { duration: dur + 500, delay, easing: "ease-in-out", fill: "forwards" },
  );
  const rp = document.createElement("div");
  rp.className = "ripple";
  rp.style.left = r.x + "px";
  rp.style.top = r.y + "px";
  fx.appendChild(rp);
  rp.animate(
    [
      { opacity: 0, transform: "translate(-50%,-50%) scale(.2)" },
      { opacity: 0.55, transform: "translate(-50%,-50%) scale(.4)", offset: 0.1 },
      { opacity: 0, transform: "translate(-50%,-50%) scale(1.6)" },
    ],
    { duration: 650, delay: delay + dur * 0.88 + 40, fill: "forwards" },
  ).onfinish = () => rp.remove();
  target.animate([{ transform: "scale(1)" }, { transform: "scale(.88)", filter: "brightness(.8)" }, { transform: "scale(1)" }], { duration: 320, delay: delay + dur * 0.88 });
  return delay + dur + 500;
}

export function fingerSwipe(scr: HTMLElement, finger: HTMLElement, dist: number) {
  const { width: W, height: H } = scr.getBoundingClientRect();
  const d = Math.min(H * 0.35, Math.max(60, dist));
  finger.animate(
    [
      { left: W * 0.6 + "px", top: H * 0.72 + "px", opacity: 0, transform: "translate(-50%,-50%) scale(1)" },
      { opacity: 0.9, offset: 0.15 },
      { left: W * 0.6 + "px", top: H * 0.72 - d + "px", opacity: 0.9, offset: 0.85 },
      { left: W * 0.6 + "px", top: H * 0.72 - d + "px", opacity: 0 },
    ],
    { duration: 900, easing: "ease-in-out", fill: "forwards" },
  );
}

export function smoothScroll(scr: HTMLElement, finger: HTMLElement, body: HTMLElement, fromTop: number) {
  const to = body.scrollHeight - body.clientHeight;
  if (to - fromTop < 24) {
    body.scrollTop = to;
    return;
  }
  body.scrollTop = fromTop;
  fingerSwipe(scr, finger, to - fromTop);
  const t0 = performance.now(), D = 850;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    body.scrollTop = fromTop + (to - fromTop) * e;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** The previous app (a static clone) shrinks into the home screen while the home bar swipes up. */
export function closeAppAnim(fx: HTMLElement, clone: Element) {
  const ov = document.createElement("div");
  ov.className = "ph-ovl";
  ov.appendChild(clone);
  fx.appendChild(ov);
  const bar = document.createElement("div");
  bar.className = "gest";
  fx.appendChild(bar);
  bar.animate([{ opacity: 0, bottom: "10px" }, { opacity: 1, bottom: "10px", offset: 0.2 }, { opacity: 1, bottom: "120px" }, { opacity: 0, bottom: "140px" }], { duration: 600, easing: "ease-out" }).onfinish = () => bar.remove();
  ov.animate(
    [
      { transform: "translateY(0) scale(1)", borderRadius: "39px", opacity: 1 },
      { transform: "translateY(4%) scale(.92)", borderRadius: "34px", opacity: 1, offset: 0.35 },
      { transform: "translateY(18%) scale(.3)", borderRadius: "26px", opacity: 0 },
    ],
    { duration: 520, delay: 80, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" },
  ).onfinish = () => ov.remove();
}

/** The new app grows from its icon's position. */
export function openAppAnim(app: HTMLElement, ic: Pt | null) {
  if (!ic) return;
  app.style.transformOrigin = `${ic.x}px ${ic.y}px`;
  app.animate([{ transform: "scale(.14)", opacity: 0.2, borderRadius: "60px" }, { transform: "scale(1)", opacity: 1, borderRadius: "39px" }], { duration: 420, easing: "cubic-bezier(.2,.85,.25,1)" });
}

/* Speech for call replays (sound is off by default). */
function voiceFor(who: "agent" | "customer"): SpeechSynthesisVoice | null {
  try {
    const vs = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
    const ng = vs.filter((v) => /NG|Nigeria/i.test(v.lang + v.name));
    const pool = ng.length ? ng : vs;
    if (!pool.length) return null;
    return who === "agent" ? pool[0] : pool[1] ?? pool[0];
  } catch {
    return null;
  }
}
export function primeSpeech() {
  try {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    speechSynthesis.speak(u);
    speechSynthesis.resume();
  } catch {
    /* speech not available */
  }
}
export function stopSpeech() {
  try {
    speechSynthesis.cancel();
  } catch {
    /* speech not available */
  }
}
/** Speaks a line, then calls done. Without sound, waits as long as the line would take to read. */
export function speak(text: string, who: "agent" | "customer", sound: boolean, done: () => void): () => void {
  let fired = false;
  const fin = () => {
    if (!fired) {
      fired = true;
      done();
    }
  };
  if (!sound || typeof window === "undefined" || !("speechSynthesis" in window)) {
    const t = setTimeout(fin, Math.min(4200, 900 + text.length * 45));
    return () => clearTimeout(t);
  }
  try {
    const u = new SpeechSynthesisUtterance(text);
    const v = voiceFor(who);
    if (v) u.voice = v;
    u.rate = 1;
    u.pitch = who === "agent" ? 1.1 : 0.82;
    u.onend = fin;
    u.onerror = fin;
    speechSynthesis.resume();
    speechSynthesis.speak(u);
    const t = setTimeout(fin, 2500 + text.length * 95);
    return () => clearTimeout(t);
  } catch {
    const t = setTimeout(fin, 1500);
    return () => clearTimeout(t);
  }
}
