// MSD shared theme. Imported by the comps (lib/*.tsx) and by lint (lib/lint.ts).
export const INK = "#111111";
export const GRID = "#e4e4e4";
export const GREY = "#6a6a6a";
export const ACC = "#2b59ff";
export const GREEN = "#10a35a";
export const RED = "#ff2d55";
export const AMBER = "#f5a300";
export const SANS = '"Inter","SF Pro Display","Helvetica Neue",Arial,sans-serif';
export const MONO = '"SF Mono",Menlo,monospace';

// row / panel tones: border, background
export const TONE: Record<string, { b: string; bg: string }> = {
  default: { b: INK, bg: "#fff" },
  red: { b: RED, bg: "#fff1f4" },
  green: { b: GREEN, bg: "#eefaf3" },
  amber: { b: AMBER, bg: "#fffaf0" },
  blue: { b: ACC, bg: "#eef2ff" },
};
// pill tones: background, text, border (optional)
export const PILL: Record<string, [string, string, string?]> = {
  ink: [INK, "#fff"],
  blue: [ACC, "#fff"],
  green: [GREEN, "#fff"],
  red: [RED, "#fff"],
  amber: [AMBER, INK],
  white: ["#fff", GREY, GREY],
  outline: ["#fff", ACC, ACC],
  redsoft: ["#fff1f4", RED, RED],
};
export const GRADS: [string, string][] = [["#cfe0ff", "#8fb0ff"], ["#d9f3e4", "#8fd9b0"], ["#ffe9c2", "#f5c46b"], ["#ffd6de", "#ff9db1"], ["#e4dcff", "#b7a6ff"], ["#d6f0f5", "#8fd0dd"]];
