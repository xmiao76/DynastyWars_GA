# Red Cliffs Ablaze · 赤壁烽火

A new, standalone desktop keyboard beat ’em up for [issue #1](https://github.com/xmiao76/DynastyWars_GA/issues/1). The original Dynasty Wars app and its deployment and loop commands are unchanged. This is a playable development build, **not** the realistic-art release candidate described in the issue. The title, all six decks, and all five enemy roles have realistic base art. Guan Yu’s walk, jab, neutral jump, and heavy finisher, three infantry attacks, and Yu Jin’s charge use [frames extracted from Grok video](RED_CLIFFS_REALISM_PILOT.md). Guan Yu and all five enemy roles have video-derived walk cycles. Guan Yu’s rising slash uses the upward return from the heavy-finisher take rather than retimed jab poses. The Sword Soldier’s sweep uses a textured arm-and-blade layer rather than video. Other actions without dedicated clips use pose reuse or transformed stills.

## Run it locally

Requires Node.js 20.19+ and npm. The browser suite also needs the matching Playwright Chromium and Firefox binaries (`npx playwright install chromium firefox`). From the repository root:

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

Walk over food while injured to recover health. At the GO cue move to the right edge. Guan Yu crosses while the camera pans to the next deck; the next encounter starts after its introduction. On defeat, **Continue** restores the initial state of the same deck with full health and rolls back provisional rewards. Only a no-continue Arcade clear can set an Arcade best; Remix bests are per seed.

### Manual Cloudflare Pages handoff

Build command: `npm ci && npm run red-cliffs:build` (or `npm run red-cliffs:build` when Pages already installs packages). Output directory: `dist/red-cliffs`. For Direct Upload, select this output folder or its contents, not the parent `dist` or the source tree. No Worker, environment variables, API keys, or network services are needed at runtime. This ticket did not push, deploy or change cloud configuration. Do not deploy this provisional build as the completed issue #1 release.

## Art and motion evidence

| Capability | Result in this ticket |
| --- | --- |
| Lead/provider route | Desktop worker is `gpt-6.2-sol`; the requested Muse-Wonder lead was not the active route. |
| Image generation | Grok subscription tool returned the Guan Yu master, six fleet backgrounds, and source images for all five enemy roles. |
| Image-to-video | Reviewed Grok reference-driven footage supplies Guan Yu’s jab, walk, jump and heavy finisher, the Sword Soldier’s walk, the Spearman’s walk and thrust, the Archer’s walk and shot, the Brute’s walk and swing, and Yu Jin’s walk and charge. Muse initially reported a quota limit; requests made later timed out without a confirmed file. |
| Decode/extract and atlas | FFmpeg, Pillow and NumPy decode and key the selected frames, then pack them under a shared registration. See the [pilot provenance and reproduction notes](RED_CLIFFS_REALISM_PILOT.md). |
| Render and capture | Canvas at 1920×1080 with 960×540 game coordinates. Playwright saves stills and keyboard play video. |

The old [illustrated figure prototype](../src/red-cliffs/figure.ts) is no longer rendered. Guan Yu uses the realistic assets in every gameplay state. Moves without their own footage reuse textured poses, timed to the move's windup, contact and recovery. [Scenery effects](../src/red-cliffs/scenery.ts) and [synthesized audio](../src/red-cliffs/audio.ts) are original to this implementation; no game ROM art or sound is used. Scaled glyph subset: ZCOOL QingKe HuangYou v16, sourced from [Google Fonts](https://fonts.google.com/specimen/ZCOOL+QingKe+HuangYou) with query text `赤壁烽火关羽青龙斩船首跳板弓手甲板旗舰前帅台于禁`, SHA-256 `89406b354f92cac5a6dc18bf60200d577bf04717e1e99cb96ff9d059bb7397b5`, [OFL 1.1](../src/red-cliffs/public/OFL-Cliffs-CJK.txt).

### Motion review

Compared with `ea9921e`, Guan Yu's walk speed increased from 3.05 to 3.65 logical pixels per tick and dash speed from 6.30 to 7.25. The walk cycle now takes 500 ms instead of 600 ms. The neutral jump keeps roughly the same peak height but lands sooner. The fixed 60 Hz clock is unchanged.

| Role | Horizontal approach (pixels/tick), before → after | Signature windup / recovery (ms), before → after |
| --- | --- | --- |
| Guan Yu | 3.05 → 3.65 | Jab: 150 / 250 → 117 / 183 |
| Sword Soldier | 1.48 → 1.83 | Sweep: 467 / 450 → 400 / 350 |
| Spearman | 1.48 → 1.76 | Thrust: 717 / 533 → 600 / 450 |
| Archer | 1.48 → 1.73 | Shot: 1,017 / 500 → 817 / 417 |
| Brute | 0.99 → 1.18 | Crush: 900 / 933 → 767 / 767 |
| Yu Jin | 1.80 → 2.10 | Charge: 750 / 1,167 → 633 / 967 |

Times are authored at 60 Hz and exclude hit-stop. Enemy windups remain longer for ranged shots and heavier moves. Active windows, damage, reach, warning lanes and attack budgets were not shortened. This was a responsiveness pass, not a change to roster, difficulty targets or rank thresholds. Dedicated motion for the remaining actions is still a separate art task.

## Verification and remaining release checks

```sh
npm run typecheck
npm run lint
npx vitest run test/red-cliffs
npm run red-cliffs:browser   # Playwright owns 5177 (dev) and 4321 (preview)
```

For the optional WebKit shell checks, install the matching binary with `npx playwright install webkit`, set `RED_CLIFFS_WEBKIT=1`, and run `npx playwright test --config playwright.red-cliffs.config.ts --project=production-webkit`. This exercises Playwright WebKit, not Safari itself.

The automated route test supplies ordinary simulation inputs, with accelerated stepping only in an explicitly enabled development browser. It is not a human playthrough. The browser smoke checks use real keyboard input from title to first contact and check pause, focus reset, restart and mute persistence against the static build. Standalone verification covers 30 focused unit cases, 39 Chromium cases and three Firefox production smoke cases, with twenty-three development-only scenarios intentionally skipped in Chromium production. The rising slash check chains two confirmed attacks into the third strike, then verifies the blade poses and unchanged 27-HP contact in both facings. The Sword Soldier recoil check lands a jab from either side and checks the contact, recoil, settling, and return to guard without changing damage or stun. The Burning Deck fire check observes both animated patches at their original lane coordinates and confirms the 7-HP hit inside the lane and no damage just outside it. The Prow entrance check verifies that a delayed soldier is visible before it can attack or be struck, and takes damage as soon as its existing entry delay expires. The shadow check compares ground stance, jump apex, and landing and verifies that the shadow grows wider and fainter without leaving the ground lane. The Command Deck walk test checks Yu Jin’s stride loop in both facings and verifies the transition to the double charge. The Brute walk test observes all fourteen stride keys in both facings and the transition to crush windup on the Flagship Foredeck. The Archer movement check verifies forward and reverse stride keys without changing aim direction, then confirms the walk stops at windup. The mirrored Gangplank walk test verifies all fourteen Spearman stride cells and handoff to the existing thrust. The reinforcement test crosses the 60% threshold with a jab, checks the flag draw, and verifies the original two staggered entries. The Sword Soldier walk test verifies every cycle cell in both facings during a live approach and confirms the walk stops at attack windup. The Chromium boot checks delay the last image to verify partial progress and inject a missing deck to verify the error and reload. They also verify Web Audio unlock and mute using real interactions; they do not evaluate the audible mix. The mast test verifies the warning, the fall, one 24-HP impact, and the settled wreck. The Command Deck checks exercise both passes of Yu Jin’s double charge and capture the windup, contact, and recovery poses of his other patterns. The pose captures use fixed simulation states; they are not a full boss playthrough. The Burning Deck test checks the Brute’s windup, the existing 20-HP hit, and recovery. The Archer Deck test checks held aim, the new arrow sprite at release and in flight, and follow-through at the original damage and lane. The isolated Gangplank test checks the Spearman thrust at windup, contact, and recovery, and confirms the original 12-HP hit. The all-exit check uses normal keyboard input on prepared cleared decks and verifies a continuous pan, pause/resume during travel, and a clean restart. The pose matrix checks the previously uncovered Guan Yu states in both facings, including windup, contact, and recovery for all seven attacks that formerly switched art. It includes the input-driven clear, screenshots of all six decks, and a mirrored grapple check covering pummel damage, throw release, victim rotation, and landing. Both Chromium builds observe the actual walk and neutral-jump sprites in both facings and verify the Soldier's attack and Guan Yu's recoil in a normal Prow encounter. An earlier repository-wide unit run reported missing legacy art fixtures and CRLF-sensitive byte comparisons. This iteration reran the focused Red Cliffs tests rather than the full unit suite; see the [progress log](../PROGRESS.md#entries).

**Visual evidence:** The [rising slash comparison](../artifacts/red-cliffs/rise-comparison.png) shows matched windup, contact, follow-through, and recovery in both facings. The [Sword Soldier recoil comparison](../artifacts/red-cliffs/soldier-recoil-comparison.png) shows the original and updated reactions at matched ticks in both facings. The [Burning Deck fire comparison](../artifacts/red-cliffs/fire-comparison.png) shows the original and textured flames at matched simulation ticks. The [Prow entrance comparison](../artifacts/red-cliffs/entrance-comparison.png) shows the same soldier before and on its original activation tick. The [arrow comparison](../artifacts/red-cliffs/arrow-comparison.png) shows the original streak and the new sprite at matching release and flight ticks. The [contact shadow comparison](../artifacts/red-cliffs/shadow-comparison.png) shows the original and softened shadow at matching ground, apex, and landing poses. The [Yu Jin walk comparison](../artifacts/red-cliffs/boss-walk-comparison.png) shows both facings on the Command Deck. The [Brute walk comparison](../artifacts/red-cliffs/brute-walk-comparison.png) shows both facings on the Flagship Foredeck. The [Archer walk comparison](../artifacts/red-cliffs/archer-walk-comparison.png) shows the approach and retreat at matched ticks. The [Spearman walk comparison](../artifacts/red-cliffs/spear-walk-comparison.png) shows both facings on the Gangplank. The [Sword Soldier walk comparison](../artifacts/red-cliffs/soldier-walk-comparison.png) shows both facings at the same movement tick. The [heavy finisher comparison](../artifacts/red-cliffs/heavy-comparison.png) shows the new pose at the existing first active tick. The [loading comparison](../artifacts/red-cliffs/boot-comparison.png) shows the progress meter and missing-art recovery in the static build. The [motion style comparison](../artifacts/red-cliffs/motion-style-final-comparison.png) shows the same previously affected states before and after the fix. Compare the [fleet before](../artifacts/red-cliffs/fleet-before.png) and [fleet after](../artifacts/red-cliffs/fleet-after.png) sheets, captured with the same encounter setup, and the [enemy cast](../artifacts/red-cliffs/cast-comparison.png), [paired grapple](../artifacts/red-cliffs/paired-grapple-comparison.png), and [neutral jump](../artifacts/red-cliffs/jump-comparison.png) comparisons. The [Prow pilot](../artifacts/red-cliffs/pilot-after.png) and [new title](../artifacts/red-cliffs/pilot-title.png) are recorded separately. The [boss pattern comparison](../artifacts/red-cliffs/boss-tells-comparison.png) shows the new tells and contact poses, and the [reinforcement comparison](../artifacts/red-cliffs/signal-comparison.png) shows Yu Jin’s flag gesture after the phase transition. The [falling mast comparison](../artifacts/red-cliffs/mast-comparison.png) shows the warning, fall, impact, and wreck at matched simulation ticks. The [crossing comparison](../artifacts/red-cliffs/travel-comparison.png) shows the camera handoff, and the [prop comparison](../artifacts/red-cliffs/props-comparison.png) shows the four realistic pickups and breakables on their actual decks. These local evidence files are not part of the static build. No full-game art acceptance is claimed.

### Hands-on acceptance still required

Clear time runs from the first controllable tick to the hit that defeats Yu Jin. It includes later deck introductions, crossings, hit-stop, and play before a continue, but excludes the opening introduction, pauses, menus, and Yu Jin’s defeat animation. Rounded to the nearest second, the automated clears took **2:28 Arcade** (one continue), **2:07 Remix 123** (no continues), and **2:23 Remix 456** (one continue). The [Remix 123 results comparison](../artifacts/red-cliffs/clock-comparison.png) shows the updated timer and the same 6,311-point Rank B clear with Line Breaker earned. The development browser test verifies the saved best, repeats the same six layouts with **Retry This Seed**, and confirms that **New Seed** changes the Burning Deck and Flagship Foredeck formations. These are simulation times from an input planner, not first-clear or practiced player times. They do not validate the six-minute Arcade target or the rank thresholds.

For release acceptance, play the built game from title to results at 1280×800 and 1024×768. Record browser, viewport, first-clear and practiced times, score breakdown and rank, continues, and earned medals. Deliberately lose and continue once to check score rollback; retry one Remix seed and compare it with a different seed. On the Burning and Command Decks, check weapon clearance, foot placement, and whether the mast and boss tells remain readable in crowds with sound off. Repeat with sound on to judge the stage/boss music and cue mix. Use those runs, not the automated times alone, to tune waves or ranks.

Release work still owed: dedicated motion for Guan Yu’s remaining attacks; a paired grapple clip or rig (the current hold, pummel, release, and landing use transformed stills); bespoke non-charge boss moves and enemy reactions; grounded foot placement and the remaining placeholder effects, scene joins and lighting. Human playthroughs, listening checks, rank and six-minute pacing calibration, and full-route cross-browser acceptance remain open. The production shell passes its smoke checks in Chromium, Firefox, and Playwright WebKit on Windows. Native Safari and full-route browser playthroughs are still unverified. See the latest evidence in the [progress log](../PROGRESS.md).
