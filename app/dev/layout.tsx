import { notFound } from "next/navigation";

/** Development pages are never served by a production build (spec: /dev pages are not for learners). */
export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
