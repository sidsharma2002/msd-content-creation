# spec.json block catalog

Episode = `episodes/dayN/spec.json` (full example: `reference/day4_spec.json`). Do not read lib/*.tsx; this page is the whole API.

## Top level
`day, topic, tag, script{hook, question, trap, steps[], takeaway, teaser, cta}, nodes[], flow{}, cover{}, social{}`

- `script` is spoken text by role. `pipeline.sh` builds `script.txt` from it: hook(excited), question, trap, "Four steps.", "Step one. <steps[0]>" ..., takeaway(excited), teaser, cta. Numbers as words, no em dashes, no prices. 150-190 words.
- `nodes` order is fixed: hook, trap, step 1..n, takeaway, teaser (n+4 nodes; labels are automatic). Each node starts at the first word of its script line.
- `title`: array of lines (string or `{"t": "text", "strike": 1.7}`), `titleSize` optional (auto if absent, max ~11 chars per 146 px, ~16 chars at 104 px).

## Timing: `cue`
Any element can carry `"cue": "words from the script"` (+ optional `"dt"` seconds offset, `"occ"` n-th occurrence). The reveal time is the time that phrase is spoken inside its own node. Use `"at": 1.5` for a fixed node-local time. Cues are matched on the script, so spelling matches what you wrote ("re downloads", not "re-downloads"; numbers as words).

## Blocks (stacked top to bottom from y 640, width 900, must end before y 1248)
| type | fields | height |
|---|---|---|
| `panel` | `label`, `tag{text,tone,cue}`, `items[]` (any blocks) | 64 + items + 24 |
| `rows` | `items[{text, sub?, icon: x/ok/clock, tone, size?, tag?{text,tone,cue}, cue}]`, `h?` | 100 per row (96 in panel) + 12 gaps |
| `code` | `parts[[text, ""/"hl"/"bad"]]` | 70 |
| `tokens` | `lead?`, `items[{text, cue}]` ink pills in a row | 84 |
| `cells` | `items[{text, cue}]` equal outlined boxes | 90 |
| `bars` | `h?` (340), `items[{label, v 0-1, tone red/blue/ghost, badge?{text,tone,cue}, cue}]` | h |
| `grid` | `cols, rows, tileH?(160), at0, step` photo tiles | rows*(tileH+18)-18 |
| `meter` | `from, to` seconds; fills green, amber, red | 36 |
| `tiers` | `items[{name, main, tag{text,tone,cue}, dashed?, cue}]`, `between?` ("miss") | 150 each + 40 gaps |
| `pills` | `items[{text, tone, size?, mono?, w? (flex weight), cue}]`, `width?` (0-1 fraction), `h?` (76) | h |
| `cta` | `text, icon: bubble/bookmark, tone, cue, pulse?` | 130 |

Tones: rows/panels `default red green amber blue`; pills `ink blue green red amber white outline redsoft`.
`sfx` on any element: `bell` (alerts), `ding` (success), `sparkle` (CTA). Default is pop / pop_soft.

## flow (12 s silent loop, times are seconds on the loop)
`title, tag, reset?(11.35), boxes[], arrows[], chips[], steps[{text, at}], legend?{x,y,w}`
- box: `{id, x, y, w, h, title, titleSize?, sub?, dashed?, tone?: "blue", chip?{text,at}}` or a list box `rows:[{text, at, grad, loaded?, stale?}]`.
- arrow: `{from, fromSide, to, toSide, at, dur?, tone?: green/red, dashed?, mid?, label?{text,x,y,w}}` (sides l r t b, auto elbow), or `{pts:[[x,y]...], dir: l/r/u/d, ...}` for custom routes.
- chip: `{text, x, y, w, tone: green/redsoft/amber, at}`. One legend step per episode step, one red edge case.

## cover
`lines` (3, last renders blue, max ~11 chars each), `card`: one `panel` block (grid + meter works well).

## social
`insta_cta, linkedin_cta, hashtags_insta, hashtags_linkedin` (used by `finish.py` for the captions draft).
