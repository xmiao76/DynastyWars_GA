"""Rebuild the local, nonshipping realism pilot atlas from reviewed media.

python scripts/prepare-red-cliffs-pilot.py artifacts/red-cliffs/realism-pilot
Requires Pillow, numpy and imageio-ffmpeg. The approved frame span ends before
any part of the blade crosses the source border. Original source files stay
outside the game tree; only derived runtime images and metadata go there.
"""
import argparse
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
FRAMES = (20, 26, 29, 31, 33, 35, 36, 37)
WALK_FRAMES = tuple(range(25, 57, 2))
# source frame, horizontal stance center, lowest boot; remove source flight
# translation so the browser applies the simulation trajectory exactly once.
JUMP_KEYS = ((31, 312, 425), (34, 312, 425), (36, 315, 423),
             (38, 316, 395), (40, 317, 375), (42, 320, 369),
             (44, 326, 377), (46, 332, 399), (48, 337, 425),
             (52, 337, 425), (55, 336, 425), (61, 332, 421))
# Decoded source frame, horizontal stance reference, and the boot ground line.
# Preserve the step-out but remove the generated camera drift during the hold.
THRUST_KEYS = ((5, 315, 362), (12, 315, 362), (17, 312, 362), (21, 307, 362),
               (25, 299, 362), (28, 306, 362), (29, 301, 364), (37, 253, 364),
               (71, 239, 364), (75, 267, 360), (85, 288, 362), (95, 313, 362))
# The third Archer take holds the stance; use the intact boots from frame 5
# for the low crop on the subsequent keys. Never select a clipped bow pose.
SHOT_KEYS = (5, 8, 12, 15, 17, 35, 39, 49, 70, 83, 87, 95)
# Source frame and stance origin, followed (when isolated) by the blade
# guard x / y and downhill mask slope. The oversized blade on extension
# is shortened around the guard without detaching the hand or hilt.
CRUSH_KEYS = ((5, 302, 382), (10, 302, 382), (15, 302, 382), (21, 302, 382),
              (29, 304, 382), (37, 308, 382), (41, 313, 382), (45, 318, 382),
              (49, 322, 382), (51, 324, 382, 458, 267, -.2),
              (53, 323, 382, 444, 295, -.2), (65, 321, 382, 442, 296, -.2),
              (77, 321, 382, 438, 293, -.2), (85, 320, 382, 410, 275, -.2),
              (93, 316, 380), (97, 313, 380))
# Yu Jin: planted ready, windup, prepared extension, four cape keys,
# and return to guard. The clip does not contain a true reverse sweep.
CHARGE_KEYS = ((97, 341, 394), (5, 320, 372), (9, 330, 380), (11, 342, 390),
               (15, 350, 392, 474, 141), (16, 350, 398, 494, 128),
               (21, 350, 398, 498, 113), (33, 350, 398, 494, 109),
               (65, 350, 398, 494, 107), (73, 350, 398, 449, 173),
               (77, 350, 394), (89, 342, 394))
# Heavy combo finisher: blade raise, downswing, low contact, then the
# usable part of the return (the take raises the blade again after key 88).
HEAVY_KEYS = (2, 7, 12, 21, 40, 44, 46, 48, 50, 52, 56, 76, 82, 85, 88)
# Reuse the same take's low-to-high return, with all blade tips inside frame.
RISE_KEYS = (76, 79, 81, 83, 85, 87, 89, 91, 93)
SOLDIER_WALK_KEYS = tuple(range(29, 57, 2))
SPEARMAN_WALK_KEYS = ((42, 348, 368), (45, 347, 368), (48, 347, 368), (51, 342, 366),
                     (54, 347, 368), (57, 357, 364), (60, 357, 364), (63, 360, 362),
                     (66, 363, 362), (69, 358, 362), (72, 348, 364), (75, 357, 372),
                     (78, 366, 374), (81, 366, 372))
ARCHER_WALK_KEYS = ((30, 374, 372), (32, 377, 372), (34, 376, 370), (36, 371, 370),
                    (38, 367, 370), (40, 370, 370), (42, 374, 370), (44, 376, 370),
                    (46, 374, 370), (48, 375, 370), (50, 373, 368), (52, 365, 368),
                    (54, 363, 372), (56, 366, 372), (58, 370, 374), (60, 369, 372))
BRUTE_WALK_KEYS = ((33, 364, 336), (35, 376, 334), (37, 374, 330), (39, 377, 330),
                   (41, 374, 330), (43, 367, 330), (45, 360, 330), (47, 358, 332),
                   (49, 361, 334), (51, 374, 334), (53, 375, 336), (55, 372, 336),
                   (57, 376, 336), (59, 367, 336))
YU_JIN_WALK_KEYS = ((40, 361, 368), (42, 364, 368), (44, 359, 370), (46, 357, 374),
                    (48, 360, 376), (50, 361, 376), (52, 360, 376), (54, 369, 376),
                    (56, 373, 376), (58, 367, 376), (60, 369, 376), (62, 371, 374), (64, 369, 374))
FILES = {
    'yu-jin-walk-grok.mp4': '64d6e24e726a7881fd0b161c28ba8dd13a3e3ae4ab62ed000e3ed3ea4c28cd20',
    'brute-walk-grok.mp4': '487cb457dcb570c0aa3ce680e39bc5e83e650bcf3c895c8933ba414284814a32',
    'archer-walk-grok.mp4': 'c177581052901154a1204a4945dc72bead29b7d924b30ff19be3844a4bee4dc1',
    'spearman-walk-grok.mp4': '5bf22af04ed21c0429678f5083d3d09dd73f0cb839132a44847b6273ef4089db',
    'soldier-walk-grok-1.mp4': 'ec2d5e58f189c3cf76c5d0c1ea396fca0f0e7e5638d8dc8c5203da23fc568f62',
    'guan-yu-heavy-grok-1.mp4': '0aeb861914cc2da8f27ddcea09596c5801616068b3c169acf662666acdfc7581',
    'yu-jin-sabre-grok.mp4': '03c7b54ef9ce15cbb5879dfa54cc7ccbec593601200dd3fae22f5dab4ab1c31e',
    'brute-crush-grok.mp4': 'c4f411cc25449aed55cda0aecbb422a4cfe7138ef7c187eb9d6eb70766f006c8',
    'archer-shot-grok-3.mp4': '4178dbcd537ef5fc06b3bd677e7c28b4dc0d359d506e74495e91673d2cc3fa30',
    'spearman-thrust-grok.mp4': '690cf436b3c94ef13fc4b54d13bc6c51940f2c6c0288e7a1a6eddaab24072069',
    'guan-yu-jump-grok-2.mp4': '21af5d17222176ac4bb22d39f687cbcc7901b9c73b5b60c892764f7ce8bb5bb8',
    'guan-yu-walk-grok-1.mp4': '8db5d4c3ba97d7a2cc90a3e0e60e421d11f1355f7533af70405edfed195b3fbc',
    'guan-yu-jab-grok.mp4': '41f48d9d294e3ae40f88ee247db062fe837a29382f9324c65eb41b47fdbc3fba',
    'soldier-master.jpg': 'eedadfd31f395b483d86696d331661d0d98de300fde5f69a841753cbd94c0290',
    'guan-yu-reach-master.jpg': '543dfbbc49e090cbe42b116835657d417eeaf12af6fad2a474c0297998627dd6',
    'prow-master.jpg': '426b4b01c64f73a12248984afd97e0233bf47690ee679aefbb36579171492cfb',
    'props-master.jpg': 'e0c736c2397ae18c5ee504bc2f738af3fb484fb011ffe6b0537b3ad9eee97cd1',
    'mast-master.jpg': 'ca2acff74d3f80c2bd7b0b70bb79018ffb4ee27cdd2738ca3606a446ee1ca840',
    'signal-flag-master.jpg': 'e18ca0a3da8cf64aa96222b2c7738fcef1e339d4a2211e94c528d843f7829452',
}

DECKS = {
    'gangplank': 'c9a6257997006c1be5ae3048788090c4287259ded3bf64edfb50659f34d28b7c',
    'archer-deck': '735bd296343314a0dcbb7a8024c353dd9b0f9ede2373f3c1340bdad377c7a9bd',
    'burning-deck': 'bfac87efb41f7cc76f0752518d6b63e489a862ba57adc8c03882f00a95775135',
    'foredeck': 'c0ac74fb60c4945f2d07db0c7ce0a5bdd597dce823f017ae9a85c91d0521e9ea',
    'command-deck': '919891b3482afa0c4fab2fb2685da02777296feef7322811860beb273144077a',
}

CAST = {
    'spear-archer-master.jpg': ('99ac346947c8c5bd81e9f514645e0edadd93ec9fe575de5af52358eefe5b7d25', (
        ('spearman', (30, 28, 600, 789), False), ('archer', (724, 37, 1090, 791), True))),
    'brute-yu-jin-master.jpg': ('0227bc75b53cbedb0f6c5fac75f6d0714a7f05ff39daf20a045a35373cf043ff', (
        ('brute', (192, 44, 482, 803), False), ('yu-jin', (748, 15, 1055, 804), True))),
}


def matte(image):
    rgb = np.asarray(image.convert('RGB')).astype(np.float32)
    red, green, blue = rgb.transpose(2, 0, 1)
    signal = blue - np.maximum(red, green)
    alpha = np.clip((69 - signal) / (69 - 23), 0, 1)
    # All accepted materials are warm or neutral. Remove screen-blue excess
    # even from opaque fringe pixels while preserving near-neutral metal.
    rgb[:, :, 2] = blue - np.maximum(0, signal - 7)
    return Image.fromarray(np.dstack((rgb, alpha * 255)).round().astype(np.uint8)).convert('RGBA')


def pack_walk(sources, output):
    name = 'guan-yu-walk-grok-1.mp4'
    with tempfile.TemporaryDirectory(prefix='walk-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        w, h, cols = 628, 440, 4
        atlas = Image.new('RGBA', (cols * w, 4 * h))
        for slot, frame in enumerate(WALK_FRAMES):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            bounds = keyed.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
            if not bounds or not (48 <= bounds[0] < bounds[2] <= 668 and 3 <= bounds[1] <= 32 and 423 <= bounds[3] <= 439):
                raise ValueError(f'Walk frame {frame} failed registration: {bounds}')
            cell = keyed.crop((44, 0, 672, h))
            atlas.paste(cell, (slot % cols * w, slot // cols * h))
        atlas.save(output / 'guan-yu-walk.webp', lossless=True, method=6)
    manifest = {'sourceFrames': list(WALK_FRAMES), 'cell': [w, h], 'columns': cols, 'pivot': [266, 433],
                'sourceFps': 24, 'scale': .337, 'cycleTicks': 30, 'sourceSha256': FILES[name]}
    (output / 'guan-yu-walk.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_jump(sources, output):
    name = 'guan-yu-jump-grok-2.mp4'
    w, h, cols = 364, 388, 4
    px, py = 154, 377
    sheet = Image.new('RGBA', (w * cols, h * 3))
    with tempfile.TemporaryDirectory(prefix='jump-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        for slot, (frame, x, y) in enumerate(JUMP_KEYS):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            bounds = keyed.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
            left, top = x - px, y - py
            if not bounds or not (left + 3 <= bounds[0] and top + 3 <= bounds[1] and
                                  bounds[2] <= left + w - 3 and bounds[3] <= top + h - 3 and
                                  3 <= bounds[1] and bounds[3] < keyed.height - 3):
                raise ValueError(f'Jump frame {frame} clips or cannot be registered: {bounds}')
            sheet.paste(keyed.crop((left, top, left + w, top + h)), (slot % cols * w, slot // cols * h))
    sheet.save(output / 'guan-yu-jump.webp', lossless=True, method=6)
    manifest = {'sourceFrames': [frame for frame, _, _ in JUMP_KEYS], 'cell': [w, h], 'columns': cols,
                'pivot': [px, py], 'sourceFps': 24, 'scale': .537, 'sourceSha256': FILES[name]}
    (output / 'guan-yu-jump.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_heavy(sources, output):
    name = 'guan-yu-heavy-grok-1.mp4'
    w, h, cols = 456, 436, 5
    left, top = 108, 2
    with tempfile.TemporaryDirectory(prefix='heavy-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        for move, keys, columns in (('heavy', HEAVY_KEYS, cols), ('rise', RISE_KEYS, 3)):
            sheet = Image.new('RGBA', (w * columns, h * ((len(keys) + columns - 1) // columns)))
            for slot, frame in enumerate(keys):
                with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                    keyed = matte(decoded)
                bounds = keyed.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
                if not bounds or not (left + 3 <= bounds[0] and top + 3 <= bounds[1] and
                                      bounds[2] <= left + w - 3 and bounds[3] <= top + h - 3):
                    raise ValueError(f'{move} frame {frame} clips or cannot be registered: {bounds}')
                sheet.paste(keyed.crop((left, top, left + w, top + h)), (slot % columns * w, slot // columns * h))
            sheet.save(output / f'guan-yu-{move}.webp', lossless=True, method=6)
    manifest = {'sourceFrames': list(HEAVY_KEYS), 'cell': [w, h], 'columns': cols, 'pivot': [202, 424],
                'sourceFps': 24, 'scale': .537, 'sourceSha256': FILES[name]}
    (output / 'guan-yu-heavy.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_soldier_walk(sources, output):
    name = 'soldier-walk-grok-1.mp4'
    w, h, cols = 300, 416, 7
    left, top = 220, 16
    sheet = Image.new('RGBA', (w * cols, h * 2))
    with tempfile.TemporaryDirectory(prefix='soldier-walk-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        for slot, frame in enumerate(SOLDIER_WALK_KEYS):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            bounds = keyed.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
            if not bounds or not (left + 3 <= bounds[0] and top + 3 <= bounds[1] and
                                  bounds[2] <= left + w - 3 and bounds[3] <= top + h - 3):
                raise ValueError(f'Soldier walk frame {frame} clips or cannot be registered: {bounds}')
            sheet.paste(keyed.crop((left, top, left + w, top + h)), (slot % cols * w, slot // cols * h))
    sheet.save(output / 'soldier-walk.webp', lossless=True, method=6)
    manifest = {'sourceFrames': list(SOLDIER_WALK_KEYS), 'cell': [w, h], 'columns': cols, 'pivot': [115, 400],
                'sourceFps': 24, 'cycleTicks': 36, 'scale': .334, 'sourceSha256': FILES[name]}
    (output / 'soldier-walk.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def grade_yu_jin_walk(sprite):
    """Match the walk take to the darker guard and charge plates without rekeying it."""
    rgba = np.array(sprite)
    rgb = rgba[:, :, :3].astype(np.float32)
    red, green, blue = rgb.transpose(2, 0, 1)
    # Favor the crimson cloth over bronze and skin with a soft color mask.
    cloth = np.clip((red - green - 15) / 25, 0, 1) * np.clip((1.6 * blue + 8 - green) / 17, 0, 1)
    rgb *= np.array([.80, .81, .82], dtype=np.float32)
    rgb[:, :, 0] *= 1 - .18 * cloth
    rgb[:, :, 1] += 5 * cloth
    rgb[:, :, 2] += 3 * cloth
    rgba[:, :, :3] = np.rint(np.clip(rgb, 0, 255)).astype(np.uint8)
    return Image.fromarray(rgba)


def pack_registered_walk(sources, output, role, keys, cell, pivot, columns, scale, ticks):
    asset = f'{role}-walk'
    name = f'{asset}-grok.mp4'
    w, h = cell
    px, py = pivot
    cols = columns
    sheet = Image.new('RGBA', (w * cols, h * ((len(keys) + cols - 1) // cols)))
    with tempfile.TemporaryDirectory(prefix=f'{asset}-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        for slot, (frame, x, y) in enumerate(keys):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            left, top = x - px, y - py
            bounds = keyed.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
            if not bounds or not (left + 3 <= bounds[0] and top + 3 <= bounds[1] and
                                  bounds[2] <= left + w - 3 and bounds[3] <= top + h - 3):
                raise ValueError(f'{asset} frame {frame} clips or cannot be registered: {bounds}')
            sprite = keyed.crop((left, top, left + w, top + h))
            if role == 'yu-jin':
                sprite = grade_yu_jin_walk(sprite)
            sheet.paste(sprite, (slot % cols * w, slot // cols * h))
    sheet.save(output / f'{asset}.webp', lossless=True, method=6)
    manifest = {'sourceFrames': [k[0] for k in keys], 'cell': [w, h], 'columns': cols,
                'pivot': [px, py], 'sourceFps': 24, 'cycleTicks': ticks, 'scale': scale, 'sourceSha256': FILES[name]}
    (output / f'{asset}.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_cast(sources, output):
    for name, (sha, entries) in CAST.items():
        source = sources / name
        if hashlib.sha256(source.read_bytes()).hexdigest() != sha:
            raise ValueError(f'Wrong immutable source: {name}')
        with Image.open(source) as original:
            if original.size != (1248, 832):
                raise ValueError(f'Unexpected cast sheet dimensions: {name}')
            for key, crop, flip in entries:
                sprite = matte(original.crop(crop))
                w, h = sprite.size
                bounds = sprite.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
                if not bounds or not (bounds[0] >= 3 and bounds[1] >= 3 and bounds[2] <= w - 3 and bounds[3] <= h - 3):
                    raise ValueError(f'Cast crop touches an edge or is empty: {key} {bounds}')
                if flip:
                    sprite = sprite.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                sprite.resize((round(w / 2), round(h / 2)), Image.Resampling.LANCZOS).save(
                    output / f'{key}.webp', lossless=True, method=6)


def pack_sword_rig(original, output):
    # Keep the master costume, boots and a single continuous hand/prop layer.
    # Coordinates are in the original blue-screen still, before the runtime resize.
    source = matte(original)
    mask = Image.new('L', source.size)
    ImageDraw.Draw(mask).polygon([(658, 243), (683, 252), (707, 293), (716, 313),
                                 (729, 323), (755, 335), (777, 337), (952, 275),
                                 (956, 306), (800, 390), (729, 416), (710, 404),
                                 (697, 371), (683, 346), (670, 314), (650, 282)], fill=255)
    alpha = np.asarray(source.getchannel('A')).astype(np.uint16)
    selection = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.6))).astype(np.uint16)
    arm = source.copy()
    arm.putalpha(Image.fromarray((alpha * selection // 255).astype(np.uint8)))
    body = source.copy()
    body.putalpha(Image.fromarray((alpha * (255 - selection) // 255).astype(np.uint8)))
    # Fixed origin and scale for all presentations; feet are not transformed.
    w, h = 348, 430
    crop = (392, -8, 392 + w * 2, -8 + h * 2)
    angles = (0, 16, 29, 15, -13, -22, -10, 0)
    out = Image.new('RGBA', (w * 4, h * 2))
    for i, angle in enumerate(angles):
        pose = body.copy()
        pose.alpha_composite(arm.rotate(angle, resample=Image.Resampling.BICUBIC, center=(667, 261)))
        cell = pose.crop(crop).resize((w, h), Image.Resampling.LANCZOS)
        out.paste(cell, (i % 4 * w, i // 4 * h))
    out.save(output / 'soldier-sweep.webp', lossless=True, method=6)


def pack_thrust(sources, output):
    name = 'spearman-thrust-grok.mp4'
    w, h, cols = 352, 186, 4
    px, py = 150, 182
    atlas = Image.new('RGBA', (w * cols, h * 3))
    with tempfile.TemporaryDirectory(prefix='thrust-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        for slot, (frame, x, y) in enumerate(THRUST_KEYS):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            # The overshooting and doubled-tip frames (31–33) are omitted.
            left, top = x - px * 2, y - py * 2
            cell = keyed.crop((left, top, left + w * 2, top + h * 2))
            bounds = cell.getchannel('A').point(lambda v: 255 if v > 165 else 0).getbbox()
            if not bounds or not (2 <= bounds[0] and 2 <= bounds[1] and bounds[2] <= w * 2 - 2 and bounds[3] <= h * 2 - 2):
                raise ValueError(f'Thrust frame {frame} touches the registered cell edge: {bounds}')
            atlas.paste(cell.resize((w, h), Image.Resampling.LANCZOS),
                        (slot % cols * w, slot // cols * h))
    atlas.save(output / 'spearman-thrust.webp', lossless=True, method=6)
    manifest = {'sourceFrames': [frame for frame, _, _ in THRUST_KEYS], 'cell': [w, h], 'columns': cols,
                'pivot': [px, py], 'sourceFps': 24, 'scale': .735, 'sourceSha256': FILES[name]}
    (output / 'spearman-thrust.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_shot(sources, output):
    name = 'archer-shot-grok-3.mp4'
    w, h, cols = 160, 208, 4
    px, py = 55, 203
    left, top = 212, -11
    # At source row 356–370 both legs match the intact first guard key.
    # Blend there and reuse its boots; nothing from the clipped edge ships.
    blend = np.clip((np.arange(400, dtype=np.float32) - 356) / 14, 0, 1)[:, None, None]
    atlas = Image.new('RGBA', (w * cols, h * 3))
    with tempfile.TemporaryDirectory(prefix='shot-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        with Image.open(Path(tmp) / '005.png') as decoded:
            boots = np.asarray(matte(decoded), dtype=np.float32)
        for slot, frame in enumerate(SHOT_KEYS):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                sprite = np.asarray(matte(decoded), dtype=np.float32)
            repaired = Image.fromarray((sprite * (1 - blend) + boots * blend).round().astype(np.uint8))
            bounds = repaired.getchannel('A').point(lambda v: 255 if v > 165 else 0).getbbox()
            if not bounds or not (bounds[1] >= 3 and bounds[3] <= 397 and left + 2 <= bounds[0] and bounds[2] <= left + w*2 - 2):
                raise ValueError(f'Archer frame {frame} touches the source or cell edge: {bounds}')
            cell = repaired.crop((left, top, left + w * 2, top + h * 2)).resize((w, h), Image.Resampling.LANCZOS)
            atlas.paste(cell, (slot % cols * w, slot // cols * h))
    atlas.save(output / 'archer-shot.webp', lossless=True, method=6)
    manifest = {'sourceFrames': list(SHOT_KEYS), 'cell': [w, h], 'columns': cols, 'pivot': [px, py],
                'sourceFps': 24, 'scale': .765, 'sourceSha256': FILES[name]}
    (output / 'archer-shot.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_crush(sources, output):
    name = 'brute-crush-grok.mp4'
    w, h, cols = 256, 200, 4
    px, py = 88, 192
    atlas = Image.new('RGBA', (w * cols, h * 4))
    with tempfile.TemporaryDirectory(prefix='crush-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        for slot, (frame, x, y, *blade) in enumerate(CRUSH_KEYS):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            if blade:
                gx, gy, slope = blade
                row, col = np.ogrid[:keyed.height, :keyed.width]
                selection = (col >= gx + slope * (row - gy)) & (abs(row - gy) <= 100)
                rgba = np.asarray(keyed).copy()
                shaft = rgba.copy()
                shaft[~selection, 3] = 0
                rgba[selection, 3] = 0
                # Anchor the short blade at the guard; preserve the ring and hand.
                shortened = Image.fromarray(shaft).transform(keyed.size, Image.Transform.AFFINE,
                    (2, -slope, -gx + slope * gy, 0, 1, 0), Image.Resampling.BICUBIC)
                keyed = Image.alpha_composite(Image.fromarray(rgba), shortened)
            left, top = x - px * 2, y - py * 2
            cell = keyed.crop((left, top, left + w * 2, top + h * 2))
            bounds = cell.getchannel('A').point(lambda v: 255 if v > 165 else 0).getbbox()
            if not bounds or not (2 <= bounds[0] and 2 <= bounds[1] and bounds[2] <= w*2 - 2 and bounds[3] <= h*2 - 2):
                raise ValueError(f'Crush frame {frame} touches the registered cell edge: {bounds}')
            atlas.paste(cell.resize((w, h), Image.Resampling.LANCZOS), (slot % cols * w, slot // cols * h))
    atlas.save(output / 'brute-crush.webp', lossless=True, method=6)
    manifest = {'sourceFrames': [key[0] for key in CRUSH_KEYS], 'cell': [w, h], 'columns': cols,
                'pivot': [px, py], 'sourceFps': 24, 'scale': 1.04, 'sourceSha256': FILES[name]}
    (output / 'brute-crush.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_charge(sources, output):
    name = 'yu-jin-sabre-grok.mp4'
    w, h, cols = 328, 224, 4
    px, py = 157, 207
    atlas = Image.new('RGBA', (w * cols, h * 3))
    with tempfile.TemporaryDirectory(prefix='charge-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / name),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        with Image.open(Path(tmp) / '016.png') as decoded:
            boots = np.asarray(matte(decoded))
        for slot, (frame, x, y, *guard) in enumerate(CHARGE_KEYS):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                sprite = matte(decoded)
            if 21 <= frame <= 65:
                rgba = np.asarray(sprite).copy()
                mix = np.clip((np.arange(400) - 372) / 14, 0, 1)[:, None, None]
                rgba = (rgba * (1 - mix) + boots * mix).round().astype(np.uint8)
                sprite = Image.fromarray(rgba)
            if guard:
                gx, gy = guard
                # Only the isolated blade beyond the guard is compressed.
                # Keep the hand, shoulder, and torso on the original layer.
                row, col = np.ogrid[:sprite.height, :sprite.width]
                mask = (col >= gx) & (abs(row - gy) < 105)
                body = np.asarray(sprite).copy()
                blade = body.copy()
                blade[~mask, 3] = 0
                body[mask, 3] = 0
                short = Image.fromarray(blade).transform(sprite.size, Image.Transform.AFFINE,
                    (2.5, 0, -gx * 1.5, 0, 1, 0), Image.Resampling.BICUBIC)
                sprite = Image.alpha_composite(Image.fromarray(body), short)
            left, top = x - px * 2, y - py * 2
            cell = sprite.crop((left, top, left + w * 2, top + h * 2))
            bounds = cell.getchannel('A').point(lambda v: 255 if v > 165 else 0).getbbox()
            if not bounds or not (2 <= bounds[0] and 2 <= bounds[1] and bounds[2] <= w*2-2 and bounds[3] <= h*2-2):
                raise ValueError(f'Charge frame {frame} touches the registered cell edge: {bounds}')
            atlas.paste(cell.resize((w, h), Image.Resampling.LANCZOS), (slot % cols * w, slot // cols * h))
    atlas.save(output / 'yu-jin-charge.webp', lossless=True, method=6)
    manifest = {'sourceFrames': [key[0] for key in CHARGE_KEYS], 'cell': [w, h], 'columns': cols,
                'pivot': [px, py], 'sourceFps': 24, 'scale': .835, 'sourceSha256': FILES[name]}
    (output / 'yu-jin-charge.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack_signal(sources, output):
    with Image.open(sources / 'signal-flag-master.jpg') as original:
        flag = matte(original)
    rect = (350, 48, 965, 783)
    bounds = flag.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bounds or not (rect[0] < bounds[0] and rect[1] < bounds[1] and bounds[2] < rect[2] and bounds[3] < rect[3]):
        raise ValueError(f'Signal flag touches the registered crop: {bounds}')
    flag.crop(rect).resize((246, 294), Image.Resampling.LANCZOS).save(output / 'signal-flag.webp', lossless=True, method=6)

    # Isolate the raised-arm key and mask its sabre; keep the gauntlet and crest.
    with Image.open(output / 'yu-jin-charge.webp') as original:
        raised = original.crop((656, 0, 984, 224)).convert('RGBA')
    alpha = raised.getchannel('A')
    mask = ImageDraw.Draw(alpha)
    mask.polygon([(118, 24), (129, 24), (129, 34), (118, 34)], fill=0)
    mask.polygon([(143, 33), (202, 49), (202, 58), (169, 48), (155, 42), (142, 39)], fill=0)
    raised.putalpha(alpha)
    raised.save(output / 'yu-jin-signal.webp', lossless=True, method=6)


def pack_props(sources, output):
    # One 2x2 atlas; register each isolated silhouette at bottom center.
    with Image.open(sources / 'props-master.jpg') as original:
        if original.size != (1248, 832):
            raise ValueError('Unexpected prop sheet dimensions')
        sheet = matte(original)
    atlas = Image.new('RGBA', (256, 224))
    crops = ((0, 0, 624, 416), (624, 0, 1248, 416),
             (0, 416, 624, 832), (624, 416, 1248, 832))
    for slot, rect in enumerate(crops):
        cell = sheet.crop(rect)
        bounds = cell.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        if not bounds or not (2 <= bounds[0] and 2 <= bounds[1] and
                              bounds[2] <= cell.width - 2 and bounds[3] <= cell.height - 2):
            raise ValueError(f'Prop {slot} touches the source cell edge: {bounds}')
        cell = cell.crop(bounds)
        targets = [(110, 100), (86, 100), (86, 58), (112, 69)]
        cell.thumbnail(targets[slot], Image.Resampling.LANCZOS)
        atlas.paste(cell, (slot % 2 * 128 + (128 - cell.width) // 2,
                           slot // 2 * 112 + 106 - cell.height))
    atlas.save(output / 'fleet-props.webp', lossless=True, method=6)
    with Image.open(sources / 'mast-master.jpg') as original:
        timber = matte(original)
    bounds = timber.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bounds or min(bounds[0], bounds[1], timber.width - bounds[2], timber.height - bounds[3]) < 3:
        raise ValueError(f'Mast silhouette touches the source edge: {bounds}')
    timber = timber.crop(bounds)
    timber.thumbnail((436, 90), Image.Resampling.LANCZOS)
    mast = Image.new('RGBA', (440, 94))
    mast.paste(timber, ((mast.width - timber.width) // 2, (mast.height - timber.height) // 2))
    mast.save(output / 'fallen-mast.webp', lossless=True, method=6)


def pack_soldier_recoil(soldier, output):
    """Shape a grounded upper-body recoil while retaining the original boots and palette."""
    w, h, margin = 326, 424, 38
    plate = Image.new('RGBA', (w, h))
    plate.paste(soldier, (margin, 8))
    sheet = Image.new('RGBA', (w * 3, h * 2))
    # Use a smooth row mesh to keep the cape and sword attached to the guard.
    # The mesh leaves boot coordinates fixed; root motion comes only from the game.
    for key, (shift, squash) in enumerate(((18, 4), (46, 16), (58, 23), (36, 16), (18, 8), (7, 3))):
        mesh = []
        def inverse_edge(y):
            t = np.clip((333 - y) / 265, 0, 1)
            weight = t * t * (3 - 2 * t)
            return shift * weight, y - squash * weight
        for y in range(0, h, 4):
            end = min(y + 4, h)
            x1, y1 = inverse_edge(y)
            x2, y2 = inverse_edge(end)
            mesh.append(((0, y, w, end), (x1, y1, x2, y2, w + x2, y2, w + x1, y1)))
        cell = plate.transform((w, h), Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)
        bounds = cell.getchannel('A').getbbox()
        if not bounds or min(bounds[0], bounds[1], w - bounds[2], h - bounds[3]) < 2:
            raise ValueError(f'Soldier recoil cell {key} clips: {bounds}')
        sheet.paste(cell, (key % 3 * w, key // 3 * h))
    sheet.save(output / 'soldier-recoil.webp', lossless=True, method=6)


def pack_deck_fire(source, output):
    """Reuse the deck plate's flame detail, with no ship or rail in the sprite."""
    with Image.open(source) as original:
        crop = original.convert('RGB').crop((620, 296, 704, 370))
    texture = np.asarray(crop, dtype=np.float32)
    height, width = 112, 128
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    rise = np.clip((101 - y) / 94, 0, 1)
    sheet = Image.new('RGBA', (width * 5, height))
    for frame in range(5):
        phase = frame * 2 * np.pi / 5
        bend = np.sin(rise * 4 + phase) * rise * 10
        sx = np.clip(((x - bend - 64) * .72 + 42).astype(int), 0, crop.width - 1)
        sy = np.clip(((1 - rise) * (crop.height - 3) + 2 * np.sin(phase + rise * 5)).astype(int),
                     0, crop.height - 1)
        rgb = texture[sy, sx]
        # A broad base and irregular, narrower tongues toward the top.
        edge = np.abs(x - 64 - bend) / (57 - 27 * rise)
        envelope = np.clip((1 - edge) * 3, 0, 1)
        hot = np.clip((rgb[:, :, 1] - 59 - 26 * rise) / 115, 0, 1)
        base = np.clip((103 - y) / 10, 0, 1) * np.clip((y - 4) / 20, 0, 1)
        alpha = 255 * envelope * hot * base
        sprite = Image.fromarray(np.dstack((rgb, alpha)).round().astype(np.uint8))
        sheet.paste(sprite, (width * frame, 0))
    sheet.save(output / 'deck-fire.webp', lossless=True, method=6)


def pack_opening(sources, output):
    name = 'guan-yu-opening-master.png'
    sha = '9bf2adf00c182388ffe78d2a59741cf272f8182873446b7d61be52b5170a758c'
    source = sources / name
    if hashlib.sha256(source.read_bytes()).hexdigest() != sha:
        raise ValueError(f'Wrong immutable source: {name}')
    with Image.open(source) as original:
        if original.size != (1536, 1024):
            raise ValueError(f'Unexpected dimensions for {name}')
        rgb = np.array(original.convert('RGB'), dtype=np.float32)
    red, green, blue = rgb.transpose(2, 0, 1)
    spill = blue - np.maximum(red, green)
    # Ratio-based key rejects the darker blue corners and the blade's blue glow.
    alpha = np.clip((.35 - spill / np.maximum(blue, 1)) / .19, 0, 1)
    rgb[:, :, 2] -= np.maximum(0, spill - 7)
    sheet = Image.fromarray(np.dstack((rgb, 255 * alpha)).round().astype(np.uint8))
    for slot in range(6):
        x, y = slot % 3 * 512, slot // 3 * 512
        box = sheet.crop((x, y, x + 512, y + 512)).getchannel('A').getbbox()
        if not box or min(box[0], box[1], 512 - box[2], 512 - box[3]) < 8 or not 449 <= box[3] <= 464:
            raise ValueError(f'Opening slash cell {slot} is clipped or unregistered: {box}')
    sheet.save(output / 'guan-yu-opening.webp', lossless=True, method=6)
    manifest = {'cell': [512, 512], 'pivot': [212, 452], 'columns': 3, 'scale': .37, 'sourceSha256': sha}
    (output / 'guan-yu-opening.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def pack(sources, output):
    for name, sha in FILES.items():
        if hashlib.sha256((sources / name).read_bytes()).hexdigest() != sha:
            raise ValueError(f'Wrong immutable source: {name}')
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='pilot-', dir=sources) as tmp:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', str(sources / 'guan-yu-jab-grok.mp4'),
                        '-map', '0:v:0', str(Path(tmp) / '%03d.png')], check=True)
        atlas = Image.new('RGBA', (4 * 628, 2 * 432))
        for slot, frame in enumerate(FRAMES):
            with Image.open(Path(tmp) / f'{frame:03d}.png') as decoded:
                keyed = matte(decoded)
            bounds = keyed.getchannel('A').point(lambda v: 255 if v > 180 else 0).getbbox()
            if not bounds or bounds[0] < 4 or bounds[2] > 670 or bounds[3] > 439:
                raise ValueError(f'Frame {frame} has missing or border-clipped foreground: {bounds}')
            # One registration/crop for the entire sequence, not a per-frame fit.
            cell = keyed.crop((44, 8, 672, 440))
            atlas.paste(cell, (slot % 4 * 628, slot // 4 * 432))
        atlas.save(output / 'guan-yu-jab.webp', lossless=True, method=6)
    with Image.open(sources / 'soldier-master.jpg') as original:
        soldier = matte(original).crop((413, 4, 960, 824))
        soldier = soldier.resize((274, 410), Image.Resampling.LANCZOS)
        soldier.save(output / 'soldier.webp', lossless=True, method=6)
        pack_soldier_recoil(soldier, output)
        pack_sword_rig(original, output)
    with Image.open(sources / 'guan-yu-reach-master.jpg') as original:
        reach = matte(original).crop((250, 8, 1070, 824))
        reach.resize((410, 408), Image.Resampling.LANCZOS).save(output / 'guan-yu-reach.webp', lossless=True, method=6)
    with Image.open(sources / 'prow-master.jpg') as original:
        original.convert('RGB').save(output / 'prow.webp', quality=88, method=6)
    manifest = {'sourceFrames': list(FRAMES), 'cell': [628, 432], 'columns': 4, 'pivot': [266, 427],
                'sourceFps': 24, 'scale': .337, 'sourceSha256': FILES['guan-yu-jab-grok.mp4']}
    (output / 'guan-yu-jab.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    pack_opening(sources, output)
    pack_walk(sources, output)
    pack_jump(sources, output)
    pack_heavy(sources, output)
    pack_soldier_walk(sources, output)
    pack_registered_walk(sources, output, 'spearman', SPEARMAN_WALK_KEYS, (340, 382), (174, 374), 7, .403, 42)
    pack_registered_walk(sources, output, 'archer', ARCHER_WALK_KEYS, (216, 348), (107, 337), 8, .403, 40)
    pack_registered_walk(sources, output, 'brute', BRUTE_WALK_KEYS, (206, 275), (106, 268), 7, .599, 58)
    pack_registered_walk(sources, output, 'yu-jin', YU_JIN_WALK_KEYS, (244, 368), (110, 360), 7, .438, 38)
    pack_cast(sources, output)
    pack_thrust(sources, output)
    pack_shot(sources, output)
    pack_crush(sources, output)
    pack_charge(sources, output)
    pack_signal(sources, output)
    pack_props(sources, output)
    for key, sha in DECKS.items():
        source = sources / f'{key}-master.jpg'
        if hashlib.sha256(source.read_bytes()).hexdigest() != sha:
            raise ValueError(f'Wrong immutable source: {source.name}')
        with Image.open(source) as original:
            if original.size != (1248, 832):
                raise ValueError(f'Unexpected dimensions for {source.name}')
            original.convert('RGB').save(output / f'{key}.webp', quality=88, method=6)
    pack_deck_fire(sources / 'burning-deck-master.jpg', output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path)
    parser.add_argument('--out', type=Path, default=ROOT / 'src/red-cliffs/realism')
    args = parser.parse_args()
    pack(args.sources, args.out)
