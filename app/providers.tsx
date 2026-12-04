"use client";
import { FunnelProvider } from "@mafoh/funnel/store";

export function Providers({ children }: { children: React.ReactNode }) {
  return <FunnelProvider>{children}</FunnelProvider>;
}
