# Red Cliffs Ablaze · 赤壁烽火

A new, standalone desktop keyboard beat ’em up for [issue #1](https://github.com/xmiao76/DynastyWars_GA/issues/1). The original Dynasty Wars app and its deployment and loop commands are unchanged. This is a playable development build, **not** the realistic-art release candidate described in the issue.

## Run it locally

Requires Node.js 20.19+ and npm. From the repository root:

```sh
npm ci
npm run red-cliffs:dev       # http://localhost:5176
npm run red-cliffs:build     # dist/red-cliffs/
npm run red-cliffs:preview   # http://localhost:4321
```

Enter opens the ready screen and starts fixed Arcade. Remix uses a displayed seed and varies the four middle encounters; use **Retry This Seed** on its results screen to replay that initial layout. The development ready screen also has **Practice**, a repeatable idle → approach → strike drill. Neither Practice nor the accelerated test driver is in the production build.

| Input | Action |
| --- | --- |
| WASD or arrows | Move across the deck. Double-tap a horizontal direction to dash. |
| J | Strike; press again after contact to chain. J during a dash knocks enemies down. |
| K, then J | Jump and chop; hold a direction to use the air slash. |
| Move into close range | Grab a vulnerable soldier. J pummels; direction + J throws. Brutes and Yu Jin resist. |
| J + K | Invulnerable Dragon Cleave · 青龙斩. Costs HP once on contact, never reducing HP below one. |
| P or Esc / M | Pause or resume / mute. Losing focus pauses and clears held keys. |

Walk over food while injured to recover health. At the GO cue move to the right edge. On defeat, **Continue** restores the initial state of the same deck with full health and rolls back provisional rewards. Only a no-continue Arcade clear can set an Arcade best; Remix bests are per seed.

### Manual Cloudflare Pages handoff

Build command: `npm ci && npm run red-cliffs:build` (or `npm run red-cliffs:build` when Pages already installs packages). Output directory: `dist/red-cliffs`. For Direct Upload, select this output folder or its contents, not the parent `dist` or the source tree. No Worker, environment variables, API keys, or network services are needed at runtime. This ticket did not push, deploy or change cloud configuration. Do not deploy this provisional build as the completed issue #1 release.

## Art and motion evidence

| Capability | Result in this ticket |
| --- | --- |
| Lead/provider route | Desktop worker reports `gpt-6.2-sol`. The requested Muse-Wonder lead was not the active route and no switch was performed. |
| Image generation and reference edit | No callable, authorized image-generation or reference-edit tool was exposed in this worker. No calls or successful provider/model claims. |
| Image-to-video / start-end references | No callable, authorized video-generation tool was exposed. Nothing generated or downloaded from a video provider. |
| Download | Verified an HTTPS download of the open font with `curl.exe`; no generation-provider download attempted without a real clip. |
| Decode/extract | Python `imageio-ffmpeg` supplies FFmpeg 9.0.2; Playwright supplies Chromium and recorded browser WebM. This is capture of gameplay, **not** a generated source action. |
| Segmentation / atlas | Pillow is importable; there is no accepted foreground motion clip against which to validate segmentation, frame registration or atlas packing. None was claimed. |
| Render and capture | Canvas at 1920×1080 with 960×540 game coordinates. Playwright saves stills and keyboard gameplay video under `artifacts/red-cliffs/browser/`. |

[Figure source](../src/red-cliffs/figure.ts) is the editable **provisional** 2D reference: green layered clothing and a long beard, fixed lighting and pole proportions, mirrored for the opposite facing. [Scenery source](../src/red-cliffs/scenery.ts) and [synthesized audio](../src/red-cliffs/audio.ts) are original to this implementation; no game ROM art or sound is used. The visible gait and actions are timed procedural poses; they are not production sprites or a video-derived milestone. Scaled glyph subset: ZCOOL QingKe HuangYou v16, sourced from [Google Fonts](https://fonts.google.com/specimen/ZCOOL+QingKe+HuangYou) with query text `赤壁烽火关羽青龙斩船首跳板弓手甲板旗舰前帅台于禁`, SHA-256 `89406b354f92cac5a6dc18bf60200d577bf04717e1e99cb96ff9d059bb7397b5`, [OFL 1.1](../src/red-cliffs/public/OFL-Cliffs-CJK.txt).

**First shot brief for an authorized I2V tool:** Use an approved full-body Guan Yu master, side/slight three-quarter view, at fixed scale. Keep camera, floor line, overall illumination, face/beard, grip points and full shaft/blade locked for the entire clip. Plain contrasting background, no camera movement or motion blur. One cycle: hold ready, short shaft jab into empty air at chest height, full visible contact pose, settle back to the identical ready pose. Save the original local clip, record provider/model/reference/settings, decode and validate locally, align frames to a single ground origin, then produce an atlas and align named contact to the gameplay tick. Repeat the pilot for an in-place walk before generating bulk animation. No attempt has been spent. Do not accept this build's procedural poses as a substitute for the required video source.

## Verification and remaining release checks

```sh
npm run typecheck
npm run lint
npx vitest run test/red-cliffs
npm run red-cliffs:browser   # Playwright owns 5177 (dev) and 4321 (preview)
```

The automated route test supplies ordinary simulation inputs, with accelerated stepping only in an explicitly enabled development browser. It is not a human playthrough. The browser smoke checks use real keyboard input from title to first contact and check pause, focus reset, restart and mute persistence against the static build. Final standalone result: 15 focused unit cases, 5 browser cases passed, 1 deliberate skip (development driver is not shipped). The original game's separate `vision` and `prodbuild` suites passed 5/5 and 18/18. Its broad unit run still reports missing legacy art fixtures and CRLF-sensitive byte comparisons; see the [progress log](../PROGRESS.md#entries).

**Visual evidence:** There is no before capture for the new app: its isolated route and gameplay did not exist in the baseline. The original Dynasty Wars title is not an equivalent baseline. After captures are in `artifacts/red-cliffs/browser/` with a decoded contact sheet at `artifacts/red-cliffs/keyboard-contact-sheet.png`; the smoke commands regenerate the underlying browser captures. First contact and both ending menus were inspected. No art-acceptance pass is claimed.

Release work still owed: approved realistic character and scenery art; at least one traceable video-derived action in play; art acceptance and grip/release review at normal speed; seamless camera travel (current transitions are between locked encounter screens); human playthroughs, audible listening check, rank and six-minute pacing calibration, and verification in modern desktop browsers beyond Chromium. See the latest evidence entry in the [progress log](../PROGRESS.md).
