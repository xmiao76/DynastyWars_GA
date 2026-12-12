# Red Cliffs Ablaze · Realistic prow pilot

The title and all six fleet decks use realistic environment plates. Guan Yu's guard, walk, opening slash, and neutral jump share the same character reference. All five enemy roles have distinct base art. The Sword Soldier has a textured sweep fallback. Guan Yu no longer switches to the old illustrated figure: moves without dedicated footage use transformed poses from the realistic assets. These are presentation fallbacks, not unique authored motion for every move; this is not the full visual redo of issue #1.

## Source media and decisions

Sources are retained locally, outside the static bundle, under `artifacts/red-cliffs/realism-pilot/`. The master is immutable. SHA-256 values identify the exact local source files.

| Source | Provider and result | SHA-256 |
| --- | --- | --- |
| `guan-yu-master.jpg` | Grok subscription still on a blue screen; 1248×832. Natural facial proportions, two hands on the shaft, and the whole guandao in frame. | `b84b1336f64367bfc0217ad8507d8e09d9275a985496bf78fc4166483de031f1` |
| `grok-ref-416.webp` | Deterministic 416×277 derivative of the master, resized with Pillow Lanczos, WebP quality 37. Supplied as the exact first-frame and identity reference. | `0048f9168311279ea408dc81f95e45d71789ae666d7cc7c6c2de362f8ef0f529` |
| `guan-yu-jab-grok.mp4` | Grok Imagine Video 1.5 subscription, requested 4 s at 480p, 3:2; decoded 97 frames (672×448 at 24 fps, 4.04 s). The source is usable only through frame 37: later extension cuts the blade at the edge and does not return cleanly to guard. | `41f48d9d294e3ae40f88ee247db062fe837a29382f9324c65eb41b47fdbc3fba` |
| `grok-ref-312.webp` | Walk reference: same master, 312×208, Pillow Lanczos and WebP quality 24. | `e88fb15ea82a8839c948ba41d1efdb7c583d471e362ad45d43c1a0c0af301fe9` |
| `guan-yu-walk-grok-1.mp4` | Grok Imagine Video 1.5 subscription, first walk attempt, 5 s requested at 480p, 3:2. 121 locally decoded frames at 672×448 and 24 fps. One complete alternating cycle selected. | `8db5d4c3ba97d7a2cc90a3e0e60e421d11f1355f7533af70405edfed195b3fbc` |
| `guan-yu-jab-grok-padded.mp4` | Same provider; about 5 s with additional framing margin, 121 decoded frames. Rejected as an attack source: the front hand clearly releases during extension. | `820dbb5b25c85e67a1c3e1014b7b0cbcb813b579bc828708a3227993d1e1a931` |
| `prow-master.jpg` | Grok subscription still, 1248×832. Broadside night fleet, burning ships behind the rail, unobstructed lower deck. | `426b4b01c64f73a12248984afd97e0233bf47690ee679aefbb36579171492cfb` |
| `soldier-master.jpg` | Grok subscription still, 1248×832. Full-body sword infantry neutral pose on blue. A single still, not a video animation. | `eedadfd31f395b483d86696d331661d0d98de300fde5f69a841753cbd94c0290` |

Stills were requested as Grok Imagine Image 2.0 via the subscription tool; no independent model ID was returned for individual stills. The Muse jab job `muse-mxhgz2fp-95ekwz` did not produce a confirmed video: the site reported its usage limit, and the passive quota check reported 100%. It was not resubmitted. This action used two returned Grok clips, within the three-attempt limit with the inconclusive Muse submission counted conservatively. Nothing in the game calls a provider or uses source audio.

### Prompt intent and key requirements

- **Master:** Guan Yu as a realistic late-Han adult facing screen right. Warm ruddy face, long black beard, jade layered fabric over dark bronze lamellar, two-handed complete crescent guandao, stationary profile/three-quarter camera, broad amber key, solid blue background.
- **Reference-driven jab:** Four-second locked studio shot, match the input for identity/scale, shoulders and boots remain in place, move the polearm forward with both hands then settle into the same ready pose. Both ends visible, no targets, no camera or lighting change, blue screen for separation. The second brief explicitly added side padding and insisted on preserving both grips.
- **Prow / soldier:** A low rail and dark timber lane, warm distant fleet fire and dark river; one common charcoal-and-oxblood armored infantryman, neutral side stance and unobstructed blue matte.

### Fleet plates

Five additional 1248×832 stills were returned by the Grok subscription tool, one per remaining deck. The locked encounter coordinates did not change: each plate's back edge is mapped to a screen row just behind the existing lane. Live arrows, flames and mast warnings are still drawn by the game.

| Source | Art direction | SHA-256 |
| --- | --- | --- |
| `gangplank-master.jpg` | Cool moonlight, linked hulls, clear narrow bridge lane. | `c9a6257997006c1be5ae3048788090c4287259ded3bf64edfb50659f34d28b7c` |
| `archer-deck-master.jpg` | Three hanging banners and bronze lanterns. | `735bd296343314a0dcbb7a8024c353dd9b0f9ede2373f3c1340bdad377c7a9bd` |
| `burning-deck-master.jpg` | Bright neighboring ship fires behind the rail, unobstructed foreground for live hazards. | `bfac87efb41f7cc76f0752518d6b63e489a862ba57adc8c03882f00a95775135` |
| `foredeck-master.jpg` | Lacquered balustrade, wide blue sail and signal lanterns. | `c0ac74fb60c4945f2d07db0c7ce0a5bdd597dce823f017ae9a85c91d0521e9ea` |
| `command-deck-master.jpg` | Raised command pavilion beyond the chain rail, crimson flag and a clear duel floor. | `919891b3482afa0c4fab2fb2685da02777296feef7322811860beb273144077a` |

### Enemy reference silhouettes

Two Grok subscription requests produced the remaining four enemy references, two fully separated figures per blue-screen sheet. The pack checks each crop for transparent edge clearance before writing it. The archer and Yu Jin on the original sheets face left, so those crops are flipped to the same canonical right-facing orientation as the other figures. The game mirrors the result as needed.

| Source | Roles | SHA-256 |
| --- | --- | --- |
| `spear-archer-master.jpg` | Slate lamellar spearman and russet bowman with quiver. | `99ac346947c8c5bd81e9f514645e0edadd93ec9fe575de5af52358eefe5b7d25` |
| `brute-yu-jin-master.jpg` | Heavy infantry in broad iron shoulder plates and Yu Jin with crested helmet and crimson cloak. | `0227bc75b53cbedb0f6c5fac75f6d0714a7f05ff39daf20a045a35373cf043ff` |

Distinct neutral portraits replace the stylized enemy bodies on every deck. The four regular enemy roles have dedicated signature attacks below. All four regular enemy roles and Yu Jin have video-derived walk cycles. Compare the [actual game captures](../artifacts/red-cliffs/cast-comparison.png) before and after on the same fleet backgrounds.

### Sword Soldier walk

Grok Imagine Video 1.5 produced a four-second take from `grok-soldier-reference.webp` with the actor facing right and walking in place. FFmpeg decoded 97 frames at 672×448 and 24 fps. Fourteen alternate keys from frames 29–55 cover one stride cycle; frame 57 was the closest repeat near the expected seam by lower-body silhouette comparison, and is not stored twice. The pack preserves the common boot line and scale; the game cycles the keys over 36 movement ticks and exits to the assault pose when the soldier commits. Ground travel and attack reach are unchanged. Source: `soldier-walk-grok-1.mp4`, SHA-256 `ec2d5e58f189c3cf76c5d0c1ea396fca0f0e7e5638d8dc8c5203da23fc568f62`.

### Sword Soldier sweep

Two reference-driven Grok clips were downloaded and fully decoded at 97 frames each. Both were rejected: the first changed blade length and generated overlapping blades near the sweep; the second introduced a second blade. The input was `grok-soldier-reference.webp` (`6f8779dc70f1ce4f8348de93841c5783e6d721a19a894d542dcf4750f262d5cb`), derived from the immutable Sword Soldier still. The first brief requested a compact sweep with a fixed grip and matching start/end guard. The second explicitly kept the free hand down and requested a small single-blade arc without trails.

| Rejected source | SHA-256 |
| --- | --- |
| `soldier-sweep-grok-1.mp4` | `3efccd4c64ce4ecb85809054e10bb4c56bc26c0c5f7f8e67363706a983d381bf` |
| `soldier-sweep-grok-2.mp4` | `18b87690248b6c46c56fbc0058b16b906564d5c1eabd50ac21b5969487862ee9` |

The replacement uses a masked shoulder/arm/prop layer from the original still, rotated around one registered shoulder into eight textured poses. The blade remains one piece, and the feet and identity do not move. The first active tick selects the contact pose; later ticks move into follow-through and recovery. The original simulation is unchanged. This is a limited textured fallback, **not** recovered video motion.

### Spearman walk

Grok Imagine Video 1.5 returned a four-second, 480p take using `spearman-thrust-grok-ref.webp`. The prompt requested a fixed camera, steady in-place walk and the same right-facing silhouette and pole. FFmpeg decoded 97 frames at 736×400 and 24 fps. Fourteen keys from frames 42–81 use a sampled waist center and boot line, with one common scale. Frame 83 matches the registered lower-body silhouette of frame 42 more closely than neighboring frames and is omitted at the seam. The renderer plays one loop over 42 movement ticks, then yields to the existing thrust. Source: `spearman-walk-grok.mp4`, SHA-256 `5bf22af04ed21c0429678f5083d3d09dd73f0cb839132a44847b6273ef4089db`.

### Spearman thrust

The Muse run `muse-mxigh3y0-b6runn` timed out without a retrievable result and was not resubmitted. Grok Imagine Video 1.5 returned a four-second 480p reference-driven clip; FFmpeg decoded 97 frames at 736×400. The padded input came from the immutable Spearman master. The brief requested a fixed camera, one level lunge and return to guard, with both spear ends visible. The central blue patch keys away with the surrounding background. Frames 31–33 were excluded because the weapon overshot the frame or left a second tip artifact. The atlas uses twelve uncut keys, compensating for camera drift to keep the ground anchor; full extension starts on the existing 36th attack tick and the selected recovery keys use actual later frames. The clip is not a replacement for locomotion or hit reactions.

| Source | SHA-256 |
| --- | --- |
| `spearman-thrust-grok-ref.webp` | `cd85bb9704c5a73f7199cab9a4c6adbf40b9f7f50092226b54ec62b1d0dddf93` |
| `spearman-thrust-grok.mp4` | `690cf436b3c94ef13fc4b54d13bc6c51940f2c6c0288e7a1a6eddaab24072069` |

### Archer walk and retreat

Grok Imagine Video 1.5 returned a four-second, 480p walk from `archer-walk-padded.webp` (`9890b907f9861ba396d3c366af3ebc7d8a3690520d8865ef9318143d3d2c5f06`), a padded derivative of the shot reference. The initial upload using the old reference was rejected before generation. FFmpeg decoded 97 frames at 736×400 and 24 fps. Sixteen keys from frames 30–60 use a common scale and a registered waist and boot line. Frame 61 was the closest lower-body match to frame 30 near the loop seam and is not stored twice. The renderer reverses the same keys on retreat without reversing the Archer’s aim; this is not separately authored backward footage. The existing shot atlas takes over at windup. Source: `archer-walk-grok.mp4`, SHA-256 `c177581052901154a1204a4945dc72bead29b7d924b30ff19be3844a4bee4dc1`. [Matched Archer Deck captures](../artifacts/red-cliffs/archer-walk-comparison.png).

### Archer shot

Three Grok Imagine Video 1.5 takes decoded to 97 frames at 736×400. The first cropped the raised bow; the second cropped the bow and replaced the realistic costume with a cartoon. The third preserved the photographic style but cropped the lead boot during the shot. The atlas keeps only frames with full bow clearance and replaces the cropped boot area with the intact, planted boots from frame 5, blending at the ankles. It holds the drawn pose through the end of startup and releases at the existing arrow spawn tick. The projectile render starts at bow height; its simulation lane and damage are unchanged.

| Source | SHA-256 |
| --- | --- |
| `archer-shot-grok.mp4` (rejected) | `11a4e800dcadc7522531bc8f69ff2df2be71f474fabf67d0a845df2c6e25619c` |
| `archer-shot-grok-2.mp4` (rejected) | `caaee710e9e72b80f38e644f54d97048c291bc3305924e444f49a22fb54636d7` |
| `archer-shot-film-ref.webp` | `42a9d8ca8e9c1dd5d9fe629d916e69aba87b1bdfb6dc516f28f86abd6d0068d1` |
| `archer-shot-grok-3.mp4` (selected keys) | `4178dbcd537ef5fc06b3bd677e7c28b4dc0d359d506e74495e91673d2cc3fa30` |

The accepted brief asked for a locked wide shot, a compact bow, and raise, aim, release and lowering against solid blue. [Matched Archer Deck captures](../artifacts/red-cliffs/archer-comparison.png).

### Brute walk

Grok Imagine Video 1.5 returned a four-second, 480p walk from `brute-walk-padded.webp` (SHA-256 `72b468b41d0c91fde576b0f29a8499eb4bee3c5315e70dd07b278acbb1f56888`), a padded derivative of the Brute reference. FFmpeg decoded 97 frames at 736×400 and 24 fps. Fourteen keys from frames 33–59 use a registered waist center and boot line; frame 60 was the closest registered lower-body match to frame 33 near the seam. The renderer runs the cycle over 58 movement ticks and yields to the existing crush windup. Source: `brute-walk-grok.mp4`, SHA-256 `487cb457dcb570c0aa3ce680e39bc5e83e650bcf3c895c8933ba414284814a32`.

### Brute crush

The replacement Muse account accepted a four-second render request, but the tool did not return a confirmed file (`muse-mxihpx61-9glm0p`). The request was not repeated. Grok Imagine Video 1.5 delivered a separate take that decoded to 97 frames at 736×400. Its brief asked for a wide fixed view, matching armor and a single overhead windup into a low swing. The pack registers sixteen keys to the deck, excludes the closest-to-edge swing pose, and shortens the visibly enlarged blade on five extension/recovery keys at the guard. The hand and ring pommel stay in place. Pose selection follows the existing windup, active window, and recovery; it does not alter armor, damage, or knockback. The final clip pose is a low guard, not an identical return to the original still. [Matched Burning Deck captures](../artifacts/red-cliffs/brute-comparison.png).

| Source | SHA-256 |
| --- | --- |
| `brute-crush-grok-ref.webp` | `7cac01e0bf490eb4fa8ea514398f29f8ba8615d3217c28a845fe1a5d89237bb3` |
| `brute-crush-grok.mp4` | `c4f411cc25449aed55cda0aecbb422a4cfe7138ef7c187eb9d6eb70766f006c8` |

### Yu Jin walk

Grok Imagine Video 1.5 returned a four-second, 480p walk from `yu-jin-walk-padded.webp` (SHA-256 `05a3315f15af4ebed52279f92f921a578e858d652df641b9968e886e063777a1`), a padded derivative of the charge reference. FFmpeg decoded 97 frames at 736×400 and 24 fps. Thirteen registered keys from frames 40–64 retain two alternating steps and the red cape swing. Frame 65 had the closest registered lower-body mask to frame 40 near the seam and was omitted. The walk loops over 38 movement ticks and yields to both the committed attack and the reinforcement flag. Source: `yu-jin-walk-grok.mp4`, SHA-256 `64d6e24e726a7881fd0b161c28ba8dd13a3e3ae4ab62ed000e3ed3ea4c28cd20`. [Matched Command Deck captures](../artifacts/red-cliffs/boss-walk-comparison.png). The extraction script grades the walk’s brighter bronze and crimson toward the guard and charge palettes without touching the alpha, crop, or frame schedule. [Matched grading captures](../artifacts/red-cliffs/boss-grade-comparison.png) show the change on both facings; grading does not remove source differences in the armor silhouette or prop.

### Yu Jin lane charge

Grok Imagine Video 1.5 returned a four-second clip, decoded into 97 frames at 736×400. The brief requested two sabre sweeps, but the take produced one extended pose and cape motion instead of a convincing reverse sweep. The game uses it for the lane charge only. The atlas selects twelve keys, shortens the extended blade at its guard, and repairs the clipped boot with the intact stance from frame 16. The existing simulation drives translation, facing reversal and the longer second recovery. [Matched Command Deck captures](../artifacts/red-cliffs/charge-comparison.png).

| Source | SHA-256 |
| --- | --- |
| `yu-jin-sabre-grok-ref.webp` | `432c1fcdf0ef58c287f1be40d4a0365a551afa7d7051d0973aff07dc02c93b86` |
| `yu-jin-sabre-grok.mp4` | `03c7b54ef9ce15cbb5879dfa54cc7ccbec593601200dd3fae22f5dab4ab1c31e` |

### Guan Yu grapple

Grok edited the immutable Guan Yu reference into a one-handed reach still (`guan-yu-reach-master.jpg`, SHA-256 `543dfbbc49e090cbe42b116835657d417eeaf12af6fad2a474c0297998627dd6`). The prompt preserved his costume, scale, light, blue screen and full prop. The shipping crop registers the hand and stance origin; the renderer aligns the hand to the held body's collar, mirrors both facings, and uses a short release pose before returning to the video-derived guard. The original throw still sets the victim's lift and velocity on the release tick; the only extra action field selects art. The pummel now displaces the palm and the victim’s upper body together while keeping both ground positions fixed. At release, the victim faces back into the grip, rotates around the hips during flight and settles into a matching knockdown. Both fighters still use transformed realistic cutouts rather than a dedicated paired clip or skeletal rig. In the development browser, ordinary movement enters the hold on either side of Guan Yu; the check verifies 13-HP pummel damage, unchanged throw lift and velocity, the rendered victim rotation, landing, and the hero’s return to guard. See the [paired grapple comparison](../artifacts/red-cliffs/paired-grapple-comparison.png).

### Guan Yu neutral jump

Grok Imagine Video 1.5 generated two four-second takes at 480p, 3:2; both decoded to 97 frames (672×448, 24 fps). The first uses `grok-ref-312.webp` and cuts off the head and weapon near the apex, so it is not shipped. The second uses the same immutable master reduced to 200×133 and pasted at (56, 68) on a 312×208 blue WebP (quality 20). The padded brief requested a low hop in place, a fixed camera and an unchanged two-handed grip and prop. No third attempt was needed.

| Source | SHA-256 |
| --- | --- |
| `guan-yu-jump-grok-1.mp4` (rejected) | `4ada798f6b0fabd7c2e0dfef2a26592301686d9ed2a5d095fcca3761f04fabbe` |
| `grok-jump-padded.webp` | `ed494e1ca5aa215ce9ea042a4d8c0b064eb979f0d8ba2d847dee564cb04811d2` |
| `guan-yu-jump-grok-2.mp4` | `21af5d17222176ac4bb22d39f687cbcc7901b9c73b5b60c892764f7ce8bb5bb8` |

The atlas uses frames 31, 34, 36, 38, 40, 42, 44, 46, 48, 52, 55 and 61. Each has a marked stance center and lowest boot, with one shared scale. This removes the clip's translation so game height is applied only once. Simulation jump velocity selects rise/fall poses; a nine-tick visual settle starts on landing and yields to movement or action. The pacing review shortened flight from about 41 to 35 ticks while keeping similar peak height. This covers the **neutral jump only**, not airborne attacks. The weapon and head stay in the chosen frames; the padded take produces a softer image than the grounded guard.

### Fleet props

The Grok subscription returned the crate, marked oil cask, steamed bun and roast chicken on one 1248×832 blue-screen sheet (`props-master.jpg`, SHA-256 `e0c736c2397ae18c5ee504bc2f738af3fb484fb011ffe6b0537b3ad9eee97cd1`). The pack checks the four silhouettes for edge clearance and registers each sprite at the deck-contact point in `fleet-props.webp`. The same art renders during combat and deck crossings. Pickup glows, positions and gameplay behavior are unchanged. [Matched application captures](../artifacts/red-cliffs/props-comparison.png).

### Guan Yu heavy finisher

Grok Imagine Video 1.5 generated one four-second 480p, 3:2 take from `grok-jump-padded.webp`, a padded derivative of the immutable master. The brief called for one prop raise, a single downward flourish, and return, with no target and a fixed blue-screen camera. FFmpeg decoded 97 frames at 672×448 and 24 fps. The pack admits fifteen ordered keys with a fixed stance origin, matching the neutral jump scale. Frame 50 supplies first contact on the existing 12th attack tick. The source starts raising the blade again after frame 88, so that tail is excluded and the game returns to the regular guard. Source: `guan-yu-heavy-grok-1.mp4`, SHA-256 `0aeb861914cc2da8f27ddcea09596c5801616068b3c169acf662666acdfc7581`.

### Guan Yu opening slash (replacement)

The session image-generation tool returned one 1536×1024 reference-based sprite sheet, saved locally as `guan-yu-opening-master.png` (SHA-256 `9bf2adf00c182388ffe78d2a59741cf272f8182873446b7d61be52b5170a758c`). The reference was `grok-ref-padded.webp` (SHA-256 `4440eac9c08badcaf6bd988bf642bd318c3dc30e37b28720230244c42a3428d8`). The brief requested one consistent actor and prop on blue: guard, high anticipation, waist-height cut, low follow-through, settling, return to guard. The packer checks cell clearance, keys and despills the blue, and registers all six frames to the same origin. These are generated still poses, not decoded video. The original jab footage now supplies the familiar guard only. [Matched Prow phases in both facings](../artifacts/red-cliffs/opening-slash-comparison.png).

### Guan Yu rising slash

Muse shot brief (summary): start at the attached right-facing Guan Yu guard; lower the crescent prop toward the front foot, make one upward flourish, and settle back into guard. Preserve both grips, the ground line and full prop clearance in a locked full-body shot on flat chroma blue. No target, contact, effects, or writing.

The 16:9 Muse request used `guan-yu-slash-padded.webp` as its first-frame reference and asked for four seconds. The tool timed out after submission (`muse-mxk6u729-d47p8a`); the Grok fallback returned a spending-limit error. No new clip was confirmed or used. The shipped candidate instead decodes the upward part of the existing, hash-verified heavy-finisher take (see above), with the same 456×436 cell, scale, and ground origin. The source frames and their in-game use are listed below.

### Yu Jin’s reinforcement pennant

The Grok image subscription supplied a rope-bound crimson pennant on blue (`signal-flag-master.jpg`, SHA-256 `e18ca0a3da8cf64aa96222b2c7738fcef1e339d4a2211e94c528d843f7829452`). The pack keys the prop separately and masks the sabre out of an existing raised-arm pose. The renderer pivots the pole at the gauntlet for up to 38 simulation ticks after the existing reinforcement trigger. Attack poses take precedence. This is a staged signal gesture, not a new character video clip. [Matched Command Deck captures](../artifacts/red-cliffs/signal-comparison.png).

### Falling mast

The Grok image subscription supplied the rope-bound timber (`mast-master.jpg`, SHA-256 `ca2acff74d3f80c2bd7b0b70bb79018ffb4ee27cdd2738ca3606a446ee1ca840`). The pack checks the keyed silhouette for edge clearance and trims it into `fallen-mast.webp`. The game renders the growing shadow, accelerates and rotates the timber for the final 22 warning ticks, then depth-sorts the settling wreck with the fighters. The original impact tick, damage, and lane are unchanged. [Matched Burning Deck captures](../artifacts/red-cliffs/mast-comparison.png).

### Burning Deck fire

The five-cell `deck-fire.webp` atlas reuses a flame crop from the hash-verified `burning-deck-master.jpg`. The pack masks the crop and varies its bend across the five cells; these are textured poses from a still, not video frames. Each patch loops on the encounter clock, with a phase offset between the two patches and a soft glow on the planks. Damage, lane bounds and the mast schedule are unchanged. [Matched Burning Deck captures](../artifacts/red-cliffs/fire-comparison.png).

## Reproduce the shipping files

```sh
python scripts/prepare-red-cliffs-pilot.py artifacts/red-cliffs/realism-pilot
```

The script verifies hashes and uses FFmpeg, Pillow and NumPy for full decode, blue-difference alpha matte, edge despill and one common crop and origin. It admits source frames 20, 26, 29, 31, 33, 35, 36 and 37 (one-based, decoded presentation order). Frame 38 touches the right source edge and is not in the atlas. The original jab played those keys to the maximum **uncut** extension and reversed them for recovery; this is not a claim that the model returned to guard. The title and neutral pose still use the registered guard from this atlas, but active strikes no longer use the thrust sequence. The walk is a separate 16-key atlas using decoded source frames 25–55 on alternate frames, in chronological order. Frame 57, excluded from the loop, matches frame 25 much more closely than frame 27 does: at the shared origin, normalized soft-mask difference is 4.7% versus 17.9% for the next selected key. The loop has a 30-simulation-tick period (retimed from 36 in the pacing review); it advances with the existing movement counter and maintains one scale and pivot rather than individually fitting poses. The left-facing walk mirrors the same atlas. Foot sliding was not metrically accepted at production player speed. The processed WebPs are all that the game ships.

## Motion status

| Character / move | Current integration |
| --- | --- |
| Guan Yu guard | Registered video pose, also used on title. No separate idle loop. |
| Guan Yu walk | Sixteen extracted poses in a cycle. Foot-placement polish remains open. |
| Guan Yu neutral jump | Twelve extracted rise, fall and settle poses. Existing physics applies the trajectory; keyboard playback tested in both facings in development and production. [Before/after captures](../artifacts/red-cliffs/jump-comparison.png). |
| Guan Yu opening strike | Six generated still poses replace the old forward jab. High anticipation, waist-height contact, and the low follow-through are separate keys. The old video atlas now supplies the guard pose, not attacks. |
| Guan Yu heavy finisher | Fifteen dedicated video keys for blade raise, downswing, low contact, and the usable return. The original attack timing and damage are unchanged. |
| Guan Yu light recoil | Guard pose with a timed lean. This maintains costume and silhouette, but is not a new reaction clip. |
| Guan Yu grapple, pummel, and throw | The reach still is posed against role-specific collar coordinates for the Sword Soldier, Spearman, and Archer. Both figures use the same collar position while held or pummeled and at the instant of release. The palm then follows through independently while the victim rotates in flight. Prow captures verify the Sword Soldier in both facings; other roles and opposite-direction throws were not visually reviewed here. This is a shared contact point for existing cutouts, not a dedicated paired clip or full skeletal rig. [Matched grapple captures](../artifacts/red-cliffs/grip-anchor-comparison.png). |
| Guan Yu rising slash | Nine keys from frames 76, 79, 81, 83, 85, 87, 89, 91 and 93 of the existing heavy-finisher take. The renderer lowers the blade, plays the upward arc across the original active window, and reverses the upper part of the arc to settle. Frame 85 is the first damage tick. This is retargeted video motion, not a new take. [Matched Prow captures](../artifacts/red-cliffs/rise-comparison.png). |
| Guan Yu slash, dash, jump attacks, Dragon Cleave, knockdown, get-up and defeat | Always use realistic textures. Dash retimes the walk; strikes reuse the new opening-slash keys with move-specific transforms; falls and get-up use the guard cutout. No dedicated clips for these actions yet. [Matched browser captures](../artifacts/red-cliffs/motion-style-final-comparison.png). |
| Sword Soldier walk and attack | Fourteen extracted walk poses on a shared ground origin. The sweep uses eight textured fallback poses, tested from windup through recovery in development and production. |
| Spearman walk and thrust | Fourteen walk keys, plus twelve thrust keys for planted windup, extension and retraction. [Matched walk captures](../artifacts/red-cliffs/spear-walk-comparison.png) and [thrust captures](../artifacts/red-cliffs/spear-comparison.png). |
| Archer walk, retreat, and shot | Sixteen walk keys, played in reverse on retreat while keeping aim facing the player. The shot uses twelve keys with a planted-foot repair; raise, hold, release, and lowering share a single anchor. |
| Brute walk and crush | Fourteen grounded stride keys and sixteen attack keys for the overhead swing, low follow-through and recovery. The blade was shortened on selected attack keys to better match the reference. |
| Yu Jin charge and double charge | Twelve keyed poses for the windup, lane commit and recovery. Both passes use the same charge keys with the simulation’s facing reversal. |
| Yu Jin sabre, backhand, volley, leap and guard | Distinct windup, contact and recovery sequences assembled from registered charge-atlas poses. Bespoke clips are still owed. [Matched Command Deck captures](../artifacts/red-cliffs/boss-tells-comparison.png). |
| Yu Jin reinforcement signal | A raised-arm charge key with the sabre masked out and a separately keyed crimson pennant registered to the gauntlet. The cue never replaces a committed attack pose. |
| Yu Jin walk | Thirteen registered video keys for the stride and cape swing. Both the flag and committed attacks take precedence. |
| Delayed enemy entrances | Existing walk keys fade in and approach the authored spawn during the final 23 ticks of the entry delay. This is render-only: positions, activation, and hit eligibility use the original simulation. |
| Sword Soldier grounded recoil | Six mesh-warped keys derived from the original guard, with the boots held in place. The existing stun counter drives recoil and settling. No new video is used. [Matched Prow captures](../artifacts/red-cliffs/soldier-recoil-comparison.png). |
| Other enemy reactions | Neutral cutouts with pose transforms. Dedicated motion remains open. |
| Archer projectile | Original hand-drawn SVG with a shaded shaft, fletching and metal tip. Draws at bow height on the existing projectile lane and mirrors with its travel direction; it does not change projectile damage or timing. |
| Cast shadows | Soft floor shadows stay in each fighter’s ground lane, broaden and lighten with airborne height, and return on landing. This does not correct foot sliding. |

## Review

The before capture is the production first hit at `f665337` under `artifacts/red-cliffs/realism-baseline/`; the comparable after capture is produced by the same real-keyboard browser check under `artifacts/red-cliffs/realism-final/`. The first after review found blue matte spill and tight title weapon clearance; the final atlas removes excess blue, and the title framing leaves more right-hand margin. Development and production elect the same realistic Prow; keyboard rules, timing, hitboxes, scores and enemy AI have not changed. Tests cover the actual damage window and cyclic walk order. The production Chromium walk test observed changing atlas cells with real keyboard input in both directions, then verified that release stopped atlas drawing; inspected stills are under `artifacts/red-cliffs/walk-after/`. The previous build’s captured approach is in `artifacts/red-cliffs/walk-before-sheet.png`. Both are application captures, not mockups. The left-facing still is close to the edge; complete weapon visibility at both deck bounds was not verified. The six-deck scene comparison is in `artifacts/red-cliffs/fleet-before.png` and `artifacts/red-cliffs/fleet-after.png`, captured at 1280×800 before and after the scenery changes from the same test setup. The production keyboard smoke tests exercise the shipped boot and Prow; the development-only render check visits all six decks and captures the Burning Deck during its live mast warning. The deck plates are static within each encounter. After a clear, a 66-tick crossing pans over both plates with a feathered join; embers move at a slower rate than the deck. The scenery is not a fully layered or contiguous rendered world. See the [matched crossing captures](../artifacts/red-cliffs/travel-comparison.png). Remaining art work includes other strikes and reactions, enemy and boss coverage, consistent cast lighting, and full normal-speed human visual acceptance.
