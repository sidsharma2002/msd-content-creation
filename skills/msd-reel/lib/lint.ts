// Static checks on episodes/dayN/src/spec.resolved.json. Bundled and run by scripts/lint.sh (no React, no render).
// Catches: body below the safe zone, title wider than the frame, text that will overflow its box, reveals after the node ended.
import * as fs from "fs";
import { SAFE_BOTTOM, W0, blockH, bodyTop, collectAts, stackH, titleSize } from "./layout";

const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const errs: string[] = [];
const warns: string[] = [];
const fit = (where: string, text: string, size: number, avail: number, mono = false) => {
  const need = text.length * size * (mono ? 0.61 : 0.57);
  if (need > avail) warns.push(`${where}: "${text}" needs ~${Math.round(need)}px, has ${Math.round(avail)}px (shorten or lower size)`);
};

const checkBlock = (b: any, w: number, where: string, compact: boolean) => {
  switch (b.type) {
    case "panel": b.items.forEach((i: any) => checkBlock(i, w - 48, where, true)); if (b.label) fit(where + " panel label", b.label, 28, w - 360, true); break;
    case "rows": b.items.forEach((it: any) => fit(`${where} row`, it.text + (it.sub ? "    " + it.sub : ""), it.size ?? (compact ? 38 : 42), w - 28 - (it.icon && it.icon !== "none" ? 64 : 0) - (it.tag ? it.tag.text.length * 20 + 80 : 0))); break;
    case "code": fit(`${where} code`, b.parts.map((p: any) => p[0]).join(""), 34, w - 52, true); break;
    case "tokens": fit(`${where} tokens`, (b.lead ?? "") + "   " + b.items.map((i: any) => i.text + "    ").join(""), 38, w, true); break;
    case "cells": b.items.forEach((it: any) => fit(`${where} cell`, it.text, 34, (w - 30 * (b.items.length - 1)) / b.items.length - 20, true)); break;
    case "tiers": b.items.forEach((it: any) => fit(`${where} tier`, it.main, 48, w - 300)); break;
    case "pills": {
      const bw = b.width && b.width <= 1 ? b.width * w : b.width ?? w;
      const tot = b.items.reduce((a: number, i: any) => a + (i.w ?? 1), 0);
      b.items.forEach((it: any) => fit(`${where} pill`, it.text, it.size ?? b.size ?? 32, ((bw - 20 * (b.items.length - 1)) * (it.w ?? 1)) / tot - 40, !!(it.mono ?? b.mono)));
      break;
    }
    case "cta": fit(`${where} cta`, b.text, 54, (b.width ?? 0.82) * w - 120); break;
  }
};

const A: number[] = spec.starts;
spec.nodes.forEach((n: any, k: number) => {
  const where = `node ${k} (${n.label})`;
  const size = titleSize(n.title.lines, n.title.size);
  n.title.lines.forEach((l: any) => { const s = typeof l === "string" ? l : l.t; if (s.length * size * 0.56 > 950) errs.push(`${where}: title line "${s}" too wide at ${size}px`); });
  const y0 = bodyTop(n.title.lines, n.title.size);
  const H = stackH(n.blocks);
  if (y0 + H > SAFE_BOTTOM) errs.push(`${where}: body ends at y=${y0 + H}, safe zone ends at ${SAFE_BOTTOM} (cut a block or shrink it)`);
  else if (y0 + H > SAFE_BOTTOM - 20) warns.push(`${where}: body ends at y=${y0 + H}, close to ${SAFE_BOTTOM}`);
  n.blocks.forEach((b: any) => { checkBlock(b, W0, where, false); blockH(b, W0); });
  const end = (A[k + 1] ?? spec.seconds) - A[k];
  n.blocks.flatMap((b: any) => collectAts(b)).forEach(([at]: [number]) => { if (at > end + 0.3) warns.push(`${where}: element reveals at ${at}s but node lasts ${end.toFixed(1)}s`); });
});
for (let k = 1; k < A.length; k++) if (A[k] <= A[k - 1] + 1) errs.push(`node ${k} starts at ${A[k]}s, too close to node ${k - 1}`);

spec.cover.lines.forEach((l: string) => { if (l.length * 146 * 0.56 > 950) errs.push(`cover: line "${l}" too wide at 146px (max ~11 chars)`); });
const F = spec.flow;
const ids = new Set(F.boxes.map((b: any) => b.id));
F.boxes.forEach((b: any) => { if (!b.rows) fit(`flow box ${b.id}`, b.title, b.titleSize ?? (b.chip ? 36 : 42), b.w - 24); if (b.sub) fit(`flow box ${b.id} sub`, b.sub, 25, b.w - 24); });
F.arrows.forEach((a: any) => { if (!a.pts && (!ids.has(a.from) || !ids.has(a.to))) errs.push(`flow arrow ${a.from}->${a.to}: unknown box id`); });
if ((F.steps ?? []).length !== spec.steps) warns.push(`flow legend has ${(F.steps ?? []).length} steps, episode has ${spec.steps}`);

warns.forEach((w) => console.log("WARN " + w));
errs.forEach((e) => console.log("ERROR " + e));
console.log(`lint: ${errs.length} errors, ${warns.length} warnings`);
process.exit(errs.length ? 1 : 0);
