"use client";
import { FunnelProvider } from "@mafoh/funnel/store";
import { OfflineBanner } from "@mafoh/ui/offline";

export function Providers({ children }: { children: React.ReactNode }) {
  return <FunnelProvider><OfflineBanner />{children}</FunnelProvider>;
}
