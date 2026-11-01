import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GRID, GREY, INK, MONO, RED, SANS } from "./theme";
import { X0, W0, bodyTop, collectAts, stackH, titleSize } from "./layout";
import { Stack, box, pop, rv } from "./blocks";

// One episode = spec.resolved.json -> 9:16 reel (1080x1920) or 4:3 LinkedIn video (1440x1080, nodes side by side, burned-in captions).
// Spec shape: {seconds, audio, starts:[...], nodes:[{label, title:{lines,size?}, blocks:[...]}], captions:[[a,b,text]]}
const GAP = 1900; // tall node pitch
const GAPW = 2000; // wide node pitch
const ease = Easing.bezier(0.8, 0, 0.2, 1);
const mv = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

export const Episode: React.FC<{ spec: any }> = ({ spec }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const wide = width > height;
  const FW = width;
  const FH = height;
  const t = f / fps;
  const A: number[] = spec.starts;
  const nodes: any[] = spec.nodes;

  const cx = (k: number) => (wide ? k * GAPW + FW / 2 : FW / 2);
  const cyy = (k: number) => (wide ? FH / 2 : k * GAP + FH / 2);
  const FI = 0.45;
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
    return { x, y, s: (1 - dip) * Math.pow(1.3, 1 - mv(tt, 0, 1.1)) };
  };
  const c = cam(t);
  const pc = cam(Math.max(0, f - 1) / fps);
  const bx = Math.min(Math.abs(c.x - pc.x) * c.s * 0.22, 70);
  const by = Math.min(Math.abs(c.y - pc.y) * c.s * 0.22, 70);

  const NodeView = (k: number) => {
    const n = nodes[k];
    const lt = t - A[k];
    const ctx = { lt, fps };
    const lines: any[] = n.title.lines;
    const size = titleSize(lines, n.title.size);
    const y0 = bodyTop(lines, n.title.size);
    const text = (l: any) => (typeof l === "string" ? l : l.t);
    const Line = (l: any, sz: number) =>
      typeof l === "string" ? l : (
        <span style={{ position: "relative", display: "inline-block" }}>
          {l.t}
          <span style={{ position: "absolute", left: -8, right: -8, top: "52%", height: sz * 0.07, background: RED, borderRadius: 4, transformOrigin: "0 50%", transform: `scaleX(${rv(lt, l.strike ?? 1, 0.3)})` }} />
        </span>
      );
    const base: React.CSSProperties = { fontFamily: SANS, fontWeight: 800, letterSpacing: -size * 0.03, lineHeight: 1.05, color: INK, whiteSpace: "nowrap" };
    let title: React.ReactNode;
    if (wide) {
      const nch = lines.map(text).join(" ").length;
      const sz = Math.min(size, Math.floor(1280 / (nch * 0.56)));
      const o = rv(lt, 0.15);
      title = (
        <div style={box(80, 128, 1280, sz * 1.15, { ...base, fontSize: sz, opacity: o, transform: `translateY(${(1 - o) * 30}px)` })}>
          {lines.map((l, i) => <React.Fragment key={i}>{i > 0 && " "}{Line(l, sz)}</React.Fragment>)}
        </div>
      );
    } else {
      title = lines.map((l, i) => {
        const o = rv(lt, 0.15 + i * 0.12);
        return <div key={i} style={box(65, 365 + i * size * 1.08, 950, size * 1.1, { ...base, fontSize: size, opacity: o, transform: `translateY(${(1 - o) * 30}px)` })}>{Line(l, size)}</div>;
      });
    }
    // body: tall = as laid out; wide = scaled into the area below the title strip
    const H = stackH(n.blocks);
    const body = <Stack blocks={n.blocks} c={ctx} x={X0} y={y0} w={W0} />;
    let vis: React.ReactNode = body;
    if (wide) {
      const s = Math.min(1.2, 1280 / W0, 625 / H);
      const tx = 720 - (s * W0) / 2 - s * X0;
      const ty = 265 + (625 - s * H) / 2 - s * y0;
      vis = <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${tx}px,${ty}px) scale(${s})` }}>{body}</div>;
    }
    return (
      <>
        <div style={box(wide ? 80 : 65, wide ? 56 : 290, 270, 62, { border: `4px solid ${INK}`, borderRadius: 31, fontFamily: MONO, fontWeight: 700, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", ...pop(ctx, 0) })}>{n.label}</div>
        <div style={box(wide ? 860 : 515, wide ? 70 : 305, 500, 34, { fontFamily: MONO, fontSize: 22, color: GREY, textAlign: "right", letterSpacing: 2, opacity: rv(lt, 0.1) })}>MOBILE SYSTEM DESIGN #{String(spec.day).padStart(2, "0")}</div>
        {title}
        {vis}
      </>
    );
  };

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

  // sfx derived from the spec: a whoosh per node, a pop per animated element (first of a node = pop, the rest pop_soft)
  const SFX: [string, number, number][] = [];
  nodes.forEach((n, k) => {
    if (k > 0) SFX.push(["whoosh", A[k] - 0.5, 0.3]);
    const ats = n.blocks.flatMap((b: any) => collectAts(b)).sort((a: any, b: any) => a[0] - b[0]);
    let last = -9;
    ats.forEach(([at, sfx]: [number, string | undefined], i: number) => {
      if (at - last < 0.12 && !sfx) return;
      last = at;
      SFX.push([sfx ?? (i === 0 ? "pop" : "pop_soft"), A[k] + at, sfx === "bell" ? 0.3 : 0.25]);
    });
  });

  const cap = (spec.captions as [number, number, string][]).find(([a, b]) => t >= a - 0.05 && t <= b + 0.25);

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
        <div style={{ position: "absolute", inset: -700, backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`, backgroundSize: `${40 * c.s}px ${40 * c.s}px`, backgroundPosition: `${FW / 2 - c.x * c.s + 700}px ${FH / 2 - c.y * c.s + 700}px` }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: FW, height: FH, transformOrigin: "0 0", transform: `translate(${FW / 2}px,${FH / 2}px) scale(${c.s}) translate(${-c.x}px,${-c.y}px)` }}>
          <svg width={FW} height={FH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{nodes.slice(0, -1).map((_, k) => Link(k))}</svg>
          {nodes.map((_, k) =>
            t > A[k] - 2 && (k === nodes.length - 1 || t < A[k + 1] + 1.5) ? (
              <div key={k} style={{ position: "absolute", left: wide ? k * GAPW : 0, top: wide ? 0 : k * GAP, width: FW, height: FH }}>{NodeView(k)}</div>
            ) : null
          )}
        </div>
      </div>
      {wide && cap && (
        <div style={{ position: "absolute", left: 100, right: 100, bottom: 38, display: "flex", justifyContent: "center", opacity: Math.min(1, (t - cap[0] + 0.05) * 12) }}>
          <div style={{ background: "#fff", border: `3px solid ${INK}`, borderRadius: 18, padding: "10px 26px", fontFamily: SANS, fontWeight: 600, fontSize: 38, lineHeight: 1.25, color: INK, textAlign: "center", boxShadow: "0 6px 16px rgba(0,0,0,0.16)" }}>{cap[2]}</div>
        </div>
      )}
      <Audio src={staticFile(spec.audio)} />
      {SFX.map(([n, at, v], i) => (
        <Sequence key={i} from={Math.round(at * fps)}>
          <Audio src={staticFile(`sfx/${n}.wav`)} volume={v} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
