# Red Cliffs Ablaze · 赤壁烽火

A new, standalone desktop keyboard beat ’em up for [issue #1](https://github.com/xmiao76/DynastyWars_GA/issues/1). The original Dynasty Wars app and its deployment and loop commands are unchanged. This is a playable development build, **not** the realistic-art release candidate described in the issue. The title and opening encounter now have a [realistic asset and video-derived attack pilot](RED_CLIFFS_REALISM_PILOT.md); the rest of the art is provisional.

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
| Lead/provider route | Desktop worker is `gpt-6.2-sol`; the requested Muse-Wonder lead was not the active route. |
| Image generation | Grok subscription tool returned the Guan Yu master, Prow and infantry stills. |
| Image-to-video | Grok subscription returned three first-frame-reference clips; reviewed frames from two are used for the Prow jab and walk. Muse reported its limit and returned no confirmed clip. |
| Decode/extract and atlas | FFmpeg, Pillow and NumPy decode and key the selected frames, then pack them under a shared registration. See the [pilot provenance and reproduction notes](RED_CLIFFS_REALISM_PILOT.md). |
| Render and capture | Canvas at 1920×1080 with 960×540 game coordinates. Playwright saves stills and keyboard play video. |

[Figure source](../src/red-cliffs/figure.ts) is the editable **provisional** 2D reference: green layered clothing and a long beard, fixed lighting and pole proportions, mirrored for the opposite facing. [Scenery source](../src/red-cliffs/scenery.ts) and [synthesized audio](../src/red-cliffs/audio.ts) are original to this implementation; no game ROM art or sound is used. Outside the pilot the gait and actions still use provisional procedural art. Scaled glyph subset: ZCOOL QingKe HuangYou v16, sourced from [Google Fonts](https://fonts.google.com/specimen/ZCOOL+QingKe+HuangYou) with query text `赤壁烽火关羽青龙斩船首跳板弓手甲板旗舰前帅台于禁`, SHA-256 `89406b354f92cac5a6dc18bf60200d577bf04717e1e99cb96ff9d059bb7397b5`, [OFL 1.1](../src/red-cliffs/public/OFL-Cliffs-CJK.txt).

**Next motion brief:** Add recovery, reaction and the next combat action from the same Guan Yu master, locking the camera, grips, weapon length, and scale to the Prow walk and jab.

## Verification and remaining release checks

```sh
npm run typecheck
npm run lint
npx vitest run test/red-cliffs
npm run red-cliffs:browser   # Playwright owns 5177 (dev) and 4321 (preview)
```

The automated route test supplies ordinary simulation inputs, with accelerated stepping only in an explicitly enabled development browser. It is not a human playthrough. The browser smoke checks use real keyboard input from title to first contact and check pause, focus reset, restart and mute persistence against the static build. Standalone pilot verification: 17 focused unit cases and 7 browser cases passed, with 1 deliberate skip (development driver is not shipped). Browser checks also confirm playback of the actual walk atlas in both directions. The previous playable baseline also passed the original game's separate `vision` and `prodbuild` suites (5/5 and 18/18). Its broad unit run still reports missing legacy art fixtures and CRLF-sensitive byte comparisons; see the [progress log](../PROGRESS.md#entries).

**Visual evidence:** Compare the [stylized Prow baseline](../artifacts/red-cliffs/pilot-before.png) to the [realistic Prow pilot](../artifacts/red-cliffs/pilot-after.png) and the [new title](../artifacts/red-cliffs/pilot-title.png). These local evidence files are not part of the static build. The smoke commands regenerate the underlying after captures. No full-game art acceptance is claimed.

Release work still owed: realistic character and scenery art beyond the pilot; grounded foot-placement polish, genuine recovery motion and additional combat coverage; art acceptance and grip/release review at normal speed; seamless camera travel (current transitions are between locked encounter screens); human playthroughs, audible listening check, rank and six-minute pacing calibration, and verification in modern desktop browsers beyond Chromium. See the latest evidence entry in the [progress log](../PROGRESS.md).
