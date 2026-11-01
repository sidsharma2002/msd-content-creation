import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ACC, AMBER, GREEN, GREY, GRADS, GRID, INK, MONO, RED, SANS } from "./theme";
import { Cross } from "./blocks";

// ONE fixed-camera flowchart, 4:3, silent, 12 s loop (frame 0 == last frame: everything resets at spec.flow.reset).
// spec.flow = {title, tag, reset?, boxes:[...], arrows:[...], chips:[...], steps:[{text,at}], seconds?}  (times are seconds on the 12 s loop)
export const FLOW_SECONDS = 12;
const seg = (t: number, a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
const lin = (t: number, a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const abs = (x: number, y: number, w: number, h: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const card: React.CSSProperties = { background: "#fff", border: `5px solid ${INK}`, borderRadius: 26, boxShadow: "0 8px 20px rgba(0,0,0,0.16)" };
const col: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" };
const TC: Record<string, string> = { ink: INK, green: GREEN, red: RED, grey: GREY, blue: ACC };

type Box = { id: string; x: number; y: number; w: number; h: number };
export type Side = "l" | "r" | "t" | "b";
const anchor = (b: Box, s: Side): [number, number] => (s === "l" ? [b.x, b.y + b.h / 2] : s === "r" ? [b.x + b.w, b.y + b.h / 2] : s === "t" ? [b.x + b.w / 2, b.y] : [b.x + b.w / 2, b.y + b.h]);
// orthogonal route between two box sides; returns path, arrow tip and head direction
export const route = (a: any, boxes: Box[]): { d: string; tip: [number, number]; dir: "l" | "r" | "u" | "d" } => {
  const dirOf: Record<Side, "l" | "r" | "u" | "d"> = { l: "r", r: "l", t: "d", b: "u" }; // arriving at side l moves right, etc.
  if (a.pts) {
    const pts: [number, number][] = a.pts;
    return { d: "M" + pts.map((p) => p.join(" ")).join(" L"), tip: pts[pts.length - 1], dir: a.dir };
  }
  const A = boxes.find((b) => b.id === a.from)!;
  const B = boxes.find((b) => b.id === a.to)!;
  const [x1, y1] = anchor(A, a.fromSide);
  let [x2, y2] = anchor(B, a.toSide);
  const dir = dirOf[a.toSide as Side];
  if (dir === "r") x2 -= 6; else if (dir === "l") x2 += 6; else if (dir === "d") y2 -= 6; else y2 += 6;
  let d: string;
  if (x1 === x2 || y1 === y2) d = `M${x1} ${y1} L${x2} ${y2}`;
  else if (a.fromSide === "l" || a.fromSide === "r") { const mx = a.mid ?? (x1 + x2) / 2; d = `M${x1} ${y1} H${mx} V${y2} H${x2}`; }
  else { const my = a.mid ?? (y1 + y2) / 2; d = `M${x1} ${y1} V${my} H${x2} V${y2}`; }
  return { d, tip: [x2, y2], dir };
};

const Arrow: React.FC<{ id: string; d: string; tip: [number, number]; dir: "l" | "r" | "u" | "d"; p: number; fade: number; color: string; dashed?: boolean }> = ({ id, d, tip, dir, p, fade, color, dashed }) => {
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

export const Flow: React.FC<{ spec: any }> = ({ spec }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const F = spec.flow;
  const reset = F.reset ?? 11.35;
  const keep = 1 - seg(t, reset, 0.5);
  const boxes: Box[] = F.boxes;

  const arrows = F.arrows.map((a: any, i: number) => ({ a, i, ...route(a, boxes), p: lin(t, a.at, a.dur ?? 0.5) }));
  const steps: { text: string; at: number }[] = F.steps ?? [];
  const act = steps.map((s, i) => seg(t, s.at, 0.25) * (1 - seg(t, steps[i + 1] ? steps[i + 1].at : reset, 0.25)));

  const label = (x: number, y: number, text: string, p: number, color: string, w: number) => (
    <div key={`${x}${y}${text}`} style={abs(x, y, w, 30, { fontFamily: MONO, fontSize: 23, fontWeight: 700, color, opacity: Math.min(1, p * 3) * keep, whiteSpace: "nowrap" })}>
      <span style={{ background: "#fff", padding: "1px 6px", borderRadius: 6 }}>{text}</span>
    </div>
  );

  return (
    <AbsoluteFill style={{ background: "#fff", backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`, backgroundSize: "40px 40px" }}>
      <div style={abs(80, 50, 400, 56, { background: INK, color: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 23, letterSpacing: 2, display: "flex", alignItems: "center", justifyContent: "center" })}>MOBILE SYSTEM DESIGN</div>
      <div style={abs(1100, 50, 260, 56, { border: `4px solid ${INK}`, background: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 26, display: "flex", alignItems: "center", justifyContent: "center" })}>{F.tag}</div>
      <div style={abs(80, 120, 1280, 84, { fontFamily: SANS, fontWeight: 800, fontSize: 70, letterSpacing: -2, color: INK, whiteSpace: "nowrap" })}>{F.title}</div>

      <svg width={1440} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {arrows.map((r: any) => <Arrow key={r.i} id={`fa${r.i}`} d={r.d} tip={r.tip} dir={r.dir} p={r.p} fade={keep} color={TC[r.a.tone ?? "ink"]} dashed={r.a.dashed} />)}
      </svg>

      {boxes.map((b: any) => {
        const dashed = !!b.dashed;
        const tone = b.tone === "blue" ? { background: "#eef2ff" } : {};
        if (b.rows) {
          return (
            <div key={b.id} style={abs(b.x, b.y, b.w, b.h, card)}>
              <div style={abs(24, 14, 200, 36, { fontFamily: MONO, fontWeight: 700, fontSize: 24, color: GREY, letterSpacing: 3 })}>{b.title}</div>
              {b.rows.map((r: any, i: number) => {
                const a = seg(t, r.at, 0.3) * keep;
                const loaded = r.loaded != null ? seg(t, r.loaded, 0.3) * keep : 0;
                const stale = r.stale != null ? seg(t, r.stale, 0.25) * keep : 0;
                const [g0, g1] = GRADS[(r.grad ?? i) % GRADS.length];
                return (
                  <div key={i} style={abs(15, 60 + i * 92, b.w - 40, 78, { border: "3px solid #d6d6d6", borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", gap: 14, paddingLeft: 12, opacity: a })}>
                    <div style={{ position: "relative", width: 54, height: 54, borderRadius: 10, background: "#e6e6e6", overflow: "hidden", flexShrink: 0 }}>
                      <div style={{ ...abs(0, 0, 54, 54), background: `linear-gradient(160deg, ${g0}, ${g1})`, opacity: loaded }} />
                      <div style={{ ...abs(0, 0, 54, 54), border: `3px solid ${RED}`, borderRadius: 10, background: "#fff1f4", display: "flex", alignItems: "center", justifyContent: "center", opacity: stale }}><Cross size={30} color={RED} /></div>
                    </div>
                    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26 }}>{r.text}</div>
                  </div>
                );
              })}
            </div>
          );
        }
        const withChip = !!b.chip;
        return (
          <div key={b.id} style={abs(b.x, b.y, b.w, b.h, { ...card, ...tone, ...(dashed ? { border: `5px dashed ${GREY}`, boxShadow: "none" } : {}), ...(withChip ? {} : col) })}>
            {withChip ? (
              <>
                <div style={abs(0, 16, b.w - 10, 48, { fontFamily: SANS, fontWeight: 800, fontSize: b.titleSize ?? 36, textAlign: "center", whiteSpace: "nowrap" })}>{b.title}</div>
                {b.sub && <div style={abs(0, 62, b.w - 10, 30, { fontFamily: SANS, fontSize: 24, color: GREY, textAlign: "center" })}>{b.sub}</div>}
                <div style={abs(30, 104, b.w - 70, 38, { border: `3px solid ${ACC}`, borderRadius: 14, background: "#fff", fontFamily: MONO, fontWeight: 700, fontSize: 21, display: "flex", alignItems: "center", justifyContent: "center", opacity: seg(t, b.chip.at, 0.3) * keep })}>{b.chip.text}</div>
              </>
            ) : (
              <>
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: b.titleSize ?? 42, color: dashed ? GREY : INK, whiteSpace: "nowrap" }}>{b.title}</div>
                {b.sub && <div style={{ fontFamily: SANS, fontSize: 25, color: GREY }}>{b.sub}</div>}
              </>
            )}
          </div>
        );
      })}

      {(F.chips ?? []).map((c: any, i: number) => {
        const [bg, fg, bd] = c.tone === "green" ? [GREEN, "#fff", ""] : c.tone === "redsoft" ? ["#fff1f4", RED, RED] : [AMBER, INK, ""];
        return <div key={i} style={abs(c.x, c.y, c.w, 44, { background: bg, color: fg, borderRadius: 22, border: bd ? `3px solid ${bd}` : "none", fontFamily: MONO, fontWeight: 700, fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", opacity: seg(t, c.at, 0.3) * keep })}>{c.text}</div>;
      })}

      {arrows.map((r: any) => (r.a.label ? label(r.a.label.x, r.a.label.y, r.a.label.text, r.p, TC[r.a.tone ?? "grey"] ?? GREY, r.a.label.w ?? 200) : null))}

      {steps.map((s, i) => {
        const a = act[i];
        const lg = F.legend ?? { x: 80, y: 660, w: 440 };
        return (
          <div key={i} style={abs(lg.x, lg.y + i * 76, lg.w, 64, { background: "#fff", border: `4px solid ${a > 0.5 ? INK : "#cfcfcf"}`, borderRadius: 18, display: "flex", alignItems: "center", gap: 18, paddingLeft: 14, opacity: 0.55 + 0.45 * a, boxShadow: a > 0.5 ? "0 6px 14px rgba(0,0,0,0.16)" : "none" })}>
            <div style={{ width: 40, height: 40, borderRadius: 20, background: a > 0.5 ? ACC : "#d0d0d0", color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
            <div style={{ fontFamily: SANS, fontWeight: a > 0.5 ? 800 : 600, fontSize: 28, color: a > 0.5 ? INK : GREY, whiteSpace: "nowrap" }}>{s.text}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
