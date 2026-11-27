import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(180deg, #b88a55 0%, #2a2119 100%)",
          color: "#f6efe4",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: "0.14em" }}>
          SAANS · BREATH BUDGET
        </div>
        <div style={{ fontSize: 76, lineHeight: 1.05, maxWidth: "14ch" }}>
          Breathe on a budget.
        </div>
        <div style={{ fontSize: 26, color: "#ffc58a" }}>
          Hourly PM2.5 forecast · Honest ±25% swaps · Education only
        </div>
      </div>
    ),
    { ...size }
  );
}
