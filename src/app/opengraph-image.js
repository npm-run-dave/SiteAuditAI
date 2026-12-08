import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "SiteAudit AI — AI-Powered Website SEO Auditor";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #3b5bfd 0%, #7c3aed 100%)",
          color: "#fff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "rgba(255,255,255,0.15)",
              fontSize: 36,
              fontWeight: 700,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            S
          </div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>SiteAudit AI</div>
        </div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 56, fontWeight: 700, lineHeight: 1.15, maxWidth: 900 }}>
          Find every SEO issue holding your site back.
        </div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 28, color: "rgba(255,255,255,0.85)", maxWidth: 820 }}>
          Real crawl data, Core Web Vitals, and AI-prioritized fixes.
        </div>
      </div>
    ),
    { ...size }
  );
}
