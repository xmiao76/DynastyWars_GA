# Red Cliffs Ablaze Progress

Earlier Dynasty Wars development history remains accessible through the original commits.

## Entries

### 2026-12-12 — Issue #1: Project attribution and live-site status

- The README credits DeepSeek superAgent and GPT 6.2 Sol. A read-only request to `https://dynasty-wars-ga.pages.dev/` returned HTTP 200 for the original Dynasty Wars page, so the README identifies that URL without claiming Red Cliffs Ablaze is deployed there.
- This is a documentation-only change. The verified static playtest is ready for owner upload; production deployment and publication of the README remain owner actions.

### 2026-12-12 — Issue #1: Integrate Red Cliffs into main

- Merged the tested Red Cliffs playtest (`2eefb1f`) with the clean-slate `main` (`ead0315`), retaining both histories and `main`’s requirements. Kept the standalone game, art and tests unchanged; did not restore the deleted legacy game, loop, or deployment infrastructure. Standard npm commands now target Red Cliffs.
- Fresh offline `npm ci`, typecheck, lint, all 30 unit tests and 43 Chromium/Firefox browser tests passed (24 intentional development-only skips in production). The 40 static output files match the earlier playtest after normalizing checkout line endings and the resulting asset hashes. Verification was local only; no push or deployment.

### 2026-12-12 — Issue #1: Faster opening slash

- Replaced the thrust-like opening strike with six newly generated still poses: high windup, a waist-level cut, low follow-through, and return to guard. The other strikes that borrowed the old jab art now borrow the new sweep; the rising slash and heavy finisher keep their own motion. The original guard and walk remain unchanged. The keyed atlas and registration metadata reproduced byte for byte.
- Contact moved from simulation tick 7 to 5, and the full action from 23 to 18 ticks. The 17-HP hit, active window, reach, lane, push, hit-stop, and J+K chord are unchanged. Both facings passed the focused draw and damage checks; reviewed the [before/after Prow phases](artifacts/red-cliffs/opening-slash-comparison.png). The first focused run exposed an old fixed-duration whiff assertion; it now checks that the action is locked through the last recovery tick and ends on the next one.
- The automated planner clears Arcade in 2:22 (score 6,071; one continue), Remix 123 in 1:57 (6,551; no continues), and Remix 456 in 1:53 (6,311; no continues). These are simulation results, not human pacing evidence.
- Typecheck, lint, 30 focused tests, 43 Chromium/Firefox browser checks (24 intentional development-only skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. All 48 prepared art outputs reproduced byte for byte. No push or deployment.

### 2026-12-12 — Issue #1: Grapple contact alignment

- Registered Guan Yu’s palm to the victim’s collar during the hold, pummel, and release tick, instead of estimating a different target for each sprite. The rendered victim tilts more gently at launch before rotating into the existing landing. The palm disengages after release; it does not chase the airborne figure. No grab range, damage, hit-stop, launch trajectory, or landing timing changed.
- The mirrored Prow test measures the two rendered contact markers within one logical pixel on all three poses. It also verifies the original 13-HP pummel, launch velocity and lift, return to guard, and landing. Reviewed the [matched Prow captures](artifacts/red-cliffs/grip-anchor-comparison.png) against `d490cef`. This improves the existing cutouts; it does not supply a dedicated paired clip or full rig. Spearman, Archer, and opposite-direction throws were not visually reviewed in this pass.
- Typecheck, lint, 30 focused tests, 42 Chromium/Firefox checks (23 intentional development-only skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. Automated clear times and scores were unchanged. No push or deployment.

### 2026-12-12 — Issue #1: Guan Yu rising slash

- The Muse rising-slash request `muse-mxk6u729-d47p8a` timed out after submission without a confirmed file. It was not resubmitted. Grok returned `personal-team-blocked:spending-limit`. The new atlas instead extracts the low-to-high return already present in the original heavy-finisher video, with the same scale and ground origin. No new provider output was used.
- The new sequence lowers the blade during windup, raises it through the original damage window, and settles from the high follow-through. The browser fixture reaches rising slash through the first two confirmed attacks rather than injecting the move. Reviewed the [matched Prow captures](artifacts/red-cliffs/rise-comparison.png) from both facings. The blade now crosses the target’s upper body at contact and continues upward rather than holding the jab pose. The extracted keys are softer than the jab art. The rise and heavy outputs reproduced byte for byte; the other 45 prepared assets were unchanged. No simulation rules were edited.
- Typecheck, lint, 30 focused tests, 42 Chromium/Firefox checks (23 intentional production skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Sword Soldier grounded recoil

- Added six mesh-warped poses from the original guard cutout. The existing stun counter selects contact, recoil, and settling poses without moving the boots relative to the fighter’s ground position. Holds, knockdowns, throws, and deaths still use their existing poses. The mirrored jab fixture observes distinct drawn cells without changing the 17-HP hit or stun window. Reviewed the [matched Prow captures](artifacts/red-cliffs/soldier-recoil-comparison.png).
- Muse task `muse-mxjyinux-9h30nw` timed out after submission; no video was confirmed, used, or resubmitted. This pass is derived from a still, not a dedicated acting clip. The new atlas reproduced byte for byte; the other 44 packaged assets were unchanged.
- Typecheck, lint, 29 focused tests, 41 Chromium/Firefox checks (22 intentional production skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Burning Deck fire artwork

- Replaced flat flame shapes with a five-frame loop built from a masked crop of the existing Burning Deck plate. The two patches flicker at separate phases over soft deck glows. This is motion applied to still artwork, not video. The focused browser check confirmed both patches draw at their authored anchors, the hero takes no damage just outside the lane, and the original 7-HP hit still occurs inside it. Reviewed [matched Burning Deck captures](artifacts/red-cliffs/fire-comparison.png). All 44 prepared assets, including the new flame atlas, reproduced byte for byte.
- The first full browser run passed the fire check but exposed a race in the crossing test: taking the screenshot before pressing Escape let the crossing finish. The test now sends the same Escape key before taking the screenshot and verifies that the crossing tick stays fixed while paused. No crossing code changed.
- Typecheck, lint, 29 focused tests, 40 Chromium/Firefox browser checks (21 intentional production skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. Automated scores and times were unchanged. No push or deployment.

### 2026-12-11 — Issue #1: Visible enemy entrances

- Added a short walk-in and fade during the final ticks of staggered enemy entry. The visible sprite approaches the authored spawn while the simulation keeps the enemy inactive and untargetable. The Prow test strikes through the incoming silhouette, observes the soldier remain at 43 HP during the delay, then confirms the same jab deals 17 HP on the original activation tick. Reviewed the [matched Prow captures](artifacts/red-cliffs/entrance-comparison.png).
- Typecheck, lint, 29 focused tests, 39 standalone Chromium/Firefox checks (20 intentional production skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. Automated route times and scores are unchanged. No push or deployment.

### 2026-12-11 — Issue #1: Clear-time measurement

- Aligned the clear timer with the issue’s start and finish: first controllable tick to the hit that defeats Yu Jin. Later introductions, crossings, hit-stop, and failed play before a continue count; the opening introduction, pause/menus, and the boss defeat animation do not. Added a focused test through all crossings, continue, the lethal hit, and the results transition.
- The same input planner now measures 148 s in Arcade, 127 s in Remix 123, and 143 s in Remix 456 (nearest second). Scores, continues, medals, and final combat state are unchanged. The [matched Remix results](artifacts/red-cliffs/clock-comparison.png) show the time changing from 2:00 to 2:07 with the same score and rank. No wave or rank tuning was done; the six-minute human target remains unvalidated.
- Typecheck, lint, 29 focused tests, 38 standalone Chromium/Firefox checks (19 intentional production skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Yu Jin walk color match

- Graded the walk atlas closer to the darker guard and charge art. Across thirteen stride keys, sampled median cape red fell from 95 to 66 and the median 92nd-percentile body luminance from 133.3 to 105.3. Compared the [matched Command Deck captures](artifacts/red-cliffs/boss-grade-comparison.png) in both facings. Every alpha sample, frame dimension, pivot, and timing stays unchanged. The grade reduces the color jump but does not fix silhouette or prop differences between takes. No new generation was used. A second extraction reproduced all 43 prepared assets byte for byte.
- Typecheck, lint, 28 focused tests, 38 standalone Chromium/Firefox browser checks (19 intentional production skips), legacy vision 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Remix replay verification

- Added a development-browser check that clears Remix seed 123 through regular simulation inputs, verifies the saved best and earned/missed medals, and clears it again through **Retry This Seed**. **New Seed** starts seed 456 and reaches different Burning Deck and Flagship Foredeck formations while preserving the Prow. The [results capture](artifacts/red-cliffs/remix-123-results.png) shows 6,311 points, Rank B, Line Breaker earned, and no continues. Gameplay and rank thresholds did not change; this is not human pacing or browser acceptance.
- Typecheck, lint, 28 focused tests, and the complete standalone Chromium/Firefox suite passed (38 passed, 19 intentional production skips). This change adds coverage only; no runtime files changed. No push or deployment.

### 2026-12-11 — Issue #1: Archer projectile artwork

- Replaced the placeholder streak with an original shaded arrow sprite. The renderer keeps the existing bow-height offset, release tick and collision lane. [Matched Archer Deck captures](artifacts/red-cliffs/arrow-comparison.png) show release and flight. The browser check verifies the actual sprite draw at both ticks, no projectile during aim, and the same 10-HP hit before recovery. The position assertion allows subpixel Canvas rounding; it still fails if the sprite leaves its lane or faces the wrong direction.
- Typecheck, lint, and 28 focused tests passed. The default browser sweep passed the other 36 cases; the Archer’s strict decimal comparison failed on a 0.000024-pixel transform difference and passed its focused rerun with a subpixel tolerance. Windows WebKit passed all three production shell checks. Legacy vision 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Ground-contact shadows

- Replaced hard-edged cast ellipses with a soft falloff that keeps deck grain visible. At jump height the shadow spreads and fades without leaving the ground lane; it returns at landing. Reviewed [matched Prow captures](artifacts/red-cliffs/shadow-comparison.png) for ground, apex, and landing. This is a rendering-only change, not a foot-sliding correction.
- Typecheck, lint, 28 focused tests, 37 browser checks (18 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. The automated Arcade and Remix results stayed the same. No push or deployment.
- Dedicated slash footage is still outstanding. Grok rejected the request with a spending-limit error. Muse task `muse-mxjub5lh-kwijd1` was submitted but returned no confirmed video before timeout; it may still be processing. Do not submit it again without checking that result. The last verified playback still uses the jab-derived slash pose.

### 2026-12-11 — Issue #1: Yu Jin locomotion

- Added thirteen registered walk keys with alternating steps and cape movement. All five enemy roles now have video-derived walks; Yu Jin’s flag and committed attacks still take precedence. Reviewed [matched Command Deck captures](artifacts/red-cliffs/boss-walk-comparison.png); the walk has brighter armor than the neutral still, so cross-pose grading is still open. All 43 prepared assets regenerated byte-identically.
- The first fixture assumed the browser would paint every animation key. The fixed-step clock can advance more than one tick per paint, so the corrected test checks advancing and wrapping stride keys in both facings, the original travel distance, and a real switch to the double-charge pose.
- Typecheck, lint, 28 focused tests, 36 browser checks (17 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. The automated Arcade and Remix route results did not change. No push or deployment.

### 2026-12-11 — Issue #1: Brute locomotion

- Added fourteen registered stride keys from a Grok take. The Brute keeps its slower approach speed and swaps to the crush atlas at windup. The Foredeck browser check covers the full walk cycle in both facings and checks the original movement distance. Reviewed [matched Foredeck captures](artifacts/red-cliffs/brute-walk-comparison.png); the video-derived armor is softer than the neutral still. All 41 prepared assets regenerated byte-identically.
- Updated the Archer fixture to check the actual aim and walk draws at the transition. Its earlier count comparison could include an extra walk draw between sampling and issuing the command, even though no walk frame drew during aim.
- Typecheck, lint, 28 focused tests, and 35 browser checks passed (16 intentional production skips). The first legacy vision pass lost the Vite server to a Windows watch error on an atomic-edit temporary file. The polling-watcher rerun passed legacy visual 5/5, legacy production 18/18, and the standalone build. No push or deployment.

### 2026-12-11 — Issue #1: Archer walk and retreat

- Added sixteen stride keys from a reference-driven Grok clip. The Archer keeps the bow facing Guan Yu during a retreat by playing the same keys in reverse; the shot takes over at windup. Verified approach, retreat, and the transition to aim, with no change to travel speed or projectile behavior. Reviewed [matched Archer Deck captures](artifacts/red-cliffs/archer-walk-comparison.png). All 39 prepared assets regenerated byte-identically.
- Typecheck, lint, 28 focused tests, 34 default browser checks (15 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Spearman locomotion

- Replaced the Spearman’s bobbing neutral cutout with fourteen stride keys from a Grok walk take. Registered the waist and boot line, kept the original approach speed and thrust, and verified all walk cells plus the transition to windup in both facings on the Gangplank. Reviewed [matched browser captures](artifacts/red-cliffs/spear-walk-comparison.png). All 37 prepared assets regenerated byte-identically.
- Typecheck, lint, 28 focused tests, 33 default browser checks (14 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Yu Jin’s reinforcement flag

- Yu Jin now raises a textured crimson flag at the existing 60% HP threshold. The visual cue leaves committed attack tells, phase logic, and both reinforcement entry delays unchanged. The browser fixture crosses the threshold with a jab, observes the flag, and verifies just one Sword Soldier and one Spearman enter. Reviewed [matched Command Deck captures](artifacts/red-cliffs/signal-comparison.png). All 35 packaged files regenerated byte-identically.
- The first full browser pass found a timing race in the existing grapple test: a screenshot could outlast the release action before the assertion sampled it. The test now records the release marker with the actual guard draw and holds the landing long enough to capture it. No gameplay change.
- Added optional Windows Playwright WebKit coverage. Initial smoke stalled at the intro for about six seconds on headless WebKit. Phaser’s delta smoother suppresses elapsed time on slow frames, so the standalone scene now hands raw deltas to the existing capped fixed-step clock. The same three WebKit smoke cases passed after the fix, including keyboard contact at 1280×800 and Remix/mute at 1024×768. Native Safari is still unverified.
- With raw timing, typecheck, lint, 28 focused tests, 32 default browser checks (13 intentional production skips), all three optional WebKit checks, legacy visual 5/5, legacy production 18/18, and the standalone build passed. The automated Arcade and Remix results remain unchanged. No push or deployment.

### 2026-12-11 — Issue #1: Sword Soldier locomotion

- Replaced the Sword Soldier’s bobbing still with fourteen video-derived stride keys. The existing movement counter drives the cycle; the attack atlas takes over at windup. The browser verifies every stride cell in both facings and no further walk paints once the attack starts. Reviewed [matched Prow captures](artifacts/red-cliffs/soldier-walk-comparison.png). All 33 prepared assets regenerated byte-identically.
- The first Firefox smoke run exposed a stale test observer that tracked the neutral soldier cutout but not the walk atlas. Updated it to track the neutral, walk, and sweep sprites without changing the real keyboard input or damage assertions. Typecheck, lint, 28 focused tests, 31 standalone browser checks (12 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-11 — Issue #1: Guan Yu heavy combo finisher

- Replaced the retimed jab on the fourth hit with fifteen keys from a dedicated Grok take: raise, downswing, low contact and recovery. The throw release still uses its own reach pose. The finisher’s original contact tick, damage and recovery duration did not change. Reviewed [matched Prow contact captures](artifacts/red-cliffs/heavy-comparison.png) and documented the source and cropped tail in the [provenance notes](docs/RED_CLIFFS_REALISM_PILOT.md). All 31 prepared assets regenerated byte-identically.
- Typecheck, lint, 28 focused tests, 30 standalone browser checks (11 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. The browser verifies finisher atlas cells in both facings; the Arcade and Remix simulation results are unchanged. No push or deployment.

### 2026-12-11 — Issue #1: Artwork loading and audio verification

- The boot screen now counts decoded images and names a deck if its artwork fails to load. The watchdog measures time without progress rather than total startup time; the error screen offers Reload. Reviewed [matched static-build captures](artifacts/red-cliffs/boot-comparison.png) with one deck delayed and then unavailable. The audio browser case verifies that Web Audio stays off before interaction, starts afterward, and stops scheduling notes while muted. It does not judge sound quality.
- Corrected the development test to intercept Phaser’s image request rather than Vite’s URL-import module. Typecheck, lint, 27 focused tests, 30 standalone browser checks (11 intentional production skips), legacy visual 5/5, legacy production 18/18, and the standalone build passed. Dedicated character motion, human playthroughs, listening checks and pacing calibration remain open.

### 2026-12-11 — Issue #1: pummel, throw flight, and landing

- Synchronized Guan Yu’s reach and the held soldier’s recoil on pummel, added release follow-through, and kept the victim’s orientation continuous from flight into knockdown. Both actors still use transformed realistic art, not a new paired clip. The browser check verifies the 13-HP pummel, original throw velocity and lift, and painted rotation and landing in both facings. Reviewed [paired captures](artifacts/red-cliffs/paired-grapple-comparison.png). The automated Arcade and two Remix clears match the previous timings and results.
- Typecheck, lint, 27 focused tests, 24 standalone browser checks (including three Firefox production smoke tests), legacy visual 5/5, legacy production 18/18, and the standalone build passed. Eleven development-only cases were intentionally skipped in production. No push or deployment.

### 2026-12-10 — Issue #1: Falling mast presentation

- Replaced the post-impact line on the Burning Deck with a rope-bound timber texture. An advancing shadow marks the current damage lane, the mast falls over the fighters, then the wreck settles into the deck’s depth order. The browser test verifies no early damage, one 24-HP impact at the existing tick, and a settled mast. Reviewed [matched in-game captures](artifacts/red-cliffs/mast-comparison.png). All 29 prepared assets regenerated byte-identically.
- Typecheck, lint, 27 focused tests, 21 Chromium checks and three Firefox production smoke tests passed (eleven development-only production skips). Legacy visual 5/5, legacy production 18/18, and the standalone build passed. Remaining work: Guan Yu’s distinct combo and aerial attacks, paired grapple reactions, enemy locomotion, remaining boss actions and effects, and hands-on release acceptance. No push or deployment.

### 2026-12-10 — Issue #1: distinct Yu Jin attack tells

- Added different windup, impact, and recovery poses for Yu Jin’s sabre, backhand, volley, leap and guard burst using the existing charge atlas. These are staged poses, not separate authored clips. Renamed the warning captions and aligned their placement with the airborne leap. No simulation timings or damage values changed. Reviewed [matched Command Deck captures](artifacts/red-cliffs/boss-tells-comparison.png) and verified the five distinct contact poses in the browser.
- Typecheck, lint, 27 focused tests, 20 Chromium checks and three Firefox production smoke tests passed (ten development-only fixtures skipped in Chromium production). Legacy visual 5/5, legacy production 18/18, and the standalone build passed. No push or deployment.

### 2026-12-10 — Issue #1: Yu Jin charge and double charge

- Added twelve registered keys for Yu Jin’s ready pose, charge tell, extended sabre, cape motion and recovery. The source take did not contain a convincing reverse sweep; it was repurposed for the charge. The simulation still owns the lane, translation, second-pass reversal and long recovery. Reviewed [matched Command Deck captures](artifacts/red-cliffs/charge-comparison.png). All 28 packaged files rebuilt byte-identically.
- Typecheck, lint, 27 focused tests, 19 Chromium checks and three Firefox production smoke tests passed (nine development-only fixtures skipped in Chromium production). Legacy visual 5/5, legacy production 18/18, and the standalone build passed. The boss fixture verified both passes, the locked lane and a successful sidestep using movement input. No push or deployment.

### 2026-12-10 — Issue #1: Brute heavy swing

- Added sixteen registered keys for the Brute’s overhead tell, impact, and recovery. Shortened the oversized blade on selected extension keys; the armor window, 20-HP damage, and knockback are unchanged. Reviewed [matched before/after captures](artifacts/red-cliffs/brute-comparison.png). All 26 packaged files reproduced byte-identically.
- Typecheck, lint, focused tests **26/26**, standalone browser **21 passed / 8 intentional production skips** (including three Firefox smoke tests), legacy visual **5/5**, legacy production **18/18**, and standalone build passed. The next art gap is Yu Jin’s boss motion. No push or deployment.

### 2026-12-10 — Issue #1: Archer aim and release

- Animated the Archer’s bow raise, held aim, release, and lowering with twelve keys from the third Grok take. The first two takes failed bow clearance or art consistency. Retained the intact guard boots and repaired the lower crop; the projectile now draws from the bow without changing the hit lane or damage. Reviewed [matched live encounter captures](artifacts/red-cliffs/archer-comparison.png) against `2c44c3e`.
- Typecheck, lint, 25 focused tests, 17 Chromium checks and three Firefox production smoke tests passed (seven development-only fixtures skipped in Chromium production). Legacy vision 5/5, legacy production 18/18, and the standalone build passed. All 24 assets reproduced byte-identically.
- The replacement Muse account accepted a Brute request, but the tool timed out before confirming a clip (`muse-mxihpx61-9glm0p`). Did not resubmit that Muse request. A separate Grok take was retrieved for review. No push or deployment.

### 2026-12-10 — Issue #1: Spearman signature thrust and second-browser smoke check

- The Spearman now plants, thrusts, and retracts using twelve registered keys from a fully decoded Grok clip. The reach and active ticks are unchanged; the isolated live Gangplank fight verifies the same 12-HP damage and ordered windup, contact and recovery. Reviewed [matched in-game captures](artifacts/red-cliffs/spear-comparison.png). The Muse attempt timed out without a confirmed clip; provenance and the excluded frames are documented. All 22 packaged files rebuilt byte-identically.
- Typecheck, lint, focused units **24/24**, standalone Chromium **16 passed / 6 intentional development-only production skips**, Firefox production **3/3**, legacy visual **5/5**, legacy production **18/18**, and the standalone build passed. No push or deployment.

### 2026-12-10 — Issue #1: second desktop browser smoke check

- Added a Firefox production project for the standalone shell. All three tests passed against `dist/red-cliffs`: title to real keyboard contact and pause/restart at 1280×800, mirrored walk playback, and Remix/mute persistence at 1024×768. The production app exposes no verification bridge in either browser. This is not a full Firefox route or a human acceptance playthrough. Captures are under `artifacts/red-cliffs/firefox/`.

### 2026-12-10 — Issue #1: realistic fleet pickups and breakables

- Replaced the remaining drawn crate, oil cask, bun and roast chicken with four keyed textures from one reviewed Grok sheet. All four are bottom-registered in the same local atlas and render on their actual decks and during crossings. Pickup glows, positions, healing and breakable interactions are unchanged. Inspected [matched application captures](artifacts/red-cliffs/props-comparison.png); [source hash and reconstruction](docs/RED_CLIFFS_REALISM_PILOT.md#fleet-props).
- Typecheck, lint, focused units **23/23**, Chromium **15 passed / 5 development-only production skips**, legacy visual **5/5**, legacy production **18/18**, and standalone build passed. The browser observed all four atlas slots on the route. All 20 prepared asset files regenerated byte-identically. No push or deployment.
- Next: verify the static build in a second desktop browser and expand missing role-specific motion. Dedicated action animation and hands-on release acceptance remain open.

### 2026-12-10 — Issue #1: playable travel between the six decks

- Replaced the five instantaneous deck cuts with a 66-tick crossing. Guan Yu walks continuously while the camera pans across a feathered join, with foreground ember parallax. Combat and encounter hazards wait for arrival; the next deck snapshots the same health and score. Pause freezes travel; retry resets it. The still plates remain distinct rather than a single simulated ship.
- Typecheck, lint, focused units **23/23**, standalone Chromium **15 passed / 5 development-only skips**, legacy visual **5/5**, legacy production **18/18**, and the standalone build passed. The browser observed monotonic camera motion on all five exits from prepared cleared decks. The first regression run exposed a wall-time-sensitive keyboard test; the final test uses observed fighter separation and still asserts the original hit damage. Reviewed the [matched application captures](artifacts/red-cliffs/travel-comparison.png).
- The remaining release work includes realistic pickups and hazard art, distinct hero/enemy action coverage, and hands-on pacing, sound and browser acceptance. No push or deployment.

### 2026-12-10 — Issue #1 follow-up: consistent Guan Yu art and quicker cast motion

- Removed the illustrated Guan Yu from the render path. Dash, the seven previously uncovered attacks, airborne recoil, knockdown, get-up and defeat now use the existing realistic textures. Authored clips still play for their original states. The substitute attacks reuse and retime jab poses; they are not seven newly authored animations. Reviewed [matched before/after captures](artifacts/red-cliffs/motion-style-final-comparison.png) from `ea9921e` and the new build.
- Guan Yu walks about 20% faster, dashes about 15% faster and lands sooner. His walk cycle takes 500 ms instead of 600 ms. All five enemy roles approach 17–24% faster; hero and enemy windups and long recoveries were shortened individually. The 60 Hz clock, damage, reach, active windows and crowd budgets are unchanged. [Per-role timing comparison](docs/RED_CLIFFS_ABLAZE.md#motion-review).
- Typecheck, lint, focused units **22/22**, standalone Chromium **14 passed / 4 development-only production skips**, legacy visual **5/5**, legacy production **18/18**, and the standalone build passed. The development pose sweep verified both facings and all three phases of each affected attack. Input-driven runs cleared all six decks and boss phases in Arcade and both Remix seeds (134/115/129 seconds, with 1/0/1 continues); these are not human pacing trials. All 19 prepared asset files regenerated byte-identically. No push or deployment; the broader art and release checks are still open.

### 2026-12-10 — Issue #1: video-derived neutral jump and landing

- Reviewed two Grok Imagine Video 1.5 takes (97 decoded frames each). The first cropped Guan Yu's head and prop near the peak; the padded same-reference take retained both. Packed 12 selected rise, fall and settle keys, removed the source translation, and preserved the original game trajectory. The nine-tick landing settle is visual only and yields to input. [Source hashes and processing notes](docs/RED_CLIFFS_REALISM_PILOT.md#guan-yu-neutral-jump).
- Typecheck, lint, focused units **19/19**, Chromium **13 passed / 3 development-only production skips**, original game's `vision` **5/5** and `prodbuild` **18/18**, and standalone build passed. All 19 packaged files regenerated byte-identically. Reviewed the [matched keyboard-jump comparison](artifacts/red-cliffs/jump-comparison.png) and production stills in each facing. The browser observed rise, fall, and a grounded return from real keyboard input.
- The padded source is softer than the guard sprite. Next: integrate dedicated airborne attacks; remaining grounded hero actions, enemy/boss animation and full release acceptance are still open. No push or deployment.

### 2026-12-10 — Issue #1: realistic grapple and release poses on the Prow

- Replaced the stylized grapple and throw-recovery frames with a same-reference Grok reach still. Registered the palm against the held body, verified both facings, and returned to the video-derived guard during recovery. The release marker selects only the sprite: the attack timings, victim lift/velocity, throw-through and medal logic are unchanged. [Source and limitations](docs/RED_CLIFFS_REALISM_PILOT.md#guan-yu-grapple); [matched application captures](artifacts/red-cliffs/grapple-comparison.png).
- Typecheck, lint, focused units **18/18** (including the two-target Line Breaker throw), Chromium **11 passed / 3 development-only production skips**, legacy visual **5/5**, legacy production **18/18**, and standalone build passed. All 17 prepared asset files regenerated byte-identically. The grapple scenario was exercised with development-only encounter setup in Chromium; the production smoke test loads the shipping sprite but does not play through the grapple.
- Still open: authored pummel, paired release/victim and landing motion; remaining hero, enemy and boss actions; fleet transitions and full human pacing, visual, audio and browser acceptance. No push or deployment.

### 2026-12-10 — Issue #1: Sword Soldier attack and Guan Yu light recoil

- Both Grok Sword Soldier motion attempts were downloaded and decoded (97 frames each), then rejected for changing blade geometry and introducing a second blade. Used a matching textured shoulder/arm layer from the immutable Sword Soldier still instead. Its eight poses preserve the original feet and prop geometry, with distinctly timed windup, impact and recovery. Guan Yu now keeps the realistic guard cutout during light hit-stun. Damage, reach and timing remain unchanged.
- Typecheck, lint, focused units **18/18**, Chromium **10 passed / 2 development-only skips**, legacy visual **5/5**, legacy production **18/18**, and standalone build passed. All 16 asset files regenerated byte-identically. The normal Prow fight confirms the same nine-HP hit, sweep cells in order, and realistic recoil in both browser builds; production impact capture inspected under `artifacts/red-cliffs/sword-final/`. Source hashes, rejected clips, and exact motion status are in [the realism notes](docs/RED_CLIFFS_REALISM_PILOT.md#sword-soldier-sweep).
- This is a partial animation pass. Next: replace the remaining Guan Yu combo, aerial and paired grapple placeholders; then tackle enemy and boss signature motion. No push or deployment.

### 2026-12-10 — Issue #1: realistic base art for every enemy role

- Added distinct Grok subscription cutouts for the Spearman, Archer, Brute and Yu Jin. Two original paired sheets were preserved locally; all four keyed cutouts have margin around the complete silhouettes, canonical facing and per-role ground registration. The previous Sword Soldier remains unchanged. The render change does not touch combat, hitboxes or the legacy app. Enemy motion is still a transformed neutral pose, not production-quality animation.
- Typecheck, lint, focused units **17/17**, standalone Chromium **8 passed / 2 intentional development-only skips**, legacy visual **5/5**, legacy production **18/18**, and standalone build all passed. All 15 prepared assets regenerated byte-identically. Inspected matching [before/after cast captures](artifacts/red-cliffs/cast-comparison.png), including Yu Jin’s command deck and all three new regular roles. Art provenance is [recorded here](docs/RED_CLIFFS_REALISM_PILOT.md#enemy-reference-silhouettes).
- Next: close the remaining hero and enemy animation gaps; the realistic base art is in place but issue #1 is not release-ready. No push or deployment.

### 2026-12-10 — Issue #1: realistic backgrounds across the fleet

- Replaced the five remaining stylized deck backgrounds with distinct Grok subscription plates and registered each rear rail to its existing combat lane. Guan Yu's realistic guard/walk/jab and the Sword Soldier still now render on all six decks. Combat, authored lane bounds, live hazards, and the original Dynasty Wars app are unchanged. Source hashes and local reconstruction: [realism pilot](docs/RED_CLIFFS_REALISM_PILOT.md#fleet-plates). All 11 packaged asset files regenerated byte-identically.
- Standalone typecheck, lint and build passed; focused units **17/17**; Chromium **8 passed / 2 development-only production skips**; legacy visual **5/5** and production **18/18**. Reviewed matching [before](artifacts/red-cliffs/fleet-before.png) and [after](artifacts/red-cliffs/fleet-after.png) gameplay capture sheets; the live mast warning is visible over the Burning Deck. The six encounter captures were taken in dev with the existing verification bridge, not six manual production clears.
- Standalone still not release-ready. Next: realistic treatment of the remaining cast and actions. The deck images themselves are static; parallax and seamless travel remain open. No push or deployment.

### 2026-12-10 — Issue #1: replace the Prow walk placeholder with video frames

- Continued from clean `b67d1a9`; no matching GitHub PR. Grok Imagine Video 1.5 returned the first walk request using the immutable Guan Yu master derivative. Original `guan-yu-walk-grok-1.mp4` hash `8db5d4c3…`, 121 frames decoded locally; reviewed the alternating weight shifts, full prop silhouette, and matching phase at frames 25 and 57. Pack uses frames 25–55 in order (16 sampled keys), shared scale and pivot, and a 36-tick loop. No simulation or original Dynasty Wars source changes. All six asset files regenerated byte-identically.
- Typecheck, lint, focused Vitest **17/17**, legacy `vision` **5/5**, legacy `prodbuild` **18/18** and standalone production build passed. Chromium dev and production **7 passed / 1 intentional skip**: with real keyboard input, observed advancing walk atlas cells in both facings and release back to guard. Decoded the gameplay capture; inspected both production walk stills and the preceding build’s approach contact sheet. Details and immutable source IDs: [realism pilot](docs/RED_CLIFFS_REALISM_PILOT.md#review).
- Scope is the verified first walk integrated on the Prow, not full-game art acceptance. Foot-placement polish and edge clearance remain open. Next: more Guan Yu combat and reactions, enemy/boss animation, and five later deck backgrounds. No push, PR or deployment under repository boundaries.

### 2026-12-10 — Issue #1 realistic-art redo: video-derived Prow pilot integrated

- Owner subscription fix verified through actual Grok outputs: immutable Guan Yu master, original Prow and Sword Soldier art, and two locally downloaded, decoded reference-driven clips. Muse returned a usage-limit message and no confirmed video; quota read showed 100% used. Did not retry Muse. The first Grok clip’s blade is cut off from frame 38; the second visually releases the front grip. Used only the clean opening span of clip one (through frame 37) with reversed recovery. See [source hashes, process, and limitations](docs/RED_CLIFFS_REALISM_PILOT.md).
- New art is on the default title and Prow, with the video-derived jab synchronized to the unchanged active tick. The later decks and non-jab actions are not a completed redo. No new simulation, gameplay balance, or production-provider dependencies. Locomotion still needs a proper footfall cycle.
- `npm run typecheck`, `npm run lint`, focused Vitest **16/16**, and standalone build passed. Final Chromium matrix **5 passed / 1 intentional skip** (development-only route driver), including real keyboard first contact and local WebP loads on dev and production. Inspected final before/after production first-contact and title screenshots and verified the gameplay recording decodes. Evidence under ignored `artifacts/red-cliffs/`; all four derived asset files regenerated byte-identically. Fixed a timing-flaky browser check by synchronizing to the actual intro-to-combat transition.
- Legacy `npm run vision` **5/5** after the first run failed when the Windows watcher hit a locked temporary file; process-local polling on stable source passed without changing test assertions. `npm run prodbuild` **18/18**; standalone build rebuilt afterward. Next: replace provisional walk/other actions and finish the remaining fleet and cast; the realistic release is not yet complete.

### 2026-12-10 — Issue #1 realistic-art redo: waiting for subscription access or source media

- The owner requested a complete redo with realistic visuals using the existing Grok or Muse subscription. Reserved one Guan Yu still attempt and tried Grok Build 1.0.92’s native `/imagine` route. It exited 1 with HTTP 401 (`auth_kind=none`, `no auth context`) before any image output. No paid API fallback or authenticated browser session was used; no image quota consumption was verified. The still prompt and sanitized attempt record are in ignored `artifacts/red-cliffs/realism-pilot/`.
- Muse Code 1.4.25 successfully reached Meta `muse-wonder-full-1.0-contributor` for capability discovery. The native preset reported `NO_NATIVE_VIDEO_TOOL`, and `muse mcp list` showed no configured media connector. This verifies a coding turn, not a Muse Video generation. No video requested or produced.
- Captured the unchanged `f665337` production baseline in ignored `artifacts/red-cliffs/realism-baseline/` (Playwright production: 2 passed, 1 intended skip). Inspected the first-hit still; the original stylized rig and deck remain visible and do not satisfy the realistic-art gate. No runtime code or assets changed, and there is no after capture. The pending owner action is to authenticate the Grok desktop CLI or supply a realistic reference and its original Muse motion clip. Next: verify and lock the reference, decode real motion, then accept the first action in the browser before extending the art pass.

### 2026-12-10 — Issue #1 standalone Red Cliffs Ablaze (first implementation; release gate open)

- Owner request supersedes queue selection; old Dynasty Wars entry point/assets and loop/deploy policy remain unchanged. New Vite/Phaser app in [src/red-cliffs](src/red-cliffs) with a fixed 60 Hz simulation, six locked deck encounters (40 authored opponents including potential reinforcements), three boss phases, continue rollback, Arcade/Remix, results, local records, and original provisional canvas rig/art and synthesized audio. Build/play instructions and media inventory: [Red Cliffs handoff](docs/RED_CLIFFS_ABLAZE.md).
- `npm run red-cliffs:browser`: **5 passed / 1 intentionally skipped**, Chromium at 1280×800 and 1024×768; skip is the development-only driver against production. Real keyboard reaches first hit, pause/restart and mute; accelerated ordinary inputs beat Arcade, exercise defeat/continue rollback and retry. Dev verify bridge absent in production. Reviewed production first-hit and development defeat/results stills plus a contact sheet from the 8.16 s Playwright WebM (204 decoded frames, FFmpeg 9.0.2). Evidence in ignored `artifacts/red-cliffs/`; this is gameplay capture, not a video-derived action source or native-speed art approval. Early browser attempts uncovered Vite file-watcher/live-edit interference and a wall-clock approach race; stable-source rerun passed with a HUD-clock wait.
- Typecheck and lint passed. Focused Vitest **15/15**; input-driven Arcade 163 s (2 continues, 6,676 points); Remix 123: 164 s (1 continue, Line Breaker); Remix 456: 183 s (2 continues, Line Breaker). These are input-driven times, not six-minute acceptance. Legacy regression gates: `npm run vision` **5/5** after avoiding live writes during server execution; `npm run prodbuild` **18/18**. Full repository units **788 passed / 12 failed / 7 skipped**: unchanged legacy tests depend on absent ignored Xiahou Dun art files and byte-sensitive Windows CRLF checkout. Xu Chu's expected manifest SHA returns after in-memory LF normalization; no source/fixture changes or tests weakened.
- Not a release candidate: requested Muse-Wonder lead was not the active route and authorized image/reference/I2V tools were unavailable in this worker; no generation was attempted. Next: obtain an approved reference and authorized I2V capability or local source clip, validate and integrate the first video-derived Guan Yu action, then conduct human art/controls/pacing acceptance. No push/deploy.
