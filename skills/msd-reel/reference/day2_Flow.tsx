import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Mobile System Design #02 as ONE fixed-camera flowchart (LinkedIn loop, 4:3, silent).
// All components sit on one screen; arrows draw in step by step; the last 0.5 s resets every state so frame 0 == last frame.
export const FLOW_SECONDS = 12;
const INK = "#111111";
const GRID = "#e4e4e4";
const GREY = "#6a6a6a";
const ACC = "#2b59ff";
const GREEN = "#10a35a";
const RED = "#ff2d55";
const AMBER = "#f5a300";
const SANS = '"Inter","SF Pro Display","Helvetica Neue",Arial,sans-serif';
const MONO = '"SF Mono",Menlo,monospace';

const seg = (t: number, a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
const lin = (t: number, a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Clock: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round"><circle cx={12} cy={12} r={9} /><path d="M12 7v5l3 2" /></svg>
);
const Check: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
);
const Cross: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

const abs = (x: number, y: number, w: number, h: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const card: React.CSSProperties = { background: "#fff", border: `5px solid ${INK}`, borderRadius: 26, boxShadow: "0 8px 20px rgba(0,0,0,0.16)" };

type Dir = "l" | "r" | "u" | "d";
const Arrow: React.FC<{ id: string; d: string; tip: [number, number]; dir: Dir; p: number; fade: number; color?: string; dashed?: boolean }> = ({ id, d, tip, dir, p, fade, color = INK, dashed }) => {
  const [x, y] = tip;
  const head = { r: `M${x - 20} ${y - 15} L${x} ${y} L${x - 20} ${y + 15}`, l: `M${x + 20} ${y - 15} L${x} ${y} L${x + 20} ${y + 15}`, u: `M${x - 15} ${y + 20} L${x} ${y} L${x + 15} ${y + 20}`, d: `M${x - 15} ${y - 20} L${x} ${y} L${x + 15} ${y - 20}` }[dir];
  if (p <= 0) return null;
  return (
    <g opacity={fade}>
      {dashed ? (
        <>
          <mask id={id}><path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke="#fff" strokeWidth={14} fill="none" /></mask>
          <path d={d} stroke={color} strokeWidth={7} strokeDasharray="18 12" strokeLinecap="round" fill="none" mask={`url(#${id})`} />
        </>
      ) : (
        <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      )}
      {p > 0.97 && <path d={head} stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
    </g>
  );
};

export const MsdFlow: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const OUT = seg(t, 11.35, 0.5); // reset: 0 -> 1
  const keep = 1 - OUT;

  // timeline (seconds)
  const pDrain = lin(t, 2.0, 0.5);
  const pSend = lin(t, 4.2, 0.6);
  const pFail = lin(t, 6.8, 0.5), pLoop = lin(t, 7.5, 0.6);
  const pConf = lin(t, 9.4, 0.7);
  const dbBad = t >= 10.2;

  // legend: active step amount
  const win: [number, number][] = [[0.7, 4.0], [4.0, 6.6], [6.6, 9.0], [9.0, 11.35]];
  const act = win.map(([a, b]) => seg(t, a, 0.25) * (1 - seg(t, b, 0.25)));
  const legend = ["Drain in order", "Idempotency key", "Retry with jitter", "Server resolves"];

  const label = (x: number, y: number, text: string, p: number, color = GREY, w = 200) => (
    <div style={abs(x, y, w, 30, { fontFamily: MONO, fontSize: 23, fontWeight: 700, color, opacity: Math.min(1, p * 3) * keep, whiteSpace: "nowrap" })}>
      <span style={{ background: "#fff", padding: "1px 6px", borderRadius: 6 }}>{text}</span>
    </div>
  );

  const rowStyle = (alpha: number, border: string, bg: string): React.CSSProperties => ({ border: `3px solid ${border}`, background: bg, borderRadius: 14, opacity: alpha, display: "flex", alignItems: "center" });
  const ops = ["CREATE", "EDIT", "LIKE"];
  const qIn = [seg(t, 0.9, 0.3) * keep, seg(t, 1.3, 0.3) * keep, seg(t, 1.7, 0.3) * keep];
  const remap = [t >= 3.0, t >= 3.3, t >= 3.6];

  return (
    <AbsoluteFill style={{ background: "#fff", backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`, backgroundSize: "40px 40px" }}>
      {/* header */}
      <div style={abs(80, 50, 400, 56, { background: INK, color: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 23, letterSpacing: 2, display: "flex", alignItems: "center", justifyContent: "center" })}>MOBILE SYSTEM DESIGN</div>
      <div style={abs(1100, 50, 260, 56, { border: `4px solid ${INK}`, background: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 26, display: "flex", alignItems: "center", justifyContent: "center" })}>#02 SYNC</div>
      <div style={abs(80, 120, 1280, 84, { fontFamily: SANS, fontWeight: 800, fontSize: 70, letterSpacing: -2, color: INK, whiteSpace: "nowrap" })}>How the offline queue syncs</div>

      {/* arrows below boxes */}
      <svg width={1440} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <Arrow id="a_dr" d="M390 410 H514" tip={[514, 410]} dir="r" p={pDrain} fade={keep} />
        <Arrow id="a_sd" d="M820 400 H1014" tip={[1014, 400]} dir="r" p={pSend} fade={keep} color={GREEN} />
        <Arrow id="a_fl" d="M1014 450 H826" tip={[826, 450]} dir="l" p={pFail} fade={keep} color={AMBER} />
        <Arrow id="a_lp" d="M590 330 V268 H750 V324" tip={[750, 324]} dir="d" p={pLoop} fade={keep} color={AMBER} />
        <Arrow id="a_cf" d="M1180 490 V694" tip={[1180, 694]} dir="d" p={pConf} fade={keep} color={RED} dashed />
      </svg>

      {/* Pending queue */}
      <div style={abs(60, 250, 330, 300, card)}>
        <div style={abs(18, 14, 200, 30, { fontFamily: MONO, fontWeight: 700, fontSize: 21, color: GREY, letterSpacing: 2 })}>PENDING QUEUE</div>
        <div style={abs(222, 10, 90, 34, { background: INK, color: "#fff", borderRadius: 17, fontFamily: MONO, fontWeight: 700, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", opacity: seg(t, 2.2, 0.3) * keep })}>on disk</div>
        {ops.map((op, i) => (
          <div key={op} style={abs(14, 62 + i * 76, 292, 64, { ...rowStyle(qIn[i], remap[i] ? GREEN : INK, remap[i] ? "#eefaf3" : "#fff"), paddingLeft: 12, gap: 8 })}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, flex: 1 }}>{op} <span style={{ color: remap[i] ? GREEN : AMBER }}>{remap[i] ? "post_9021" : "tmp_7f3a"}</span></div>
            {remap[i] && <div style={{ paddingRight: 10 }}><Check size={26} color={GREEN} /></div>}
          </div>
        ))}
      </div>

      {/* Sync worker */}
      <div style={abs(520, 330, 300, 170, card)}>
        <div style={abs(0, 16, 290, 52, { fontFamily: SANS, fontWeight: 800, fontSize: 40, textAlign: "center" })}>Sync worker</div>
        <div style={abs(0, 68, 290, 34, { fontFamily: SANS, fontSize: 26, color: GREY, textAlign: "center" })}>OS-scheduled</div>
        <div style={abs(45, 108, 200, 40, { background: GREEN, color: "#fff", borderRadius: 20, fontFamily: MONO, fontWeight: 700, fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", opacity: seg(t, 4.3, 0.3) * keep })}>key: 7c1e</div>
      </div>

      {/* Server */}
      <div style={abs(1020, 230, 320, 260, { ...card, background: "#eef2ff" })}>
        <div style={abs(0, 12, 310, 52, { fontFamily: SANS, fontWeight: 800, fontSize: 46, textAlign: "center" })}>Server</div>
        <div style={abs(0, 62, 310, 32, { fontFamily: SANS, fontSize: 25, color: GREY, textAlign: "center" })}>key store, 24 h</div>
        <div style={abs(14, 108, 282, 50, { ...rowStyle(seg(t, 5.3, 0.3) * keep, GREEN, "#fff"), justifyContent: "center", fontFamily: MONO, fontWeight: 700, fontSize: 21 })}>7c1e seen: replay</div>
        <div style={abs(14, 172, 282, 50, { ...rowStyle(seg(t, 9.2, 0.3) * keep, ACC, "#fff"), justifyContent: "center", fontFamily: MONO, fontWeight: 700, fontSize: 21 })}>v12 wins, not clock</div>
      </div>

      {/* Local DB */}
      <div style={abs(960, 700, 380, 210, { ...card, background: "#eef2ff" })}>
        <div style={abs(0, 12, 370, 56, { fontFamily: SANS, fontWeight: 800, fontSize: 46, textAlign: "center" })}>Local DB</div>
        <div style={abs(0, 64, 370, 32, { fontFamily: SANS, fontSize: 25, color: GREY, textAlign: "center" })}>source of truth</div>
        <div style={abs(24, 112, 322, 70, { ...rowStyle(seg(t, 1.0, 0.3) * keep, dbBad ? RED : AMBER, dbBad ? "#fff1f4" : "#fffaf0"), paddingLeft: 14, gap: 8 })}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 21, flex: 1 }}>LIKE post_9021</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: SANS, fontWeight: 700, fontSize: 21, color: dbBad ? RED : AMBER, paddingRight: 10 }}>
            {dbBad ? <Cross size={24} color={RED} /> : <Clock size={24} color={AMBER} />}
            {dbBad ? "rolled back" : "pending"}
          </div>
        </div>
      </div>
      <div style={abs(960, 920, 380, 46, { background: ACC, color: "#fff", borderRadius: 23, fontFamily: SANS, fontWeight: 800, fontSize: 26, display: "flex", alignItems: "center", justifyContent: "center", opacity: seg(t, 10.6, 0.3) * keep })}>merge or ask the user</div>

      {/* labels */}
      {label(396, 370, "in order", pDrain, GREY, 120)}
      {label(826, 360, "key 7c1e", pSend, GREEN, 140)}
      {label(828, 462, "timeout / 503", pFail, AMBER, 190)}
      {label(560, 228, "backoff + jitter", pLoop, AMBER, 230)}
      {label(70, 562, "temp ID > server ID", seg(t, 2.9, 0.3), AMBER, 280)}
      {label(900, 584, "409: rolled back", pConf, RED, 230)}

      {/* legend */}
      {legend.map((txt, i) => {
        const a = act[i];
        return (
          <div key={txt} style={abs(80, 660 + i * 76, 480, 64, { background: "#fff", border: `4px solid ${a > 0.5 ? INK : "#cfcfcf"}`, borderRadius: 18, display: "flex", alignItems: "center", gap: 18, paddingLeft: 14, opacity: 0.55 + 0.45 * a, boxShadow: a > 0.5 ? "0 6px 14px rgba(0,0,0,0.16)" : "none" })}>
            <div style={{ width: 40, height: 40, borderRadius: 20, background: a > 0.5 ? ACC : "#d0d0d0", color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
            <div style={{ fontFamily: SANS, fontWeight: a > 0.5 ? 800 : 600, fontSize: 30, color: a > 0.5 ? INK : GREY }}>{txt}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
