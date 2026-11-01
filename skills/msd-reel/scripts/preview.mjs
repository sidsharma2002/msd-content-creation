// preview.mjs N  - ONE review image (check/review.png) from stills, no video render.
// Row 1: every node at its settled frame (just before the next node flies in). Row 2: cover, LinkedIn thumb, flow at 3 moments.
// Bundles once, renders ~12 stills at low scale, composes with PIL. Usage: node preview.mjs N   (cwd = work dir)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const N = process.argv[2];
const W = process.cwd();
const D = `${W}/episodes/day${N}`;
const spec = JSON.parse(fs.readFileSync(`${D}/src/spec.resolved.json`, "utf8"));
const out = `${D}/check/prev`;
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: `${D}/src/entry.tsx`, onProgress: () => {} });
const still = async (id, frame, name, scale) => {
  const comp = await selectComposition({ serveUrl, id, logLevel: "error" });
  await renderStill({ composition: comp, serveUrl, frame, output: `${out}/${name}.png`, scale, logLevel: "error" });
};
const A = spec.starts;
const frames = [];
for (let k = 0; k < A.length; k++) {
  const t = k + 1 < A.length ? A[k + 1] - 0.7 : spec.seconds - 0.4;
  frames.push(Math.round(t * 30));
  await still(`Msd-D${N}-Tall`, Math.round(t * 30), `n${k}`, 0.25);
}
await still(`Msd-D${N}-Cover`, 0, "cover", 0.25);
await still(`Msd-D${N}-Wide`, Math.round((A[1] - 0.5) * 30), "thumb", 0.45);
for (const [i, t] of [3.5, 7, 10.8].entries()) await still(`Msd-D${N}-Flow`, Math.round(t * 30), `flow${i}`, 0.45);
execFileSync("python3", ["-c", `
from PIL import Image, ImageDraw
import glob
o="${out}/"
n=${A.length}
row1=[Image.open(o+f"n{k}.png").convert("RGB") for k in range(n)]
for im in row1:
    d=ImageDraw.Draw(im); w,h=im.size
    for y in (270,1248): d.line([(0,y*0.25),(w,y*0.25)],fill=(255,0,0),width=1)
row2=[Image.open(o+f"{x}.png").convert("RGB") for x in ("cover","thumb","flow0","flow1","flow2")]
W1=sum(i.width for i in row1); W2=sum(i.width for i in row2)
H1=max(i.height for i in row1); H2=max(i.height for i in row2)
sheet=Image.new("RGB",(max(W1,W2),H1+H2),"white")
x=0
for im in row1: sheet.paste(im,(x,0)); x+=im.width
x=0
for im in row2: sheet.paste(im,(x,H1)); x+=im.width
sheet.save("${D}/check/review.png"); print(sheet.size)
`], { stdio: "inherit" });
console.log("wrote check/review.png (row 1 nodes settled, red = safe zone; row 2 cover, thumb, flow 3.5s / 7s / 10.8s)");
