import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mafoh",
    short_name: "Mafoh",
    description: "Don't be afraid. AI is coming, but we've got you.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF6EE",
    theme_color: "#FF5B3A",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
