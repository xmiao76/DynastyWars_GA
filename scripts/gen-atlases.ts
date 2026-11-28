import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('dev/art-sources', { recursive: true });
writeFileSync('dev/art-sources/README.md', '# Editable art sources\nProcedural rig: src/game/Art.ts.\n');
writeFileSync('dev/records/VIDEO_PENDING.md', '# Video pending\nSee master-brief.\n');
console.log('art sources ok');

