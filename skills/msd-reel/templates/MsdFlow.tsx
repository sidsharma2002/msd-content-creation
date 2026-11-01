import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Mobile System Design #01 as ONE fixed-camera flowchart (LinkedIn loop, 4:3, silent).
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

const HEART = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";
const WIFI = "M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z";

const Heart: React.FC<{ size: number; red: number }> = ({ size, red }) => (
  <div style={{ position: "relative", width: size, height: size }}>
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", inset: 0 }}><path d={HEART} fill="none" stroke={GREY} strokeWidth={1.2} strokeLinejoin="round" /></svg>
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", inset: 0, opacity: red }}><path d={HEART} fill={RED} stroke={RED} strokeWidth={1.2} strokeLinejoin="round" /></svg>
  </div>
);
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
  const pRead = lin(t, 0.9, 0.5), pRender = lin(t, 1.4, 0.4);
  const pTap = lin(t, 3.3, 0.35), pWrite = lin(t, 3.7, 0.55);
  const pEnq = lin(t, 6.0, 0.6);
  const pSync = lin(t, 8.6, 0.4), pRoll = lin(t, 9.2, 0.7);
  const heart4821 = seg(t, 4.3, 0.2) * keep;
  const heart4790 = t < 11.35 ? 1 - seg(t, 9.9, 0.2) : seg(t, 11.35, 0.5);
  const online = seg(t, 8.2, 0.2) * keep;
  const ripple = interpolate(t, [3.4, 3.95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // legend: active step amount
  const win: [number, number][] = [[0.7, 3.2], [3.2, 5.9], [5.9, 8.2], [8.2, 11.35]];
  const act = win.map(([a, b]) => seg(t, a, 0.25) * (1 - seg(t, b, 0.25)));
  const legend = ["Read from the DB", "Write first", "Queue it", "Sync, or roll back"];

  const label = (x: number, y: number, text: string, p: number, color = GREY, w = 200) => (
    <div style={abs(x, y, w, 30, { fontFamily: MONO, fontSize: 23, fontWeight: 700, color, opacity: Math.min(1, p * 3) * keep, whiteSpace: "nowrap" })}>
      <span style={{ background: "#fff", padding: "1px 6px", borderRadius: 6 }}>{text}</span>
    </div>
  );

  const rowStyle = (alpha: number, border: string, bg: string): React.CSSProperties => ({ border: `3px solid ${border}`, background: bg, borderRadius: 14, opacity: alpha, display: "flex", alignItems: "center" });
  const q1 = seg(t, 6.3, 0.3) * keep;
  const q2 = seg(t, 7.0, 0.3) * keep;
  const q1bad = t >= 9.0;
  const q2ok = t >= 10.3;

  return (
    <AbsoluteFill style={{ background: "#fff", backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`, backgroundSize: "40px 40px" }}>
      {/* header */}
      <div style={abs(80, 50, 400, 56, { background: INK, color: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 23, letterSpacing: 2, display: "flex", alignItems: "center", justifyContent: "center" })}>MOBILE SYSTEM DESIGN</div>
      <div style={abs(1100, 50, 260, 56, { border: `4px solid ${INK}`, background: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 26, display: "flex", alignItems: "center", justifyContent: "center" })}>#01 OFFLINE</div>
      <div style={abs(80, 120, 1280, 84, { fontFamily: SANS, fontWeight: 800, fontSize: 70, letterSpacing: -2, color: INK, whiteSpace: "nowrap" })}>Why Like works in airplane mode</div>

      {/* arrows below boxes */}
      <svg width={1440} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <Arrow id="a_rd" d="M1000 340 H920 V520 H826" tip={[826, 520]} dir="l" p={pRead} fade={keep} />
        <Arrow id="a_rn" d="M520 520 H406" tip={[406, 520]} dir="l" p={pRender} fade={keep} />
        <Arrow id="a_tp" d="M400 440 H514" tip={[514, 440]} dir="r" p={pTap} fade={keep} />
        <Arrow id="a_wr" d="M820 440 H880 V270 H994" tip={[994, 270]} dir="r" p={pWrite} fade={keep} />
        <Arrow id="a_eq" d="M740 560 V600 H994" tip={[994, 600]} dir="r" p={pEnq} fade={keep} />
        <Arrow id="a_sy" d="M1170 720 V824" tip={[1170, 824]} dir="d" p={pSync} fade={keep} color={GREEN} />
        <Arrow id="a_rb" d="M1000 900 H600 V566" tip={[600, 566]} dir="u" p={pRoll} fade={keep} color={RED} dashed />
        {/* network divider */}
        <path d="M980 770 H1360" stroke={GREY} strokeWidth={4} strokeDasharray="14 10" opacity={1 - online} />
        <path d="M980 770 H1360" stroke={GREEN} strokeWidth={4} opacity={online} />
      </svg>

      {/* UI */}
      <div style={abs(80, 330, 320, 280, card)}>
        <div style={abs(24, 14, 160, 36, { fontFamily: MONO, fontWeight: 700, fontSize: 24, color: GREY, letterSpacing: 3 })}>FEED</div>
        <div style={abs(190, 12, 100, 40, { background: GREEN, color: "#fff", borderRadius: 20, fontFamily: MONO, fontWeight: 700, fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center", opacity: seg(t, 4.4, 0.2) * keep })}>0 ms</div>
        {[["4790", heart4790], ["4821", heart4821]].map(([id, red], i) => (
          <div key={id as string} style={abs(15, 66 + i * 82, 280, 66, { ...rowStyle(1, "#d6d6d6", "#fff"), gap: 14, paddingLeft: 16 })}>
            <Heart size={42} red={red as number} />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28 }}>tweet_{id}</div>
          </div>
        ))}
        {ripple > 0 && ripple < 1 && <div style={abs(15 + 16 + 21 - 50 * ripple, 66 + 82 + 33 - 50 * ripple, 100 * ripple, 100 * ripple, { borderRadius: "50%", border: `5px solid ${ACC}`, opacity: 1 - ripple })} />}
      </div>

      {/* Repository */}
      <div style={abs(520, 400, 300, 160, { ...card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" })}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44 }}>Repository</div>
        <div style={{ fontFamily: SANS, fontSize: 26, color: GREY }}>the mediator</div>
      </div>

      {/* Local DB */}
      <div style={abs(1000, 230, 340, 170, { ...card, background: "#eef2ff" })}>
        <div style={abs(0, 14, 330, 56, { fontFamily: SANS, fontWeight: 800, fontSize: 46, textAlign: "center" })}>Local DB</div>
        <div style={abs(0, 66, 330, 34, { fontFamily: SANS, fontSize: 26, color: GREY, textAlign: "center" })}>source of truth</div>
        <div style={abs(30, 108, 270, 38, { ...rowStyle(seg(t, 4.6, 0.3) * keep, ACC, "#fff"), justifyContent: "center", fontFamily: MONO, fontWeight: 700, fontSize: 23 })}>4821 liked = true</div>
      </div>

      {/* Pending queue */}
      <div style={abs(1000, 470, 340, 250, card)}>
        <div style={abs(18, 14, 200, 30, { fontFamily: MONO, fontWeight: 700, fontSize: 21, color: GREY, letterSpacing: 2 })}>PENDING QUEUE</div>
        <div style={abs(228, 10, 90, 34, { background: INK, color: "#fff", borderRadius: 17, fontFamily: MONO, fontWeight: 700, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", opacity: seg(t, 7.5, 0.3) * keep })}>on disk</div>
        {[{ id: "4790", a: q1, bad: q1bad, ok: false }, { id: "4821", a: q2, bad: false, ok: q2ok }].map((r, i) => (
          <div key={r.id} style={abs(14, 62 + i * 76, 308, 64, { ...rowStyle(r.a, r.bad ? RED : r.ok ? GREEN : INK, r.bad ? "#fff1f4" : r.ok ? "#eefaf3" : "#fff"), paddingLeft: 12, gap: 8 })}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, flex: 1 }}>LIKE {r.id}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: SANS, fontWeight: 700, fontSize: 22, color: r.bad ? RED : r.ok ? GREEN : AMBER, paddingRight: 10 }}>
              {r.bad ? <Cross size={26} color={RED} /> : r.ok ? <Check size={26} color={GREEN} /> : <Clock size={26} color={AMBER} />}
              {r.bad ? "rejected" : r.ok ? "synced" : "pending"}
            </div>
          </div>
        ))}
      </div>

      {/* network pill */}
      <div style={abs(1000, 745, 168, 50, { background: "#fff", border: `4px solid ${online > 0.5 ? GREEN : GREY}`, borderRadius: 25, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: MONO, fontWeight: 700, fontSize: 22, color: online > 0.5 ? GREEN : GREY })}>
        <svg width={30} height={30} viewBox="0 0 24 24"><path d={WIFI} fill={online > 0.5 ? GREEN : "#bbb"} />{online <= 0.5 && <path d="M3 3l18 18" stroke={RED} strokeWidth={2.6} strokeLinecap="round" />}</svg>
        {online > 0.5 ? "online" : "offline"}
      </div>

      {/* API */}
      <div style={abs(1000, 830, 340, 150, { ...card, border: `5px dashed ${GREY}`, boxShadow: "none", opacity: 1 - online, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" })}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, color: GREY }}>API</div>
        <div style={{ fontFamily: SANS, fontSize: 26, color: GREY }}>server</div>
      </div>
      <div style={abs(1000, 830, 340, 150, { ...card, opacity: online, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" })}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52 }}>API</div>
        <div style={{ fontFamily: SANS, fontSize: 26, color: GREY }}>server</div>
      </div>

      {/* labels */}
      {label(406, 404, "tap", pTap, GREY, 100)}
      {label(406, 530, "render", pRender, GREY, 120)}
      {label(716, 336, "write first", pWrite, GREY, 160)}
      {label(836, 530, "observe", pRead, GREY, 120)}
      {label(770, 570, "enqueue", pEnq, GREY, 140)}
      {label(1182, 785, "sync in order", pSync, GREEN, 190)}
      {label(640, 862, "rejected: roll back", pRoll, RED, 280)}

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
