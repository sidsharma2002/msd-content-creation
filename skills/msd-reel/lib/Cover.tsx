import React from "react";
import { AbsoluteFill } from "remotion";
import { ACC, GREY, GRID, INK, MONO, SANS } from "./theme";
import { Stack, box } from "./blocks";

// 1080x1920 cover. Text inside y 290-1200 so it survives the 3:4 profile-grid crop (y 240-1680) and the Reels safe zone.
// spec.cover = {lines:[3 title lines, last renders blue], card: <panel block>}
export const Cover: React.FC<{ spec: any }> = ({ spec }) => {
  const center: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };
  const lines: string[] = spec.cover.lines;
  const settled = { lt: 99, fps: 30 }; // everything fully revealed
  return (
    <AbsoluteFill style={{ background: "#fff", backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`, backgroundSize: "40px 40px", backgroundPosition: "20px 20px" }}>
      <div style={box(65, 290, 400, 62, { background: INK, color: "#fff", borderRadius: 31, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, ...center })}>MOBILE SYSTEM DESIGN</div>
      <div style={box(745, 290, 270, 62, { border: `4px solid ${INK}`, borderRadius: 31, fontFamily: MONO, fontWeight: 700, fontSize: 28, ...center, background: "#fff" })}>DAY {String(spec.day).padStart(2, "0")}</div>
      {lines.map((l, i) => (
        <div key={i} style={box(65, 400 + i * 160, 950, 160, { fontFamily: SANS, fontWeight: 800, fontSize: 146, letterSpacing: -4, lineHeight: 1.05, color: i === lines.length - 1 ? ACC : INK, whiteSpace: "nowrap" })}>{l}</div>
      ))}
      <div style={box(65, 905, 950, 40, { fontFamily: MONO, fontSize: 26, color: GREY, letterSpacing: 4 })}>{spec.tag}  /  {spec.steps} STEPS</div>
      <Stack blocks={[spec.cover.card]} c={settled} x={190} y={960} w={700} />
    </AbsoluteFill>
  );
};
