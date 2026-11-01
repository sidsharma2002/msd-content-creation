// Pure layout maths (no React), shared by the comps and lint.
// A node body is a vertical stack of blocks starting at y0, x 90, width 900 (tall frame coordinates, safe zone y 270-1248).
export const X0 = 90;
export const W0 = 900;
export const GAP = 28; // gap between top-level blocks
export const GAP_IN = 14; // gap between blocks inside a panel
export const SAFE_BOTTOM = 1248;
export const TITLE_TOP = 365;

export const blockH = (b: any, w: number, compact = false): number => {
  switch (b.type) {
    case "panel": {
      const top = b.label || b.tag ? 64 : 24;
      const hs: number[] = b.items.map((i: any) => blockH(i, w - 48, true));
      return top + hs.reduce((a, c) => a + c, 0) + GAP_IN * Math.max(0, hs.length - 1) + 24;
    }
    case "rows": {
      const rh = b.h ?? (compact ? 96 : 100);
      const n = b.items.length;
      return n * rh + (n - 1) * 12;
    }
    case "code": return 70;
    case "tokens": return 84;
    case "cells": return 90;
    case "bars": return b.h ?? 340;
    case "grid": return b.rows * ((b.tileH ?? 160) + 18) - 18;
    case "meter": return 36;
    case "tiers": return b.items.length * 150 + (b.items.length - 1) * 40;
    case "pills": return b.h ?? 76;
    case "cta": return 130;
    default: throw new Error(`unknown block type: ${b.type}`);
  }
};
export const stackH = (blocks: any[], w = W0, gap = GAP, compact = false): number =>
  blocks.reduce((a, b) => a + blockH(b, w, compact), 0) + gap * Math.max(0, blocks.length - 1);

export const titleSize = (lines: any[], size?: number): number => {
  if (size) return size;
  const n = Math.max(...lines.map((l) => (typeof l === "string" ? l : l.t).length));
  return Math.max(70, Math.min(120, Math.floor(950 / (n * 0.56))));
};
// y where the body starts: below the title, never above 640
export const bodyTop = (lines: any[], size?: number): number => Math.max(640, Math.round(TITLE_TOP + lines.length * titleSize(lines, size) * 1.08 + 30));

// every animated element with its time, in reading order: [at, sfx]
export const collectAts = (b: any, out: [number, string | undefined][] = []): [number, string | undefined][] => {
  const add = (o: any) => { if (o && typeof o.at === "number") out.push([o.at, o.sfx]); };
  if (b.type === "panel") { add(b); if (b.tag) add(b.tag); b.items.forEach((i: any) => collectAts(i, out)); return out; }
  if (["rows", "tokens", "cells", "bars", "tiers", "pills"].includes(b.type)) {
    b.items.forEach((i: any) => { add(i); if (i.tag) add(i.tag); if (i.badge) add(i.badge); });
    return out;
  }
  if (b.type === "grid") { for (let i = 0; i < b.rows * b.cols; i++) out.push([(b.at0 ?? 0.1) + i * (b.step ?? 0.2), i ? "pop_soft" : "pop"]); return out; }
  add(b);
  return out;
};
