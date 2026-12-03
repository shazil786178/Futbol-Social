import { ImageResponse } from "next/og";
import { DEFAULT_DESCRIPTION } from "@/lib/seo/site";

export const alt = "Futbol Social — live football chat and predictions";
export const size = { width: 1200, height: 630 };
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
          background: "#0a0f1a",
          color: "#efe6d8",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              background: "#7ec8e3",
            }}
          />
          <div style={{ fontSize: 28, letterSpacing: 4, color: "#7ec8e3" }}>
            FUTBOL SOCIAL
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 76, lineHeight: 1, maxWidth: 900 }}>
            The match is the feed.
          </div>
          <div style={{ fontSize: 32, color: "#c8bfb2", maxWidth: 860 }}>
            {DEFAULT_DESCRIPTION}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
