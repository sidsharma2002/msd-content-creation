import React from "react";
import { AbsoluteFill } from "remotion";

// Mobile System Design cover, 1080x1920. Text inside y 290-1200 so it survives the 3:4 profile-grid crop (y 240-1680) and the Reels safe zone.
// Day number and title are the only per-episode content.
const INK = "#111111";
const GRID = "#e4e4e4";
const GREY = "#6a6a6a";
const ACC = "#2b59ff";
const GREEN = "#10a35a";
const SANS = '"Inter","SF Pro Display","Helvetica Neue",Arial,sans-serif';
const MONO = '"SF Mono",Menlo,monospace';

export const MsdCover: React.FC<{ day?: string; lines?: string[]; tag?: string }> = ({ day = "DAY 01", lines = ["Like works", "in airplane", "mode. How?"], tag = "OFFLINE-FIRST" }) => {
  const abs = (x: number, y: number, w: number, h: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
  const center: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };
  return (
    <AbsoluteFill style={{ background: "#fff", backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`, backgroundSize: "40px 40px", backgroundPosition: "20px 20px" }}>
      <div style={abs(65, 290, 400, 62, { background: INK, color: "#fff", borderRadius: 31, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, ...center })}>MOBILE SYSTEM DESIGN</div>
      <div style={abs(745, 290, 270, 62, { border: `4px solid ${INK}`, borderRadius: 31, fontFamily: MONO, fontWeight: 700, fontSize: 28, ...center, background: "#fff" })}>{day}</div>
      {lines.map((l, i) => (
        <div key={i} style={abs(65, 400 + i * 160, 950, 160, { fontFamily: SANS, fontWeight: 800, fontSize: 146, letterSpacing: -4, lineHeight: 1.05, color: i === lines.length - 1 ? ACC : INK, whiteSpace: "nowrap" })}>{l}</div>
      ))}
      {/* hook card */}
      <div style={abs(190, 960, 700, 270, { background: "#fff", border: `5px solid ${INK}`, borderRadius: 28, boxShadow: "0 10px 24px rgba(0,0,0,0.18)" })}>
        <div style={abs(28, 22, 300, 44, { display: "flex", alignItems: "center", gap: 12, fontFamily: MONO, fontSize: 26, color: GREY })}>
          <svg width={34} height={34} viewBox="0 0 24 24"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill={INK} /></svg>
          No Service
        </div>
        <div style={abs(0, 80, 700, 3, { background: "#e4e4e4" })} />
        <div style={abs(28, 110, 150, 130, { display: "flex", alignItems: "center", gap: 14, fontFamily: SANS, fontWeight: 800, fontSize: 58, color: "#ff2d55" })}>
          <svg width={100} height={100} viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#ff2d55" stroke="#ff2d55" strokeWidth={1.1} strokeLinejoin="round" /></svg>
          42
        </div>
        <div style={abs(330, 130, 340, 90, { background: GREEN, color: "#fff", borderRadius: 45, fontFamily: SANS, fontWeight: 800, fontSize: 44, ...center })}>Airplane ON</div>
      </div>
      <div style={abs(65, 905, 950, 40, { fontFamily: MONO, fontSize: 26, color: GREY, letterSpacing: 4 })}>{tag}  /  4 STEPS</div>
    </AbsoluteFill>
  );
};
