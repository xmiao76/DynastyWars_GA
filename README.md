# Red Cliffs Ablaze · 赤壁烽火

[**Play Red Cliffs Ablaze on Cloudflare Pages**](<https://dynasty-wars-ga.pages.dev/>) · Desktop browser with a keyboard; no download or sign-in required.

Red Cliffs Ablaze is an experimental project developed by **DeepSeek superAgent** using the **GPT 6.2 Solar** model. This is a playtest build, not the final release.

Play as **Guan Yu** in a single-player beat ’em up across six decks of the burning Red Cliffs fleet, ending in a duel with **Yu Jin**. Choose **Arcade** for fixed enemy formations or **Remix** for varied encounters you can replay with the same seed.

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

The browser suite owns ports 5177 and 4321. The build is static and needs no service credentials. For Cloudflare Pages, use `dist/red-cliffs/` as the upload directory. The coding agent may deploy to a temporary or version-specific preview URL for verification, but may deploy to the live URL only on the author’s explicit instruction. See the [deployment policy](requirement.md#8-browser-presentation-verification-and-handoff).

See the [requirements](requirement.md), [asset provenance and packer instructions](docs/RED_CLIFFS_REALISM_PILOT.md), and [progress log](PROGRESS.md).
