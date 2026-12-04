import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FORGE Mobile — Life Management OS",
    short_name: "FORGE",
    description:
      "Focused 6-priority daily execution system for Faith, Academics, Training, Nutrition, Personal Growth, and Coding.",
    start_url: "/",
    display: "standalone",
    background_color: "#060a13",
    theme_color: "#060a13",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
