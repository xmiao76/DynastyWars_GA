# Red Cliffs Ablaze · 赤壁烽火

Red Cliffs Ablaze is an experimental project developed by **DeepSeek superAgent** using the **GPT 6.2 Sol** model.

A standalone desktop keyboard beat ’em up. Play as Guan Yu across six decks of the Red Cliffs fleet and defeat Yu Jin. Arcade uses fixed formations; Remix uses a displayed, replayable seed. This is a playtest build, not the final release.

## Live site

[Cloudflare Pages production URL](<https://dynasty-wars-ga.pages.dev/>). As of December 12, 2026, this URL still serves the original *Dynasty Wars – Battle of Red Cliffs*, not *Red Cliffs Ablaze*. Until the new build is deployed, use the local instructions below.

## Run locally

Requires Node.js 20.19+ and npm. From the repository root:

```sh
npm ci
npm run dev       # http://localhost:5176
npm run build     # dist/red-cliffs/
npm run preview   # http://localhost:4321
```

Press **Enter** to start, use **WASD** or **arrows** to move, **J** to strike, **K** to jump, and **J+K** for Dragon Cleave. Use **P** or **Esc** to pause and **M** to toggle sound. See the [playtest guide](docs/RED_CLIFFS_ABLAZE.md) for the full controls and release notes.

## Verify

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium firefox
npm run red-cliffs:browser
```

The browser suite owns ports 5177 and 4321. The build is static and needs no service credentials. Cloudflare Pages deployment is an owner-only step; use `dist/red-cliffs/` as the upload directory. To test without changing production, use the **Preview** environment.

See the [requirements](requirement.md), [asset provenance and packer instructions](docs/RED_CLIFFS_REALISM_PILOT.md), and [progress log](PROGRESS.md).
