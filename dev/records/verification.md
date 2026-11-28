# Verification report — 2026-11-27 (enhancement pass)

## Automated checks (all passing)
- `npx tsc --noEmit` → exit 0
- `npx vitest run` → 4 files, 24 tests passed:
  - belt reach/lane/height, one-hit-per-overlap, J+K chord priority, special HP floor (min 1),
    boss threshold latching (60/30 skip-safe), no-triple-repeat, jump-vs-lane,
    fixed Arcade layout, same-seed Remix determinism, seeded RNG, continue rollback,
    one-time bonuses, rank bands, full attack-data coverage,
    buffered-input survival across substeps + consume semantics,
    special-flag reset contract + flash/wake-protection contract,
    score/bonus rollback symmetry, 6/7/8/8/8+Boss budget, 2 remix variants per deck 2–5,
    remix determinism + food preservation on decks 4–5.
- `npm run build` → dist/ with relative `./assets/*` paths, no blocking console errors expected.
- Bundle secret scan: no `sk-`, `api_key`, `OPENAI`, `ANTHROPIC`, `xai` in `dist/assets/*.js` — runtime needs no AI provider/keys/backend.
- Local serve: `npm run preview -- --port 4173` → HTTP 200 on `/`.

## Fixes landed in this pass
- Dragon Cleave can no longer become free: per-special flags reset on every cast; HP cost still once-per-connect, min 1 HP, with a floating `-4 青龍` tick.
- Throw victim takes 10 HP on initiation (landing/impact credit unchanged); Line Breaker still needs one thrown body to hit two others, with bonus accounting.
- Buffered J/K (`jFresh`/`kFresh` + consume helpers) so taps survive multi-step frames; chaining, dash attacks, air attacks, and hold (direction+J throw priority over pummel) all use the buffer.
- Arrow hit test corrected to torso height (`p.y-80` vs arrow y, z < 90) — archer volleys/single shots can actually connect now.
- Fire damage single-sourced in the 0.5s hazard tick (removed the per-frame double-dip); mast timing seeded in Remix, fixed 5s in Arcade.
- AI think delays use the run RNG in Remix (reproducible initial encounters); sword windup + brute swing cues kept.
- HUD now shows last-victim name/health, run timer, medal pips + bonus total, low-HP vignette; planks cover the full belt (300–660) with hull, chains, and lane guides; hit flash + landing/dash dust; shake capped at 0.45.
- Results show score breakdown (defeats/bonuses/throws/punishes), next-rank gap, and Capped-Retry note; Continue rolls back score/kills/counted/medals/bonus/Steady-Nerve flag; Steady Nerve window resets on command-deck entry.
- Boot has progress + missing-asset message and never traps; Title/Ready prefer AI keyart with master fallback; pause panel fixed labels + M mute + run context.

## Hands-on playthrough (log on a real browser)
1. `npm run dev` → title → `Enter` (Arcade) → ready → `Enter` → prow: idle→walk→strike→idle, 4-hit chain, grab/pummel/throw, throw-through into a group, dash attack, jump attacks, Dragon Cleave, food heal.
2. Clear to command deck, beat Yu Jin (check 60% reinforcements + volley/leap, 30% double charge + guard burst), victory → Retry Arcade / Play Remix / Title.
3. Deliberately lose → Continue restores checkpoint with fresh life and rolled-back score (no farming); Retry restarts; no reload needed.
4. Remix: two visibly different layouts on decks 2–5; re-run same seed; barrel medal setup; throw-through setup; damage-free boss for Steady Nerve.
5. Two desktop sizes + mute persist + tab-switch input clear.
6. Headless: `window.__rca.scene` probe present for automation.

## Media / art
- Master: dev/art-sources/guanyu-master.png (gpt-image 1024px, side view, full body + guandao, ground line) — shown on Title/Ready.
- Keyart: dev/art-sources/guanyu-keyart.png → public/assets/guanyu-keyart.png (gpt-image 1024px, this session, same locks) — preferred on Title/Ready, master fallback, never blocks boot.
- Pilots: guanyu-slash-pilot.mp4 + guanyu-slash-v2.mp4 (grok-imagine-video 1.5, 3s 480p, locked-camera slashes) — decoded locally; drift/bend noted, not atlas-sliced.
- Ship art: procedural illustrated rig src/game/Art.ts (shared origin, constant PPU, warm fire light, preserved weapon lengths; detail pass: folds, rivets, beard strands, Wei glyphs, chains/hull/lane guides, flash/dust/warnings) per spec §3 fallback bound.
- Audio: synthesized src/game/Audio.ts, gesture unlock, `M` persists via localStorage.

## Known gaps
- No master-sourced image-to-video clip with start/end control (tool takes start frame only) and no video-derived atlas frames in the bundle.
- Headless run only so far for this pass — real-browser feel/readability pass still to log above.
- `dist/` is build output; deployment stays owner-operated (Cloudflare Pages, upload `dist/`).
