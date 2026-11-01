import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import CAPS from "./day1_captions.json";

// Mobile System Design day 1 "Offline-first": one comp, two formats.
// 9:16 (1080x1920, Insta): nodes stacked vertically, camera flies down.  4:3 (1440x1080, LinkedIn): nodes side by side, camera flies right,
// each node = title strip on top + the same visual scaled up, burned-in captions at the bottom (LinkedIn autoplays muted).
// Node visuals are written in 9:16 node coordinates (1080x1920, content inside x 65-1015 / y 270-1248); the 4:3 layout scales them.
export const REEL_SECONDS = 67.4;
export const AUDIO = "msd_day1.wav";
const GAP = 1900; // tall node pitch
const GAPW = 2000; // wide node pitch
const INK = "#111111";
const GRID = "#e4e4e4";
const GREY = "#6a6a6a";
const ACC = "#2b59ff";
const GREEN = "#10a35a";
const RED = "#ff2d55";
const AMBER = "#f5a300";
const SANS = '"Inter","SF Pro Display","Helvetica Neue",Arial,sans-serif';
const MONO = '"SF Mono",Menlo,monospace';

// node k starts when its spoken line starts (from the whisper transcript of msd_day1_offline_first.wav)
const A = [0.3, 6.31, 11.8, 15.61, 26.3, 35.9, 43.6, 52.31, 59.07];
// loop mode (silent LinkedIn GIF/loop): 9 scenes + a duplicate of the hook so the last frame equals the first.
// R[k] = episode-local time at which node k is fully revealed; the loop plays each node's reveals sped up to that state, then holds.
export const LOOP_SECONDS = 12;
const LOOP_PITCH = 1.2;
const A_LOOP = Array.from({ length: 10 }, (_, k) => k * LOOP_PITCH);
const R = [5.6, 5.2, 3.2, 9.2, 8.8, 7.2, 8.2, 5.5, 7.3];
const ease = Easing.bezier(0.8, 0, 0.2, 1);
const mv = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

const Heart: React.FC<{ size: number; fill: string; stroke?: string }> = ({ size, fill, stroke = INK }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill={fill} stroke={stroke} strokeWidth={1.1} strokeLinejoin="round" />
  </svg>
);
const Plane: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill={color} /></svg>
);
const Wifi: React.FC<{ size: number; color: string; slash?: boolean }> = ({ size, color, slash }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z" fill={color} />
    {slash && <path d="M3 3l18 18" stroke={RED} strokeWidth={2.4} strokeLinecap="round" />}
  </svg>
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

const box = (x: number, y: number, w: number, h: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const card: React.CSSProperties = { background: "#fff", border: `5px solid ${INK}`, borderRadius: 28, boxShadow: "0 10px 24px rgba(0,0,0,0.18)" };
const center: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };

type TLine = string | { t: string; strike: number };

export const MsdEp: React.FC<{ loop?: boolean }> = ({ loop = false }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const wide = width > height;
  const FW = width;
  const FH = height;
  const t = f / fps;

  // node centres in world space
  const cx = (k: number) => (wide ? k * GAPW + FW / 2 : FW / 2);
  const cyy = (k: number) => (wide ? FH / 2 : k * GAP + FH / 2);
  const AA = loop ? A_LOOP : A;
  const FI = loop ? 0.3 : 0.45; // fly-in lead before a node's time
  const FO = loop ? 0.1 : 0.2;
  const cam = (tt: number) => {
    let k = 0;
    for (let i = 1; i < AA.length; i++) if (tt >= AA[i] - FI) k = i;
    let x = cx(k);
    let y = cyy(k);
    let dip = 0;
    if (k > 0) {
      const p = mv(tt, AA[k] - FI, AA[k] + FO);
      x = cx(k - 1) + (cx(k) - cx(k - 1)) * p;
      y = cyy(k - 1) + (cyy(k) - cyy(k - 1)) * p;
      dip = 0.3 * Math.sin(Math.PI * p);
    }
    const s = (1 - dip) * (loop ? 1 : Math.pow(1.3, 1 - mv(tt, 0, 1.1)));
    return { x, y, s };
  };
  // node-local time. Loop: node 0 starts settled; others replay their reveals at speed R/(0.5*pitch), starting just before the camera lands.
  const LT = (k: number) => {
    if (!loop) return t - A[k];
    if (k === 0) return R[0];
    const kk = k === 9 ? 0 : k;
    const local = Math.max(0, t - AA[k] + 0.25);
    return Math.min(R[kk], local * (R[kk] / (LOOP_PITCH * 0.5)));
  };
  const c = cam(t);
  const pc = cam(Math.max(0, f - 1) / fps);
  const bx = Math.min(Math.abs(c.x - pc.x) * c.s * 0.22, 70);
  const by = Math.min(Math.abs(c.y - pc.y) * c.s * 0.22, 70);

  const rv = (lt: number, at: number, d = 0.35) => interpolate(lt, [at, at + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const P = (lt: number, at: number) => spring({ frame: Math.max(0, (lt - at) * fps), fps, config: { damping: 13, stiffness: 150 } });
  const pop = (lt: number, at: number): React.CSSProperties => {
    const p = P(lt, at);
    return { opacity: Math.min(1, p * 2), transform: `scale(${0.85 + 0.15 * p})` };
  };

  // ---- shared layout pieces
  const Header = (label: string, lt: number) => (
    <>
      <div style={box(wide ? 80 : 65, wide ? 56 : 290, 270, 62, { border: `4px solid ${INK}`, borderRadius: 31, fontFamily: MONO, fontWeight: 700, fontSize: 28, ...center, ...pop(lt, 0) })}>{label}</div>
      <div style={box(wide ? 860 : 515, wide ? 70 : 305, 500, 34, { fontFamily: MONO, fontSize: 22, color: GREY, textAlign: "right", letterSpacing: 2, opacity: rv(lt, 0.1) })}>MOBILE SYSTEM DESIGN #01</div>
    </>
  );
  const Title = (lines: TLine[], size: number, lt: number) => {
    const text = (l: TLine) => (typeof l === "string" ? l : l.t);
    const Line = (l: TLine, sz: number) =>
      typeof l === "string" ? (
        l
      ) : (
        <span style={{ position: "relative", display: "inline-block" }}>
          {l.t}
          <span style={{ position: "absolute", left: -8, right: -8, top: "52%", height: sz * 0.07, background: RED, borderRadius: 4, transformOrigin: "0 50%", transform: `scaleX(${rv(lt, l.strike, 0.3)})` }} />
        </span>
      );
    const base: React.CSSProperties = { fontFamily: SANS, fontWeight: 800, letterSpacing: -size * 0.03, lineHeight: 1.05, color: INK, whiteSpace: "nowrap" };
    if (wide) {
      const n = lines.map(text).join(" ").length;
      const sz = Math.min(size, Math.floor(1280 / (n * 0.56)));
      const o = rv(lt, 0.15);
      return (
        <div style={box(80, 128, 1280, sz * 1.15, { ...base, fontSize: sz, opacity: o, transform: `translateY(${(1 - o) * 30}px)` })}>
          {lines.map((l, i) => (
            <React.Fragment key={i}>{i > 0 && " "}{Line(l, sz)}</React.Fragment>
          ))}
        </div>
      );
    }
    return (
      <>
        {lines.map((l, i) => {
          const o = rv(lt, 0.15 + i * 0.12);
          return (
            <div key={i} style={box(65, 365 + i * size * 1.08, 950, size * 1.1, { ...base, fontSize: size, opacity: o, transform: `translateY(${(1 - o) * 30}px)` })}>{Line(l, size)}</div>
          );
        })}
      </>
    );
  };
  // visual: tall coords as written; wide = scaled into the area below the title strip (y 270-920)
  const Vis = (bb: [number, number, number, number], kids: React.ReactNode) => {
    if (!wide) return <>{kids}</>;
    const [x, y, w, h] = bb;
    const s = Math.min(1.2, 1280 / w, 625 / h);
    const tx = 720 - (s * w) / 2 - s * x;
    const ty = 265 + (625 - s * h) / 2 - s * y;
    return <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${tx}px,${ty}px) scale(${s})` }}>{kids}</div>;
  };

  // ---- node 0: hook (abs 0.3 - 6.31)
  const N0 = (k = 0) => {
    const lt = LT(k);
    return (
      <>
        {Header("INTERVIEW Q", lt)}
        {Title(["Twitter feed,", "airplane mode."], 118, lt - 2.15)}
        {Vis([190, 720, 700, 380],
          <div style={box(190, 720, 700, 380, { ...card, ...pop(lt, 2.5) })}>
            <div style={box(28, 22, 400, 44, { display: "flex", alignItems: "center", gap: 12, fontFamily: MONO, fontSize: 26, color: GREY })}><Plane size={34} color={INK} />No Service</div>
            <div style={box(590, 18, 70, 52)}><Wifi size={52} color="#bbb" slash /></div>
            <div style={box(0, 80, 700, 3, { background: "#e4e4e4" })} />
            <div style={box(28, 110, 76, 76, { borderRadius: 38, background: ACC })} />
            <div style={box(124, 112, 500, 40, { fontFamily: SANS, fontWeight: 700, fontSize: 30 })}>@mobile_dev</div>
            <div style={box(124, 156, 540, 40, { fontFamily: SANS, fontSize: 30, color: "#333" })}>Offline-first is magic.</div>
            <div style={box(28, 260, 200, 80, { display: "flex", alignItems: "center", gap: 14, fontFamily: SANS, fontWeight: 700, fontSize: 36, color: GREY })}>
              <Heart size={60} fill="none" stroke={GREY} />41
            </div>
            <div style={box(380, 250, 290, 70, { background: GREEN, color: "#fff", borderRadius: 35, fontFamily: SANS, fontWeight: 800, fontSize: 34, ...center, ...pop(lt, 4.87) })}>Airplane ON</div>
          </div>
        )}
      </>
    );
  };

  // ---- node 1: the common answer (abs 6.31 - 11.8)
  const N1 = () => {
    const lt = LT(1);
    return (
      <>
        {Header("THE TRAP", lt)}
        {Title(["Common answer:", "cache the API"], 100, lt)}
        {Vis([90, 640, 900, 500],
          <>
            <div style={box(90, 640, 900, 380, { ...card, ...pop(lt, 0.9) })}>
              <div style={box(30, 20, 600, 50, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>CACHE ONLY</div>
              <div style={box(24, 90, 852, 120, { border: `4px solid ${GREEN}`, borderRadius: 22, background: "#eefaf3", display: "flex", alignItems: "center", paddingLeft: 26, gap: 20, ...pop(lt, 1.9) })}>
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36, flex: 1 }}>READ <span style={{ color: GREY, fontWeight: 400 }}>feed</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: SANS, fontWeight: 700, fontSize: 30, color: GREEN, minWidth: 220, paddingRight: 24 }}><Check size={38} color={GREEN} />from cache</div>
              </div>
              <div style={box(24, 236, 852, 120, { border: `4px solid ${RED}`, borderRadius: 22, background: "#fff1f4", display: "flex", alignItems: "center", paddingLeft: 26, gap: 20, ...pop(lt, 4.2) })}>
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36, flex: 1 }}>WRITE <span style={{ color: GREY, fontWeight: 400 }}>like</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: SANS, fontWeight: 700, fontSize: 32, color: RED, minWidth: 220 }}><Cross size={38} color={RED} />fails</div>
              </div>
            </div>
            <div style={box(290, 1060, 500, 80, { background: RED, color: "#fff", borderRadius: 40, fontFamily: SANS, fontWeight: 800, fontSize: 42, ...center, ...pop(lt, 4.8) })}>reads only</div>
          </>
        )}
      </>
    );
  };

  // ---- node 2: the plan (abs 11.8 - 15.61)
  const N2 = () => {
    const lt = LT(2);
    const rows: [string, string, string][] = [["1", "Read from the DB", "DB"], ["2", "Write first", "optimistic"], ["3", "Queue the action", "queue"], ["4", "Sync later", "sync"]];
    return (
      <>
        {Header("THE PLAN", lt)}
        {Title(["The fix:", "4 steps"], 120, lt)}
        {Vis([90, 640, 900, 558],
          <>
            {rows.map(([n, label, tag], i) => (
              <div key={n} style={box(90, 640 + i * 146, 900, 120, { ...card, borderRadius: 24, boxShadow: "none", display: "flex", alignItems: "center", paddingLeft: 24, gap: 24, ...pop(lt, 1.0 + i * 0.55) })}>
                <div style={{ width: 72, height: 72, borderRadius: 36, background: ACC, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 40, ...center }}>{n}</div>
                <div style={{ flex: 1, fontFamily: SANS, fontWeight: 800, fontSize: 46 }}>{label}</div>
                <div style={{ paddingRight: 28, fontFamily: MONO, fontSize: 26, color: GREY }}>{tag}</div>
              </div>
            ))}
          </>
        )}
      </>
    );
  };

  // ---- node 3: step 1, UI reads the DB (abs 15.61 - 26.3)
  const N3 = () => {
    const lt = LT(3);
    const arrow = (x: number, y1: number, y2: number, at: number) => {
      const p = rv(lt, at, 0.4);
      return (
        <svg key={y1} width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <path d={`M${x} ${y1} V${y1 + (y2 - y1) * p}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          {p > 0.95 && <path d={`M${x - 16} ${y2 + 18} L${x} ${y2} L${x + 16} ${y2 + 18}`} stroke={INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
        </svg>
      );
    };
    const row = (y: number, label: string, at: number, fill = "#fff") => (
      <div style={box(90, y, 470, 120, { ...card, background: fill, fontFamily: SANS, fontWeight: 800, fontSize: 46, ...center, ...pop(lt, at) })}>{label}</div>
    );
    return (
      <>
        {Header("STEP 1 / 4", lt)}
        {Title(["UI reads", "the database"], 100, lt)}
        {Vis([90, 640, 925, 540],
          <>
            {row(640, "UI", 1.1)}
            <div style={box(600, 672, 415, 56, { fontFamily: SANS, fontSize: 32, color: GREY, opacity: rv(lt, 1.5) })}>what you see</div>
            <div style={box(700, 850, 300, 120, { border: `5px dashed ${GREY}`, borderRadius: 28, background: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 46, color: GREY, ...center, ...pop(lt, 2.0) })}>API</div>
            <div style={box(560, 907, 140, 0, { borderTop: `5px dashed ${GREY}`, opacity: rv(lt, 2.1) })} />
            <div style={box(600, 879, 60, 60, { borderRadius: 30, background: RED, ...center, ...pop(lt, 2.7) })}><Cross size={36} color="#fff" /></div>
            {row(1060, "Local DB", 4.2, "#eef2ff")}
            <div style={box(600, 1092, 415, 56, { fontFamily: SANS, fontSize: 32, color: GREY, opacity: rv(lt, 4.5) })}>source of truth</div>
            {row(850, "Repository", 6.7)}
            {arrow(325, 1060, 982, 7.3)}
            {arrow(325, 850, 772, 8.6)}
          </>
        )}
      </>
    );
  };

  // ---- node 4: step 2, optimistic write (abs 26.3 - 35.9)
  const N4 = () => {
    const lt = LT(4);
    const red = lt >= 4.8;
    const hp = P(lt, 4.8);
    const ripple = interpolate(lt, [1.0, 1.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <>
        {Header("STEP 2 / 4", lt)}
        {Title(["Write first,", "ask later"], 100, lt)}
        {Vis([130, 640, 820, 592],
          <>
            <div style={box(190, 640, 700, 360, { ...card, ...pop(lt, 0.5) })}>
              <div style={box(110, 70, 220, 220, { transform: `scale(${red ? 1.4 - 0.4 * hp : 1})` })}><Heart size={220} fill={red ? RED : "none"} stroke={red ? RED : GREY} /></div>
              <div style={box(380, 100, 260, 140, { fontFamily: SANS, fontWeight: 800, fontSize: 120, color: red ? RED : GREY })}>{red ? 42 : 41}</div>
              {ripple > 0 && ripple < 1 && <div style={box(220 - 90 * ripple, 180 - 90 * ripple, 180 * ripple, 180 * ripple, { borderRadius: "50%", border: `5px solid ${ACC}`, opacity: 1 - ripple })} />}
              {lt >= 6.0 && <div style={box(470, 262, 200, 56, { background: GREEN, color: "#fff", borderRadius: 28, fontFamily: MONO, fontWeight: 700, fontSize: 30, ...center, ...pop(lt, 6.0) })}>0 ms</div>}
            </div>
            <div style={box(130, 1040, 820, 84, { background: INK, color: "#fff", borderRadius: 18, fontFamily: MONO, fontWeight: 700, fontSize: 38, paddingLeft: 30, display: "flex", alignItems: "center", ...pop(lt, 2.2) })}>db.like(<span style={{ color: "#8fb0ff" }}>tweet_4821</span>)</div>
            <div style={box(240, 1148, 600, 84, { background: ACC, color: "#fff", borderRadius: 42, fontFamily: SANS, fontWeight: 800, fontSize: 44, ...center, ...pop(lt, 8.1) })}>optimistic UI</div>
          </>
        )}
      </>
    );
  };

  // ---- nodes 5 + 6: pending queue / sync
  const ROWS = [
    { op: "LIKE", id: "tweet_4821" },
    { op: "LIKE", id: "tweet_4822" },
    { op: "LIKE", id: "tweet_4790" },
  ];
  const Queue = (lt: number, mode: "pending" | "sync") => {
    const synced = [lt >= 2.6, lt >= 3.4, false];
    const failed = lt >= 4.83;
    const grey = lt >= 6.0;
    return (
      <div style={box(90, 590, 900, 530, { ...card, ...pop(lt, mode === "pending" ? 0.5 : 0.3) })}>
        <div style={box(30, 20, 400, 50, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>PENDING QUEUE</div>
        {mode === "pending" && <div style={box(470, 20, 280, 48, { background: INK, color: "#fff", borderRadius: 24, fontFamily: MONO, fontWeight: 700, fontSize: 26, ...center, ...pop(lt, 3.9) })}>saved on disk</div>}
        <div style={box(790, 18, 80, 48, { background: INK, color: "#fff", borderRadius: 24, fontFamily: MONO, fontWeight: 700, fontSize: 28, ...center })}>{mode === "sync" ? 3 - synced.filter(Boolean).length : 3}</div>
        {ROWS.map((r, i) => {
          const at = 1.3 + i * 0.8;
          const done = mode === "sync" && synced[i];
          const bad = mode === "sync" && i === 2 && failed;
          return (
            <div key={r.id} style={box(24, 90 + i * 145, 852, 120, { border: `4px solid ${bad ? RED : done ? GREEN : INK}`, borderRadius: 22, background: bad ? "#fff1f4" : done ? "#eefaf3" : "#fff", display: "flex", alignItems: "center", paddingLeft: 24, gap: 20, ...(mode === "pending" ? { opacity: Math.min(1, P(lt, at) * 2), transform: `translateX(${(1 - rv(lt, at, 0.4)) * 120}px)` } : {}) })}>
              <Heart size={52} fill={bad && grey ? "none" : RED} stroke={bad && grey ? GREY : RED} />
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, flex: 1 }}>{r.op} <span style={{ color: GREY, fontWeight: 400 }}>{r.id}</span></div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: SANS, fontWeight: 700, fontSize: 30, color: bad ? RED : done ? GREEN : AMBER, minWidth: 190 }}>
                {bad ? <Cross size={36} color={RED} /> : done ? <Check size={36} color={GREEN} /> : <Clock size={36} color={AMBER} />}
                {bad ? "rejected" : done ? "synced" : "pending"}
              </div>
            </div>
          );
        })}
      </div>
    );
  };
  const N5 = () => {
    const lt = LT(5);
    return (
      <>
        {Header("STEP 3 / 4", lt)}
        {Title(["Queue it"], 124, lt)}
        {Vis([90, 590, 900, 640],
          <>
            {Queue(lt, "pending")}
            <div style={box(260, 1150, 560, 80, { background: AMBER, color: INK, borderRadius: 40, fontFamily: SANS, fontWeight: 800, fontSize: 42, ...center, ...pop(lt, 6.7) })}>nothing is lost</div>
          </>
        )}
      </>
    );
  };
  const N6 = () => {
    const lt = LT(6);
    return (
      <>
        {Header("STEP 4 / 4", lt)}
        {Title(["Online? Sync."], 104, lt)}
        {Vis([90, 480, 910, 750],
          <>
            <div style={box(900, 480, 100, 100, { ...pop(lt, 1.1) })}><Wifi size={100} color={GREEN} /></div>
            {Queue(lt, "sync")}
            {lt >= 6.7 && <div style={box(160, 1150, 760, 80, { background: INK, color: "#fff", borderRadius: 40, fontFamily: SANS, fontWeight: 800, fontSize: 42, ...center, ...pop(lt, 6.7) })}>{lt >= 7.7 ? "tell the user" : "roll back local state"}</div>}
          </>
        )}
      </>
    );
  };

  // ---- node 7: takeaway (abs 52.31 - 59.07)
  const N7 = () => {
    const lt = LT(7);
    return (
      <>
        {Header("TAKEAWAY", lt)}
        {Title(["Not this:", { t: "add a cache", strike: 1.7 }], 110, lt)}
        {Vis([90, 640, 900, 440],
          <>
            <div style={box(90, 640, 900, 200, { ...card, background: "#eef2ff", ...pop(lt, 3.7) })}>
              <div style={box(40, 28, 820, 90, { fontFamily: SANS, fontWeight: 800, fontSize: 72 })}>Database</div>
              <div style={box(40, 120, 820, 56, { fontFamily: SANS, fontSize: 36, color: GREY })}>the source of truth</div>
            </div>
            <div style={box(90, 880, 900, 200, { ...card, border: `5px dashed ${GREY}`, boxShadow: "none", ...pop(lt, 5.0) })}>
              <div style={box(40, 28, 820, 90, { fontFamily: SANS, fontWeight: 800, fontSize: 72, color: GREY })}>Network</div>
              <div style={box(40, 120, 820, 56, { fontFamily: SANS, fontSize: 36, color: GREY })}>just a sync job</div>
            </div>
          </>
        )}
      </>
    );
  };

  // ---- node 8: teaser (abs 59.07 - end)
  const N8 = () => {
    const lt = LT(8);
    const chips = ["Retries", "Ordering", "Conflicts"];
    const at = [3.2, 3.7, 4.4];
    const pulse = lt > 6.4 ? 1 + 0.05 * Math.sin((lt - 6.4) * 9) : 1;
    return (
      <>
        {Header("NEXT", lt)}
        {Title(["Next: how the", "queue syncs"], 100, lt)}
        {Vis([90, 640, 900, 610],
          <>
            <div style={box(90, 640, 900, 140, { ...card, display: "flex", alignItems: "center", paddingLeft: 30, ...pop(lt, 0.7) })}>
              <div style={{ flex: 1, fontFamily: MONO, fontWeight: 700, fontSize: 32, color: GREY, letterSpacing: 3 }}>PENDING QUEUE</div>
              <div style={{ width: 90, height: 90, borderRadius: 45, background: ACC, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 64, marginRight: 24, ...center }}>?</div>
            </div>
            {chips.map((ch, i) => (
              <div key={ch} style={box(90 + i * 310, 820, 280, 110, { ...card, borderRadius: 24, boxShadow: "none", fontFamily: SANS, fontWeight: 800, fontSize: 36, ...center, ...pop(lt, at[i]) })}>{ch}</div>
            ))}
            <div style={box(190, 1010, 700, 120, { background: ACC, color: "#fff", borderRadius: 60, fontFamily: SANS, fontWeight: 800, fontSize: 56, ...center, transform: `scale(${(0.85 + 0.15 * P(lt, 6.2)) * pulse})`, opacity: Math.min(1, P(lt, 6.2) * 2) })}>+ Follow</div>
            <div style={box(240, 1160, 600, 66, { border: `3px solid ${GREY}`, borderRadius: 33, background: "#fff", fontFamily: SANS, fontWeight: 600, fontSize: 32, color: GREY, ...center, ...pop(lt, 6.8) })}>Day 2: tomorrow</div>
          </>
        )}
      </>
    );
  };

  const base = [() => N0(), N1, N2, N3, N4, N5, N6, N7, N8];
  const nodes = loop ? [...base, () => N0(9)] : base;
  const Link = (k: number) => {
    const p = loop
      ? interpolate(t, [AA[k + 1] - 0.3, AA[k + 1] - 0.05], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
      : interpolate(t, [A[k + 1] - 1.2, A[k + 1] - 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    // loop: the link into the duplicate hook ends off-screen so the last frame equals the first
    const endX = loop && k === 8 ? (k + 1) * GAPW - 40 : (k + 1) * GAPW + 50;
    const [x1, y1, x2, y2] = wide ? [k * GAPW + 1390, 540, endX, 540] : [540, k * GAP + 1262, 540, (k + 1) * GAP + 262];
    const dot = (xx: number, yy: number) => <circle cx={xx} cy={yy} r={13} fill={INK} stroke="#fff" strokeWidth={4} />;
    return (
      <g key={k}>
        <path d={`M${x1} ${y1} L${x2} ${y2}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />
        {p > 0 && dot(x1, y1)}
        {p > 0.98 && dot(x2, y2)}
      </g>
    );
  };

  // sfx: [file, start, volume]. Voice is the loudest thing, keep these low.
  const rel = (k: number, at: number): number => A[k] + at;
  const SFX: [string, number, number][] = [
    ...A.slice(1).map((a): [string, number, number] => ["whoosh", a - 0.5, 0.3]),
    ["pop", rel(0, 2.5), 0.25], ["ding", rel(0, 4.87), 0.25],
    ["pop", rel(1, 0.9), 0.25], ["ding", rel(1, 1.9), 0.25], ["pop_soft", rel(1, 4.2), 0.25], ["pop", rel(1, 4.8), 0.3],
    ["pop_soft", rel(2, 1.0), 0.25], ["pop_soft", rel(2, 1.55), 0.25], ["pop_soft", rel(2, 2.1), 0.25], ["pop_soft", rel(2, 2.65), 0.25],
    ["pop", rel(3, 1.1), 0.25], ["pop", rel(3, 2.0), 0.25], ["pop_soft", rel(3, 2.7), 0.3], ["pop", rel(3, 4.2), 0.25], ["pop", rel(3, 6.7), 0.25],
    ["pop", rel(4, 0.5), 0.25], ["pop", rel(4, 2.2), 0.25], ["bell", rel(4, 4.8), 0.3], ["ding", rel(4, 6.0), 0.25], ["pop", rel(4, 8.1), 0.3],
    ["pop_soft", rel(5, 1.3), 0.25], ["pop_soft", rel(5, 2.1), 0.25], ["pop_soft", rel(5, 2.9), 0.25], ["pop", rel(5, 3.9), 0.25], ["ding", rel(5, 6.7), 0.25],
    ["ding", rel(6, 2.6), 0.25], ["ding", rel(6, 3.4), 0.25], ["pop", rel(6, 4.83), 0.3], ["pop", rel(6, 6.7), 0.25],
    ["pop", rel(7, 1.7), 0.25], ["pop", rel(7, 3.7), 0.3], ["pop_soft", rel(7, 5.0), 0.25],
    ["pop_soft", rel(8, 3.2), 0.25], ["pop_soft", rel(8, 3.7), 0.25], ["pop_soft", rel(8, 4.4), 0.25], ["pop", rel(8, 6.2), 0.3], ["sparkle", rel(8, 6.3), 0.25],
  ];

  const cap = (CAPS as [number, number, string][]).find(([a, b]) => t >= a - 0.05 && t <= b + 0.25);

  return (
    <AbsoluteFill style={{ background: "#fff", overflow: "hidden" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="mb" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={`${bx} ${by}`} />
          </filter>
        </defs>
      </svg>
      <div style={{ position: "absolute", inset: 0, filter: bx + by > 0.3 ? "url(#mb)" : undefined }}>
        <div
          style={{
            position: "absolute",
            inset: -700,
            backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`,
            backgroundSize: `${40 * c.s}px ${40 * c.s}px`,
            backgroundPosition: `${FW / 2 - c.x * c.s + 700}px ${FH / 2 - c.y * c.s + 700}px`,
          }}
        />
        <div style={{ position: "absolute", left: 0, top: 0, width: FW, height: FH, transformOrigin: "0 0", transform: `translate(${FW / 2}px,${FH / 2}px) scale(${c.s}) translate(${-c.x}px,${-c.y}px)` }}>
          <svg width={FW} height={FH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{(loop ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7]).map(Link)}</svg>
          {nodes.map((N, k) =>
            (loop ? t > AA[k] - 1 : t > AA[k] - 2) && (k === nodes.length - 1 || t < AA[k + 1] + (loop ? 0.8 : 1.5)) ? (
              <div key={k} style={{ position: "absolute", left: wide ? k * GAPW : 0, top: wide ? 0 : k * GAP, width: FW, height: FH }}>{N()}</div>
            ) : null
          )}
        </div>
      </div>
      {wide && !loop && cap && (
        <div style={{ position: "absolute", left: 100, right: 100, bottom: 38, display: "flex", justifyContent: "center", opacity: Math.min(1, (t - cap[0] + 0.05) * 12) }}>
          <div style={{ background: "#fff", border: `3px solid ${INK}`, borderRadius: 18, padding: "10px 26px", fontFamily: SANS, fontWeight: 600, fontSize: 38, lineHeight: 1.25, color: INK, textAlign: "center", boxShadow: "0 6px 16px rgba(0,0,0,0.16)" }}>{cap[2]}</div>
        </div>
      )}
      {!loop && <Audio src={staticFile(AUDIO)} />}
      {(loop ? [] : SFX).map(([n, at, v], i) => (
        <Sequence key={i} from={Math.round(at * fps)}>
          <Audio src={staticFile(`sfx/${n}.wav`)} volume={v} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
