"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

/** Registers the service worker and shows the offline banner (prototype offlineBanner). */
export function OfflineBanner() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    const f = () => setOff(!navigator.onLine);
    f();
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
  }, []);
  if (!off) return null;
  return (
    <div className="banner" role="status" style={{ position: "sticky", top: 8, zIndex: 40, margin: "0 0 12px" }}>
      <Icon name="wifi" size={20} /><span>You&apos;re offline. Things you&apos;ve opened still work. Simulators and saving need a connection.</span>
    </div>
  );
}
