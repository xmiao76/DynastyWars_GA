# Red Cliffs Ablaze · Realistic prow pilot

This is the first realistic scene, walk and attack, not the full visual redo of issue #1. The default title and Prow show the new assets. The later decks, other characters, and unconverted hero actions still use the provisional art.

## Source media and decisions

Sources are retained locally, outside the static bundle, under `artifacts/red-cliffs/realism-pilot/`. The master is immutable. SHA-256 values identify the exact local source files.

| Source | Provider and result | SHA-256 |
| --- | --- | --- |
| `guan-yu-master.jpg` | Grok subscription still on a blue screen; 1248×832. Natural facial proportions, two hands on the shaft, and the whole guandao in frame. | `b84b1336f64367bfc0217ad8507d8e09d9275a985496bf78fc4166483de031f1` |
| `grok-ref-416.webp` | Deterministic 416×277 derivative of the master, resized with Pillow Lanczos, WebP quality 37. Supplied as the exact first-frame and identity reference. | `0048f9168311279ea408dc81f95e45d71789ae666d7cc7c6c2de362f8ef0f529` |
| `guan-yu-jab-grok.mp4` | Grok Imagine Video 1.5 subscription, requested 4 s at 480p, 3:2; decoded 97 frames (672×448 at 24 fps, 4.04 s). The source is usable only through frame 37: later extension cuts the blade at the edge and does not return cleanly to guard. | `41f48d9d294e3ae40f88ee247db062fe837a29382f9324c65eb41b47fdbc3fba` |
| `grok-ref-312.webp` | Walk reference: same master, 312×208, Pillow Lanczos and WebP quality 24. | `e88fb15ea82a8839c948ba41d1efdb7c583d471e362ad45d43c1a0c0af301fe9` |
| `guan-yu-walk-grok-1.mp4` | Grok Imagine Video 1.5 subscription, first walk attempt, 5 s requested at 480p, 3:2. 121 locally decoded frames at 672×448 and 24 fps. One complete alternating cycle selected. | `8db5d4c3ba97d7a2cc90a3e0e60e421d11f1355f7533af70405edfed195b3fbc` |
| `guan-yu-jab-grok-padded.mp4` | Same provider; about 5 s with additional framing margin, 121 decoded frames. Rejected as an attack source: the front hand clearly releases during extension. | `820dbb5b25c85e67a1c3e1014b7b0cbcb813b579bc828708a3227993d1e1a931` |
| `prow-master.jpg` | Grok subscription still, 1248×832. Broadside night fleet, burning ships behind the rail, unobstructed lower deck. | `426b4b01c64f73a12248984afd97e0233bf47690ee679aefbb36579171492cfb` |
| `soldier-master.jpg` | Grok subscription still, 1248×832. Full-body sword infantry neutral pose on blue. A single still, not a video animation. | `eedadfd31f395b483d86696d331661d0d98de300fde5f69a841753cbd94c0290` |

Stills were requested as Grok Imagine Image 2.0 via the subscription tool; no independent model ID was returned for individual stills. The Muse jab job `muse-mxhgz2fp-95ekwz` did not produce a confirmed video: the site reported its usage limit, and the passive quota check reported 100%. It was not resubmitted. This action used two returned Grok clips, within the three-attempt limit with the inconclusive Muse submission counted conservatively. Nothing in the game calls a provider or uses source audio.

### Prompt intent and key requirements

- **Master:** Guan Yu as a realistic late-Han adult facing screen right. Warm ruddy face, long black beard, jade layered fabric over dark bronze lamellar, two-handed complete crescent guandao, stationary profile/three-quarter camera, broad amber key, solid blue background.
- **Reference-driven jab:** Four-second locked studio shot, match the input for identity/scale, shoulders and boots remain in place, move the polearm forward with both hands then settle into the same ready pose. Both ends visible, no targets, no camera or lighting change, blue screen for separation. The second brief explicitly added side padding and insisted on preserving both grips.
- **Prow / soldier:** A low rail and dark timber lane, warm distant fleet fire and dark river; one common charcoal-and-oxblood armored infantryman, neutral side stance and unobstructed blue matte.

## Reproduce the shipping files

```sh
python scripts/prepare-red-cliffs-pilot.py artifacts/red-cliffs/realism-pilot
```

The script verifies hashes and uses FFmpeg, Pillow and NumPy for full decode, blue-difference alpha matte, edge despill and one common crop and origin. It admits source frames 20, 26, 29, 31, 33, 35, 36 and 37 (one-based, decoded presentation order). Frame 38 touches the right source edge and is not in the atlas. Startup is a selection of video frames, the first active simulation tick displays the maximum **uncut** extension, and recovery reverses the same span; this is not a claim that the model returned to guard. The portrait and opening neutral pose use the same registered jab atlas frame. The walk is a separate 16-key atlas using decoded source frames 25–55 on alternate frames, in chronological order. Frame 57, excluded from the loop, matches frame 25 much more closely than frame 27 does: at the shared origin, normalized soft-mask difference is 4.7% versus 17.9% for the next selected key. The loop has a 36-simulation-tick period; it advances with the existing movement counter and maintains one scale and pivot rather than individually fitting poses. The left-facing walk mirrors the same atlas. Foot sliding was not metrically accepted at production player speed; infantry locomotion remains a transformed still. The processed WebPs are all that the game ships.

## Review

The before capture is the production first hit at `f665337` under `artifacts/red-cliffs/realism-baseline/`; the comparable after capture is produced by the same real-keyboard browser check under `artifacts/red-cliffs/realism-final/`. The first after review found blue matte spill and tight title weapon clearance; the final atlas removes excess blue, and the title framing leaves more right-hand margin. Development and production elect the same realistic Prow; keyboard rules, timing, hitboxes, scores and enemy AI have not changed. Tests cover the actual damage window and cyclic walk order. The production Chromium walk test observed changing atlas cells with real keyboard input in both directions, then verified that release stopped atlas drawing; inspected stills are under `artifacts/red-cliffs/walk-after/`. The previous build’s captured approach is in `artifacts/red-cliffs/walk-before-sheet.png`. Both are application captures, not mockups. The left-facing still is close to the edge; complete weapon visibility at both deck bounds was not verified. Remaining art work includes other strikes and reactions, replacing the other five deck pictures, enemy and boss coverage, consistent cast lighting, and full normal-speed human visual acceptance.
