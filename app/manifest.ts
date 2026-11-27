import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saans — Your Breath Budget",
    short_name: "Saans",
    description:
      "Turn hourly PM2.5 forecasts into a daily Breath Budget and test practical swaps.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4efe6",
    theme_color: "#17120d",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
