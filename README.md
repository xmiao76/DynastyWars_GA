# Red Cliffs Ablaze · 赤壁烽火

Single-player browser beat ’em up. You are **Guan Yu / 關羽**, fighting with a guandao across the burning, chained fleet at **Red Cliffs / 赤壁** — from the prow to a duel with **Yu Jin / 于禁** on the command deck.

Original procedural art + synthesized music/SFX. No AI provider, keys, login, backend, or paid service at runtime.

## Play

- **Arcade (fixed):** Title → `Enter` → Ready → `Enter` to embark. Six encounters, ~6 min on a clean run.
- **Remix (seeded):** Title → `X`, or from victory results `[X] Play Remix`. Decks 2–5 swap variants by seed; results offers **Retry This Seed** / **New Seed**.
- **Controls:** WASD/arrows move · `J` attack (buffered 4-hit chain) · `K` jump (`J` air chop/slash) · `J+K` Dragon Cleave 青龍斬 (short invuln; costs 4 HP only on hit, min 1 HP) · double-tap ←/→ dash (dash+`J` knockdown) · walk into a vulnerable soldier + `J`/dir+`J` grab, neutral `J` pummel ×3, dir+`J` throw (thrown body hits others) · walk over food to heal · `Enter` confirm · `P`/`Esc` pause · `M` mute. Input clears on focus loss.
- **Medals:** Line Breaker (one throw hits 2 others) · Deck Tactician (one barrel defeats 2) · Steady Nerve (no damage in the Yu Jin fight).
- **Defeat:** Continue restores the encounter checkpoint with fresh life and rolls back provisional score/medals (no farming); Retry restarts the run; Title quits. Pause/restart work without reload.

## Develop

```sh
npm install
npm run dev        # Vite + Phaser, http://localhost:5173
npm run typecheck  # tsc --noEmit
npm test           # vitest (tick, chord, thresholds, seeds, rollback, ranks)
npm run build      # typecheck + production bundle → dist/
npm run preview    # serve dist/ over local HTTP
```

`window.__rca.scene` is exposed for automation (keyboard-playable test scene).

## Deploy (owner-operated, manual Cloudflare Pages)

1. `npm run build` → `dist/` (relative asset paths, no secrets in bundle).
2. In Cloudflare Pages: Create project → Upload `dist/` (or `wrangler pages deploy dist/`).
3. No build command / env vars needed. Leave production config to the owner.

## Provenance & gaps

- All gameplay art is drawn at runtime by `src/game/Art.ts` (illustrated 2D skeletal fallback per spec §3: fixed side camera, shared ground origin, constant PPU, warm fire light, preserved weapon lengths, detail pass with folds/rivets/beard strands/lane guides/flash/dust).
- Title/Ready key illustration `public/assets/guanyu-keyart.png` (AI-generated this session, same color locks as the master) with master fallback; boot never blocks on optional art.
- Music/SFX are synthesized in `src/game/Audio.ts` (original, no licensed files).
- Media pipeline status: `npm run shots` writes `dev/records/capability-inventory.md`. Two text-to-video pilots decoded locally (`dev/art-sources/guanyu-slash-pilot.mp4`, `guanyu-slash-v2.mp4`); image-to-video takes a start frame only (no end-frame control), so no master-sourced atlas frames yet — see `dev/records/VIDEO_PENDING.md` and `dev/art-sources/master-brief.md`. This is the one known gap against the visual milestone; simulation, encounters, and playthrough evidence are tracked separately.
- Verification: `npm test`, `npm run build`, play `dist/` via `npm run preview` at two desktop sizes; see `dev/records/verification.md`.

## Layout

- `src/simulation/` — tick/hit/chord/phase/score/seed/storage (pure, tested)
- `src/data/encounters.ts` — fixed Arcade + Remix variants (data-only tuning)
- `src/game/Art.ts|Audio.ts|Input.ts|Fighter.ts` — presentation + fighters
- `src/scenes/` — Boot/Title/Ready/Game (fixed 60 Hz sim, camera locks, hazards, boss, HUD, pause/results)
- `scripts/`, `dev/`, `tests/` — pipeline + records + automated checks
