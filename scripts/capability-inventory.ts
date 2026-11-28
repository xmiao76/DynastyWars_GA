import { writeFileSync, mkdirSync } from 'node:fs';
/** Capability inventory per §2.3: what was actually tested. */
const report = `# Media capability inventory — ${new Date().toISOString().slice(0, 10)} (actual runs)
| Tool | Tested here | Result |
| --- | --- | --- |
| image_generate, provider gpt (gpt-image, 1024x1024) | YES — dev/art-sources/guanyu-master.png (side-view Guan Yu, full body + guandao, ground line, plain backdrop) | success, locked as master ref; shown on Title/Ready |
| image_generate, provider gpt (gpt-image, 1024x1024) | YES — dev/art-sources/guanyu-keyart.png → public/assets/guanyu-keyart.png (Title/Ready key illustration, same color locks) | success, optional art with master fallback |
| video_generate, provider grok (grok-imagine-video-1.5, 3s 480p) | YES text-to-video — dev/art-sources/guanyu-slash-pilot.mp4 (locked-camera slash in place) | decoded locally; drift/bend noted in motion-pilot.md, not atlas-sliced |
| video_generate, provider grok (grok-imagine-video-1.5, 3s 480p) | YES text-to-video — dev/art-sources/guanyu-slash-v2.mp4 (second locked-camera slash, this session) | decoded locally; same verdict, pipeline proof only |
| video_generate image-to-video (image_url = start frame) | READY, not yet run from master — tool accepts one start-frame image only | no end-frame parameter exists, so true start/end control is unavailable |
| CanvasTexture rig fallback (spec §3) | YES — src/game/Art.ts draws all fighters/props/decks with shared origin + PPU (detail pass 2026-11-27) | working, ships in bundle |
| WebAudio synth | YES — src/game/Audio.ts SFX + stage/boss music, gesture unlock | working |
| Browser play | YES — preview + window.__rca probe | working (see verification.md) |
Precise gap: image and video models ARE accessible from this session; what is missing is (a) end-frame control (tool has no such parameter) and (b) atlas slicing of a master-sourced clip into contact frames.
`;
mkdirSync('dev/records', { recursive: true });
writeFileSync('dev/records/capability-inventory.md', report);
console.log(report);
