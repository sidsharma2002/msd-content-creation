import React from "react";
import { Easing, interpolate, spring } from "remotion";
import { ACC, AMBER, GREEN, GREY, GRADS, INK, MONO, PILL, RED, SANS, TONE } from "./theme";
import { GAP, GAP_IN, blockH } from "./layout";

// Block renderers. Each block is drawn inside a wrapper of size (w, blockH) and animates on node-local time `lt` (seconds).
export type Ctx = { lt: number; fps: number };

export const rv = (lt: number, at: number, d = 0.35) => interpolate(lt, [at, at + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
const P = (c: Ctx, at: number) => spring({ frame: Math.max(0, (c.lt - at) * c.fps), fps: c.fps, config: { damping: 13, stiffness: 150 } });
export const pop = (c: Ctx, at = 0.5): React.CSSProperties => {
  const p = P(c, at);
  return { opacity: Math.min(1, p * 2), transform: `scale(${0.85 + 0.15 * p})` };
};
export const box = (x: number, y: number, w: number, h: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const center: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center" };
const cardStyle: React.CSSProperties = { background: "#fff", border: `5px solid ${INK}`, borderRadius: 28, boxShadow: "0 10px 24px rgba(0,0,0,0.18)" };

export const Check: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
);
export const Cross: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const Clock: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round"><circle cx={12} cy={12} r={9} /><path d="M12 7v5l3 2" /></svg>
);
export const Bubble: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4V5a1 1 0 0 1 0-1z" fill={color} /></svg>
);
export const Bookmark: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z" fill={color} /></svg>
);
const Icon: React.FC<{ kind?: string; size: number }> = ({ kind, size }) =>
  kind === "x" ? <Cross size={size} color={RED} /> : kind === "ok" ? <Check size={size} color={GREEN} /> : kind === "clock" ? <Clock size={size} color={AMBER} /> : null;

export const pillStyle = (tone = "ink", size = 32, mono = false): React.CSSProperties => {
  const [bg, fg, bd] = PILL[tone] ?? PILL.ink;
  return { background: bg, color: fg, border: bd ? `3px solid ${bd}` : "none", borderRadius: 999, fontFamily: mono ? MONO : SANS, fontWeight: mono ? 700 : 800, fontSize: size, whiteSpace: "nowrap", ...center };
};
const labelStyle = (size = 28): React.CSSProperties => ({ fontFamily: MONO, fontWeight: 700, fontSize: size, color: GREY, letterSpacing: 3 });

// stack blocks vertically at (x, y) with width w; returns absolutely positioned wrappers
export const Stack: React.FC<{ blocks: any[]; c: Ctx; x: number; y: number; w: number; gap?: number; compact?: boolean }> = ({ blocks, c, x, y, w, gap = GAP, compact = false }) => {
  let yy = y;
  return (
    <>
      {blocks.map((b, i) => {
        const h = blockH(b, w, compact);
        const el = <div key={i} style={box(x, yy, w, h)}>{renderBlock(b, c, w, h, compact)}</div>;
        yy += h + gap;
        return el;
      })}
    </>
  );
};

const renderBlock = (b: any, c: Ctx, w: number, h: number, compact: boolean): React.ReactNode => {
  const lt = c.lt;
  switch (b.type) {
    case "panel": {
      const tag = b.tag;
      return (
        <div style={{ ...box(0, 0, w, h), ...cardStyle, ...pop(c, b.at ?? 0.3) }}>
          {b.label && <div style={box(30, 18, w - 340, 40, labelStyle(compact ? 24 : 28))}>{b.label}</div>}
          {tag && <div style={box(w - 340, 14, 310, 50, { ...pillStyle(tag.tone ?? "red", 24, true), ...pop(c, tag.at ?? 1) })}>{tag.text}</div>}
          <Stack blocks={b.items} c={c} x={24} y={b.label || b.tag ? 64 : 24} w={w - 48} gap={GAP_IN} compact />
        </div>
      );
    }
    case "rows": {
      const rh = b.h ?? (compact ? 96 : 100);
      return (
        <>
          {b.items.map((it: any, i: number) => {
            const t = TONE[it.tone ?? "default"];
            return (
              <div key={i} style={{ ...box(0, i * (rh + 12), w, rh), border: `${compact ? 4 : 5}px solid ${t.b}`, borderRadius: compact ? 22 : 24, background: t.bg, display: "flex", alignItems: "center", paddingLeft: 28, gap: 20, ...pop(c, it.at) }}>
                {it.icon && it.icon !== "none" && <Icon kind={it.icon} size={compact ? 40 : 44} />}
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: it.size ?? (compact ? 38 : 42), minWidth: it.sub ? 200 : undefined, flex: it.sub ? undefined : 1, whiteSpace: "nowrap" }}>{it.text}</div>
                {it.sub && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, color: GREY, flex: 1, whiteSpace: "nowrap" }}>{it.sub}</div>}
                {it.tag && <div style={{ ...pillStyle(it.tag.tone ?? "red", 30, true), padding: "8px 26px", marginRight: 26, ...pop(c, it.tag.at ?? it.at) }}>{it.tag.text}</div>}
              </div>
            );
          })}
        </>
      );
    }
    case "code":
      return (
        <div style={{ ...box(0, 0, w, h), background: INK, color: "#fff", borderRadius: 18, fontFamily: MONO, fontWeight: 700, fontSize: 34, paddingLeft: 26, display: "flex", alignItems: "center", whiteSpace: "pre", ...pop(c, b.at) }}>
          {b.parts.map(([txt, kind]: [string, string], i: number) => <span key={i} style={{ color: kind === "hl" ? "#8fb0ff" : kind === "bad" ? "#ff8fa6" : "#fff" }}>{txt}</span>)}
        </div>
      );
    case "tokens":
      return (
        <div style={{ ...box(0, 0, w, h), display: "flex", alignItems: "center", gap: 20, paddingLeft: 6 }}>
          {b.lead && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36, color: GREY, whiteSpace: "nowrap" }}>{b.lead}</div>}
          {b.items.map((it: any, i: number) => <div key={i} style={{ ...pillStyle(it.tone ?? "ink", 38, true), height: 84, padding: "0 34px", ...pop(c, it.at) }}>{it.text}</div>)}
        </div>
      );
    case "cells": {
      const n = b.items.length;
      const cw = (w - 30 * (n - 1)) / n;
      return (
        <>
          {b.items.map((it: any, i: number) => (
            <div key={i} style={{ ...box(i * (cw + 30), 0, cw, h), border: `4px solid ${INK}`, borderRadius: 22, background: "#fff", fontFamily: MONO, fontWeight: 700, fontSize: 34, ...center, ...pop(c, it.at) }}>{it.text}</div>
          ))}
        </>
      );
    }
    case "bars": {
      const base = h - 48;
      const maxH = h - 88;
      const n = b.items.length;
      const slot = w / n;
      const bw = slot * 0.62;
      return (
        <>
          {b.items.map((it: any, i: number) => {
            const g = rv(lt, it.at ?? 0.5, it.dur ?? 0.6);
            const bh = maxH * it.v * g;
            const x = i * slot + (slot - bw) / 2;
            const tone = it.tone ?? "blue";
            const st: React.CSSProperties = tone === "red" ? { background: "#ffd6de", border: `4px solid ${RED}`, borderBottom: "none" } : tone === "ghost" ? { background: "#fff8e6", border: `3px dashed ${AMBER}`, borderBottom: "none" } : { background: ACC };
            return (
              <React.Fragment key={i}>
                <div style={{ ...box(x, base - bh, bw, bh), ...st, borderRadius: "14px 14px 0 0" }} />
                <div style={box(x - 20, base + 8, bw + 40, 36, { ...labelStyle(28), letterSpacing: 0, textAlign: "center", opacity: g })}>{it.label}</div>
                {it.badge && <div style={{ ...box(x + bw / 2 - 120, base - bh + 18, 240, 76), ...pillStyle(it.badge.tone ?? "red", 48, true), ...pop(c, it.badge.at ?? 1) }}>{it.badge.text}</div>}
              </React.Fragment>
            );
          })}
        </>
      );
    }
    case "grid": {
      const gap = 12;
      const tw = (w - gap * (b.cols - 1)) / b.cols;
      const th = b.tileH ?? 160;
      return (
        <>
          {Array.from({ length: b.rows * b.cols }).map((_, i) => {
            const [g0, g1] = GRADS[i % GRADS.length];
            return (
              <div key={i} style={{ ...box((i % b.cols) * (tw + gap), Math.floor(i / b.cols) * (th + 18), tw, th), borderRadius: 18, border: `4px solid ${INK}`, background: `linear-gradient(160deg, ${g0}, ${g1})`, overflow: "hidden", ...pop(c, (b.at0 ?? 0.1) + i * (b.step ?? 0.2)) }}>
                <svg width="100%" height="100%" viewBox="0 0 262 152" preserveAspectRatio="xMidYMid slice"><circle cx={200} cy={44} r={20} fill="#fff" opacity={0.8} /><path d="M0 152 L70 70 L130 116 L190 54 L262 126 L262 152 Z" fill={INK} opacity={0.22} /></svg>
              </div>
            );
          })}
        </>
      );
    }
    case "meter": {
      const m = rv(lt, b.from ?? 0.3, (b.to ?? 1.8) - (b.from ?? 0.3));
      const col = m > 0.85 ? RED : m > 0.55 ? AMBER : GREEN;
      return (
        <div style={{ ...box(0, 0, w, h), border: `3px solid ${INK}`, borderRadius: 18, overflow: "hidden", background: "#fff" }}>
          <div style={{ width: `${m * 100}%`, height: "100%", background: col }} />
        </div>
      );
    }
    case "tiers":
      return (
        <>
          {b.items.map((it: any, i: number) => {
            const y = i * 190;
            const dashed = !!it.dashed;
            const tg = it.tag;
            return (
              <React.Fragment key={i}>
                <div style={{ ...box(0, y, w, 150), ...cardStyle, ...(dashed ? { border: `5px dashed ${GREY}`, boxShadow: "none" } : {}), ...pop(c, it.at) }}>
                  <div style={box(30, 18, 400, 36, labelStyle(26))}>{it.name}</div>
                  <div style={box(30, 64, w - 280, 70, { fontFamily: SANS, fontWeight: 800, fontSize: 48, color: dashed ? GREY : INK, display: "flex", alignItems: "center" })}>{it.main}</div>
                  {tg && <div style={{ ...box(w - 240, 46, 210, 64), ...pillStyle(tg.tone ?? "blue", 30, true), ...pop(c, tg.at ?? it.at) }}>{tg.text}</div>}
                </div>
                {i < b.items.length - 1 && (
                  <div style={box(0, y + 155, w, 30, { ...labelStyle(26), letterSpacing: 0, textAlign: "center", opacity: rv(lt, (b.items[i + 1].at ?? 1) - 0.3) })}>{b.between ?? "miss"}</div>
                )}
              </React.Fragment>
            );
          })}
        </>
      );
    case "pills": {
      const bw = b.width && b.width <= 1 ? b.width * w : b.width ?? w;
      return (
        <div style={{ ...box((w - bw) / 2, 0, bw, h), display: "flex", gap: 20 }}>
          {b.items.map((it: any, i: number) => <div key={i} style={{ ...pillStyle(it.tone ?? "ink", it.size ?? b.size ?? 32, !!(it.mono ?? b.mono)), flex: it.w ?? 1, ...pop(c, it.at) }}>{it.text}</div>)}
        </div>
      );
    }
    case "cta": {
      const bw = (b.width ?? 0.82) * w;
      const at = b.at ?? 0.5;
      const pulse = b.pulse !== false && lt > at + 1.1 ? 1 + 0.05 * Math.sin((lt - at - 1.1) * 9) : 1;
      const p = P(c, at);
      return (
        <div style={{ ...box((w - bw) / 2, 0, bw, h), ...pillStyle(b.tone ?? "blue", 54), gap: 22, transform: `scale(${(0.85 + 0.15 * p) * pulse})`, opacity: Math.min(1, p * 2) }}>
          {b.icon === "bubble" && <Bubble size={60} color="#fff" />}
          {b.icon === "bookmark" && <Bookmark size={60} color="#fff" />}
          {b.text}
        </div>
      );
    }
    default:
      return null;
  }
};
