import { ImageResponse } from "next/og";
import { getMatch } from "@/lib/matches/data";
import { formatScore } from "@/lib/matches/format";
import { clubTag } from "@/lib/seo/club-tag";

export const alt = "Match score on Futbol Social";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function MatchOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const match = await getMatch(id);
  const home = match ? clubTag(match.homeTeam) : "HOM";
  const away = match ? clubTag(match.awayTeam) : "AWY";
  const score = match ? formatScore(match) : "vs";
  const status = match?.status === "live" ? "LIVE" : match?.competitionName ?? "Fixture";
  const names = match ? `${match.homeTeam} vs ${match.awayTeam}` : "Match";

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
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
          <div style={{ fontSize: 28, letterSpacing: 3, color: "#7ec8e3" }}>FUTBOL SOCIAL</div>
          <div style={{ fontSize: 28, color: match?.status === "live" ? "#ff5a4e" : "#c8bfb2" }}>
            {status}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 92, letterSpacing: 2 }}>
            {home} {score} {away}
          </div>
          <div style={{ fontSize: 36, color: "#c8bfb2" }}>{names}</div>
        </div>
        <div style={{ fontSize: 28, color: "#7ec8e3" }}>Live chat · predictions · fan clips</div>
      </div>
    ),
    { ...size },
  );
}
