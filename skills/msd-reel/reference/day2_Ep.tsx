import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import CAPS from "./captions.json";

// Mobile System Design day 2 "Sync engine for the offline queue": one comp, two formats.
// 9:16 (1080x1920, Insta): nodes stacked vertically, camera flies down.  4:3 (1440x1080, LinkedIn): nodes side by side, camera flies right,
// each node = title strip on top + the same visual scaled up, burned-in captions at the bottom (LinkedIn autoplays muted).
// Node visuals are written in 9:16 node coordinates (1080x1920, content inside x 65-1015 / y 270-1248); the 4:3 layout scales them.
export const REEL_SECONDS = 84.3;
export const AUDIO = "msd_day2.wav";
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

// node k starts when its spoken line starts (whisper transcript of msd_day2.wav):
// hook, trap, step 1-4, takeaway, teaser
const A = [0.3, 9.5, 18.06, 33.56, 47.76, 61.86, 75.76, 79.86];
const ease = Easing.bezier(0.8, 0, 0.2, 1);
const mv = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

const Heart: React.FC<{ size: number; fill: string; stroke?: string }> = ({ size, fill, stroke = INK }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill={fill} stroke={stroke} strokeWidth={1.1} strokeLinejoin="round" />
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
const Bookmark: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z" fill={color} /></svg>
);

const box = (x: number, y: number, w: number, h: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const card: React.CSSProperties = { background: "#fff", border: `5px solid ${INK}`, borderRadius: 28, boxShadow: "0 10px 24px rgba(0,0,0,0.18)" };
const center: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };
const pill = (bg: string, color: string, size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ background: bg, color, borderRadius: 999, fontFamily: SANS, fontWeight: 800, fontSize: size, ...center, ...extra });

type TLine = string | { t: string; strike: number };

export const MsdEp: React.FC = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const wide = width > height;
  const FW = width;
  const FH = height;
  const t = f / fps;

  // node centres in world space
  const cx = (k: number) => (wide ? k * GAPW + FW / 2 : FW / 2);
  const cyy = (k: number) => (wide ? FH / 2 : k * GAP + FH / 2);
  const FI = 0.45; // fly-in lead before a node's time
  const FO = 0.2;
  const cam = (tt: number) => {
    let k = 0;
    for (let i = 1; i < A.length; i++) if (tt >= A[i] - FI) k = i;
    let x = cx(k);
    let y = cyy(k);
    let dip = 0;
    if (k > 0) {
      const p = mv(tt, A[k] - FI, A[k] + FO);
      x = cx(k - 1) + (cx(k) - cx(k - 1)) * p;
      y = cyy(k - 1) + (cyy(k) - cyy(k - 1)) * p;
      dip = 0.3 * Math.sin(Math.PI * p);
    }
    const s = (1 - dip) * Math.pow(1.3, 1 - mv(tt, 0, 1.1));
    return { x, y, s };
  };
  const LT = (k: number) => t - A[k];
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
      <div style={box(wide ? 860 : 515, wide ? 70 : 305, 500, 34, { fontFamily: MONO, fontSize: 22, color: GREY, textAlign: "right", letterSpacing: 2, opacity: rv(lt, 0.1) })}>MOBILE SYSTEM DESIGN #02</div>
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

  // ---- node 0: hook (abs 0.3 - 9.5)
  const N0 = () => {
    const lt = LT(0);
    return (
      <>
        {Header("INTERVIEW Q", lt)}
        {Title(["Ten taps.", "Ten duplicates."], 104, lt)}
        {Vis([90, 640, 900, 600],
          <>
            <div style={box(90, 640, 900, 490, { ...card, ...pop(lt, 0.1) })}>
              <div style={box(30, 20, 500, 44, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>SERVER LOG</div>
              <div style={box(640, 14, 230, 52, pill(RED, "#fff", 28, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 3.9) }))}>20 writes</div>
              {Array.from({ length: 10 }).map((_, i) => {
                const col = i % 5;
                const row = Math.floor(i / 5);
                const x = 25 + col * 170;
                const y = 90 + row * 195;
                return (
                  <React.Fragment key={i}>
                    <div style={box(x + 25, y, 120, 110, { ...center, ...pop(lt, 0.3 + i * 0.2) })}><Heart size={96} fill={RED} stroke={RED} /></div>
                    <div style={box(x + 25, y + 112, 120, 52, pill(RED, "#fff", 30, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 2.3 + i * 0.15) }))}>x2</div>
                  </React.Fragment>
                );
              })}
            </div>
            <div style={box(240, 1160, 600, 80, pill(ACC, "#fff", 44, pop(lt, 6.56)))}>Design the sync</div>
          </>
        )}
      </>
    );
  };

  // ---- node 1: the trap (abs 9.5 - 18.06)
  const N1 = () => {
    const lt = LT(1);
    const fails = ["duplicates actions", "hammers the server", "breaks the order"];
    const at = [3.7, 4.9, 6.1];
    return (
      <>
        {Header("THE TRAP", lt)}
        {Title(["The trap:", "retry blindly"], 110, lt)}
        {Vis([90, 640, 900, 610],
          <>
            <div style={box(90, 640, 900, 520, { ...card, ...pop(lt, 0.9) })}>
              <div style={box(30, 20, 700, 44, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>REPLAY EVERYTHING</div>
              <div style={box(24, 76, 852, 70, { background: INK, color: "#fff", borderRadius: 18, fontFamily: MONO, fontWeight: 700, fontSize: 36, paddingLeft: 26, display: "flex", alignItems: "center", ...pop(lt, 1.6) })}>while (failed) <span style={{ color: "#8fb0ff", marginLeft: 14 }}>retry()</span></div>
              {fails.map((txt, i) => (
                <div key={txt} style={box(24, 170 + i * 112, 852, 96, { border: `4px solid ${RED}`, borderRadius: 22, background: "#fff1f4", display: "flex", alignItems: "center", paddingLeft: 26, gap: 20, ...pop(lt, at[i]) })}>
                  <Cross size={40} color={RED} />
                  <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40 }}>{txt}</div>
                </div>
              ))}
            </div>
            <div style={box(290, 1170, 500, 72, pill(ACC, "#fff", 42, pop(lt, 7.36)))}>4 steps</div>
          </>
        )}
      </>
    );
  };

  // ---- node 2: step 1, drain in order (abs 18.06 - 33.56)
  const N2 = () => {
    const lt = LT(2);
    const ops = ["CREATE", "EDIT", "LIKE"];
    const at = [1.0, 1.6, 2.2];
    const swap = [12.0, 12.35, 12.7];
    return (
      <>
        {Header("STEP 1 / 4", lt)}
        {Title(["Drain in", "order"], 110, lt)}
        {Vis([90, 640, 900, 570],
          <>
            <div style={box(90, 640, 900, 360, { ...card, ...pop(lt, 0.5) })}>
              <div style={box(30, 20, 400, 44, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>QUEUE</div>
              <div style={box(640, 14, 230, 48, pill(AMBER, INK, 28, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 9.0) }))}>temp IDs</div>
              {ops.map((op, i) => {
                const done = lt >= swap[i];
                return (
                  <div key={op} style={box(24, 70 + i * 96, 852, 84, { border: `4px solid ${done ? GREEN : INK}`, borderRadius: 22, background: done ? "#eefaf3" : "#fff", display: "flex", alignItems: "center", paddingLeft: 20, gap: 20, ...pop(lt, at[i]) })}>
                    <div style={{ width: 52, height: 52, borderRadius: 26, background: ACC, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 30, ...center }}>{i + 1}</div>
                    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, width: 170 }}>{op}</div>
                    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, flex: 1, color: done ? GREEN : AMBER }}>{done ? "post_9021" : "tmp_7f3a"}</div>
                    {done && <div style={{ paddingRight: 24 }}><Check size={40} color={GREEN} /></div>}
                  </div>
                );
              })}
            </div>
            <div style={box(90, 1030, 440, 76, pill(GREEN, "#fff", 32, pop(lt, 3.4)))}>user actions first</div>
            <div style={box(550, 1030, 440, 76, pill(AMBER, INK, 28, pop(lt, 5.6)))}>batched: saves battery</div>
            <div style={box(90, 1130, 900, 80, pill(ACC, "#fff", 40, pop(lt, 11.8)))}>remap temp ID to server ID</div>
          </>
        )}
      </>
    );
  };

  // ---- node 3: step 2, idempotency key (abs 33.56 - 47.76)
  const N3 = () => {
    const lt = LT(3);
    const stage = (x: number, label: string, at: number) => (
      <div style={box(x, 80, 330, 110, { border: `4px solid ${INK}`, borderRadius: 22, background: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 44, ...center, ...pop(lt, at) })}>{label}</div>
    );
    return (
      <>
        {Header("STEP 2 / 4", lt)}
        {Title(["Idempotency", "key"], 110, lt)}
        {Vis([90, 640, 900, 590],
          <>
            <div style={box(90, 640, 900, 330, { ...card, ...pop(lt, 0.5) })}>
              <div style={box(30, 18, 600, 44, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>ACTION LIFECYCLE</div>
              {stage(40, "enqueue", 0.9)}
              {stage(530, "send", 1.2)}
              <div style={box(370, 132, 160, 6, { background: INK, opacity: rv(lt, 1.4) })} />
              <div style={box(410, 97, 80, 80, { borderRadius: 40, background: RED, ...center, ...pop(lt, 5.3) })}><Cross size={46} color="#fff" /></div>
              <div style={box(40, 215, 330, 70, pill(GREEN, "#fff", 32, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 2.4) }))}>key: 7c1e</div>
              <div style={box(40, 290, 330, 30, { fontFamily: SANS, fontSize: 24, color: GREY, textAlign: "center", opacity: rv(lt, 2.7) })}>born at enqueue</div>
              <div style={box(530, 215, 330, 70, pill("#fff", GREEN, 30, { fontFamily: MONO, fontWeight: 700, border: `4px dashed ${GREEN}`, ...pop(lt, 6.4) }))}>same key: 7c1e</div>
            </div>
            <div style={box(90, 1000, 900, 84, { background: INK, color: "#fff", borderRadius: 18, fontFamily: MONO, fontWeight: 700, fontSize: 36, paddingLeft: 30, display: "flex", alignItems: "center", ...pop(lt, 7.6) })}>Idempotency-Key: <span style={{ color: "#8fb0ff", marginLeft: 12 }}>7c1e</span></div>
            <div style={box(90, 1110, 900, 120, { ...card, borderRadius: 24, ...pop(lt, 10.4) })}>
              <div style={box(30, 12, 500, 34, { fontFamily: MONO, fontWeight: 700, fontSize: 24, color: GREY, letterSpacing: 3 })}>SERVER KEY STORE</div>
              <div style={box(30, 52, 650, 50, { fontFamily: SANS, fontWeight: 800, fontSize: 38 })}>seen key? replay response</div>
              <div style={box(730, 30, 140, 56, pill(INK, "#fff", 32, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 11.3) }))}>24 h</div>
            </div>
          </>
        )}
      </>
    );
  };

  // ---- node 4: step 3, smart retry (abs 47.76 - 61.86)
  const N4 = () => {
    const lt = LT(4);
    const hs = [24, 48, 80, 120, 160];
    const labels = ["1s", "2s", "4s", "8s", "16s"];
    return (
      <>
        {Header("STEP 3 / 4", lt)}
        {Title(["Retry with", "full jitter"], 110, lt)}
        {Vis([90, 640, 900, 580],
          <>
            <div style={box(90, 640, 900, 360, { ...card, ...pop(lt, 0.4) })}>
              <div style={box(30, 20, 520, 44, { fontFamily: MONO, fontWeight: 700, fontSize: 28, color: GREY, letterSpacing: 3 })}>BACKOFF + JITTER</div>
              <div style={box(560, 14, 310, 48, pill(AMBER, INK, 26, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 4.4) }))}>1,000,000 phones</div>
              {hs.map((h, i) => {
                const x = 40 + i * 170;
                const g = rv(lt, 0.8 + i * 0.5, 0.4);
                return (
                  <React.Fragment key={i}>
                    <div style={box(x, 300 - h * 1.4 * g, 120, h * 1.4 * g - h * g, { border: `3px dashed ${AMBER}`, borderBottom: "none", borderRadius: "10px 10px 0 0", background: "#fff8e6", opacity: rv(lt, 3.4 + i * 0.1) * g })} />
                    <div style={box(x, 300 - h * g, 120, h * g, { background: ACC, borderRadius: "10px 10px 0 0" })} />
                    <div style={box(x, 304, 120, 34, { fontFamily: MONO, fontWeight: 700, fontSize: 26, color: GREY, textAlign: "center", opacity: g })}>{labels[i]}</div>
                  </React.Fragment>
                );
              })}
            </div>
            <div style={box(90, 1030, 520, 76, { background: INK, color: "#fff", borderRadius: 18, fontFamily: MONO, fontWeight: 700, fontSize: 36, paddingLeft: 26, display: "flex", alignItems: "center", ...pop(lt, 6.9) })}>Retry-After: <span style={{ color: "#8fb0ff", marginLeft: 12 }}>30</span></div>
            <div style={box(90, 1130, 520, 80, pill(GREEN, "#fff", 30, pop(lt, 8.5)))}>retry: timeout 429 5xx</div>
            <div style={box(640, 1130, 350, 80, pill(RED, "#fff", 32, pop(lt, 11.5)))}>else: roll back</div>
          </>
        )}
      </>
    );
  };

  // ---- node 5: step 4, the server decides (abs 61.86 - 75.76)
  const N5 = () => {
    const lt = LT(5);
    return (
      <>
        {Header("STEP 4 / 4", lt)}
        {Title(["The server", "decides"], 110, lt)}
        {Vis([90, 640, 900, 610],
          <>
            <div style={box(90, 640, 900, 200, { ...card, ...pop(lt, 0.5) })}>
              <div style={box(30, 14, 500, 40, { fontFamily: MONO, fontWeight: 700, fontSize: 26, color: GREY, letterSpacing: 3 })}>WHO DECIDES</div>
              <div style={box(30, 64, 330, 110, { border: `4px dashed ${GREY}`, borderRadius: 22, fontFamily: SANS, fontWeight: 800, fontSize: 44, color: GREY, ...center, ...pop(lt, 0.8) })}>Phone</div>
              <div style={box(364, 116, 172, 6, { background: INK, opacity: rv(lt, 1.4) })} />
              <div style={box(540, 64, 330, 110, { border: `5px solid ${INK}`, borderRadius: 22, background: "#eef2ff", fontFamily: SANS, fontWeight: 800, fontSize: 44, ...center, ...pop(lt, 1.4) })}>Server</div>
              <div style={box(815, 40, 64, 64, { borderRadius: 32, background: GREEN, ...center, ...pop(lt, 2.4) })}><Check size={40} color="#fff" /></div>
              <div style={box(315, 40, 64, 64, { borderRadius: 32, background: RED, ...center, ...pop(lt, 5.2) })}><Cross size={38} color="#fff" /></div>
            </div>
            <div style={box(90, 860, 900, 130, { ...card, borderRadius: 24, ...pop(lt, 3.6) })}>
              <div style={box(40, 18, 60, 60, {})}><Clock size={56} color={INK} /></div>
              <div style={box(112, 20, 200, 56, { fontFamily: MONO, fontWeight: 700, fontSize: 44 })}>10:02</div>
              <div style={box(40, 92, 260, 30, { fontFamily: SANS, fontSize: 24, color: GREY })}>phone clock</div>
              <div style={box(390, 34, 120, 56, pill(RED, "#fff", 30, { fontFamily: MONO, fontWeight: 700, ...pop(lt, 4.0) }))}>skew</div>
              <div style={box(560, 18, 60, 60, {})}><Clock size={56} color={INK} /></div>
              <div style={box(632, 20, 200, 56, { fontFamily: MONO, fontWeight: 700, fontSize: 44 })}>10:05</div>
              <div style={box(560, 92, 260, 30, { fontFamily: SANS, fontSize: 24, color: GREY })}>server clock</div>
            </div>
            <div style={box(90, 1010, 900, 76, { background: INK, color: "#fff", borderRadius: 18, fontFamily: MONO, fontWeight: 700, fontSize: 36, paddingLeft: 30, display: "flex", alignItems: "center", ...pop(lt, 7.0) })}>PUT v12 <span style={{ color: "#8fb0ff", margin: "0 14px" }}>-&gt;</span> <span style={{ color: "#ff8fa6" }}>409 conflict</span></div>
            <div style={box(90, 1100, 280, 64, pill(ACC, "#fff", 36, pop(lt, 8.6)))}>merge</div>
            <div style={box(390, 1100, 400, 64, pill("#fff", INK, 32, { border: `3px solid ${GREY}`, ...pop(lt, 9.3) }))}>or ask the user</div>
            <div style={box(90, 1176, 900, 64, { border: `4px solid ${AMBER}`, borderRadius: 22, background: "#fffaf0", display: "flex", alignItems: "center", paddingLeft: 24, gap: 18, ...pop(lt, 10.7) })}>
              <Clock size={40} color={AMBER} />
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, flex: 1 }}>LIKE <span style={{ color: GREY, fontWeight: 400 }}>tweet_4821</span></div>
              <div style={{ background: AMBER, color: INK, borderRadius: 999, padding: "4px 22px", marginRight: 20, fontFamily: SANS, fontWeight: 800, fontSize: 28 }}>pending</div>
            </div>
          </>
        )}
      </>
    );
  };

  // ---- node 6: takeaway (abs 75.76 - 79.86)
  const N6 = () => {
    const lt = LT(6);
    const items = ["Ordered", "Idempotent", "Jittered", "Server-led"];
    const at = [1.9, 2.3, 2.7, 3.1];
    return (
      <>
        {Header("TAKEAWAY", lt)}
        {Title([{ t: "Retry is easy.", strike: 0.9 }, "Safe retry is", "the design."], 96, lt)}
        {Vis([90, 720, 900, 280],
          <>
            {items.map((it, i) => (
              <div key={it} style={box(90 + (i % 2) * 460, 720 + Math.floor(i / 2) * 150, 440, 130, { ...card, borderRadius: 24, boxShadow: "none", display: "flex", alignItems: "center", paddingLeft: 26, gap: 18, ...pop(lt, at[i]) })}>
                <Check size={48} color={GREEN} />
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40 }}>{it}</div>
              </div>
            ))}
          </>
        )}
      </>
    );
  };

  // ---- node 7: teaser + save (abs 79.86 - end)
  const N7 = () => {
    const lt = LT(7);
    const chips = ["Cursor vs offset", "Remote mediator", "Gaps"];
    const at = [0.6, 1.0, 1.4];
    const pulse = lt > 3.4 ? 1 + 0.05 * Math.sin((lt - 3.4) * 9) : 1;
    return (
      <>
        {Header("NEXT", lt)}
        {Title(["Next: pagination", "with a local DB"], 100, lt)}
        {Vis([90, 660, 900, 590],
          <>
            {chips.map((ch, i) => (
              <div key={ch} style={box(90, 660 + i * 118, 900, 100, { ...card, borderRadius: 24, boxShadow: "none", fontFamily: SANS, fontWeight: 800, fontSize: 44, paddingLeft: 32, display: "flex", alignItems: "center", ...pop(lt, at[i]) })}>{ch}</div>
            ))}
            <div style={box(190, 1040, 700, 130, { background: ACC, color: "#fff", borderRadius: 65, fontFamily: SANS, fontWeight: 800, fontSize: 54, gap: 22, ...center, transform: `scale(${(0.85 + 0.15 * P(lt, 2.3)) * pulse})`, opacity: Math.min(1, P(lt, 2.3) * 2) })}><Bookmark size={60} color="#fff" />Save this reel</div>
            <div style={box(240, 1185, 600, 56, pill("#fff", GREY, 30, { fontWeight: 600, border: `3px solid ${GREY}`, ...pop(lt, 2.8) }))}>Day 3: tomorrow</div>
          </>
        )}
      </>
    );
  };

  const nodes = [N0, N1, N2, N3, N4, N5, N6, N7];
  const Link = (k: number) => {
    const p = interpolate(t, [A[k + 1] - 1.2, A[k + 1] - 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const [x1, y1, x2, y2] = wide ? [k * GAPW + 1390, 540, (k + 1) * GAPW + 50, 540] : [540, k * GAP + 1262, 540, (k + 1) * GAP + 262];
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
    ["pop", rel(0, 0.3), 0.25], ["pop", rel(0, 1.1), 0.25], ["pop", rel(0, 1.9), 0.25], ["pop_soft", rel(0, 2.3), 0.25], ["pop_soft", rel(0, 3.1), 0.25], ["bell", rel(0, 3.9), 0.3], ["pop", rel(0, 6.56), 0.3],
    ["pop", rel(1, 0.9), 0.25], ["pop_soft", rel(1, 1.6), 0.25], ["pop_soft", rel(1, 3.7), 0.25], ["pop_soft", rel(1, 4.9), 0.25], ["pop_soft", rel(1, 6.1), 0.25], ["pop", rel(1, 7.36), 0.3],
    ["pop", rel(2, 0.5), 0.25], ["pop_soft", rel(2, 1.0), 0.25], ["pop_soft", rel(2, 1.6), 0.25], ["pop_soft", rel(2, 2.2), 0.25], ["pop", rel(2, 3.4), 0.25], ["pop", rel(2, 5.6), 0.25], ["pop", rel(2, 9.0), 0.25], ["ding", rel(2, 12.0), 0.25], ["ding", rel(2, 12.35), 0.25], ["ding", rel(2, 12.7), 0.25], ["pop", rel(2, 11.8), 0.3],
    ["pop", rel(3, 0.9), 0.25], ["pop", rel(3, 1.2), 0.25], ["ding", rel(3, 2.4), 0.25], ["bell", rel(3, 5.3), 0.3], ["ding", rel(3, 6.4), 0.25], ["pop", rel(3, 7.6), 0.25], ["pop", rel(3, 10.4), 0.25], ["ding", rel(3, 11.3), 0.25],
    ["pop", rel(4, 0.8), 0.25], ["pop_soft", rel(4, 1.3), 0.25], ["pop_soft", rel(4, 1.8), 0.25], ["pop_soft", rel(4, 2.3), 0.25], ["pop_soft", rel(4, 2.8), 0.25], ["pop", rel(4, 4.4), 0.25], ["pop", rel(4, 6.9), 0.25], ["ding", rel(4, 8.5), 0.25], ["pop", rel(4, 11.5), 0.3],
    ["pop", rel(5, 0.8), 0.25], ["pop", rel(5, 1.4), 0.25], ["ding", rel(5, 2.4), 0.25], ["pop", rel(5, 3.6), 0.25], ["bell", rel(5, 5.2), 0.3], ["pop", rel(5, 7.0), 0.25], ["pop", rel(5, 8.6), 0.25], ["pop_soft", rel(5, 9.3), 0.25], ["pop", rel(5, 10.7), 0.25],
    ["pop", rel(6, 0.9), 0.3], ["pop_soft", rel(6, 1.9), 0.25], ["pop_soft", rel(6, 2.3), 0.25], ["pop_soft", rel(6, 2.7), 0.25], ["pop_soft", rel(6, 3.1), 0.25],
    ["pop_soft", rel(7, 0.6), 0.25], ["pop_soft", rel(7, 1.0), 0.25], ["pop_soft", rel(7, 1.4), 0.25], ["pop", rel(7, 2.3), 0.3], ["sparkle", rel(7, 2.4), 0.25],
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
          <svg width={FW} height={FH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{[0, 1, 2, 3, 4, 5, 6].map(Link)}</svg>
          {nodes.map((N, k) =>
            t > A[k] - 2 && (k === nodes.length - 1 || t < A[k + 1] + 1.5) ? (
              <div key={k} style={{ position: "absolute", left: wide ? k * GAPW : 0, top: wide ? 0 : k * GAP, width: FW, height: FH }}>{N()}</div>
            ) : null
          )}
        </div>
      </div>
      {wide && cap && (
        <div style={{ position: "absolute", left: 100, right: 100, bottom: 38, display: "flex", justifyContent: "center", opacity: Math.min(1, (t - cap[0] + 0.05) * 12) }}>
          <div style={{ background: "#fff", border: `3px solid ${INK}`, borderRadius: 18, padding: "10px 26px", fontFamily: SANS, fontWeight: 600, fontSize: 38, lineHeight: 1.25, color: INK, textAlign: "center", boxShadow: "0 6px 16px rgba(0,0,0,0.16)" }}>{cap[2]}</div>
        </div>
      )}
      <Audio src={staticFile(AUDIO)} />
      {SFX.map(([n, at, v], i) => (
        <Sequence key={i} from={Math.round(at * fps)}>
          <Audio src={staticFile(`sfx/${n}.wav`)} volume={v} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
