/**
 * Procedural illustrated rig — fallback path per spec §3, detail pass.
 * Same contract as before: side camera facing +x, shared ground origin
 * (feet at H-14), constant ~160px fighters, warm fire key from top-left,
 * preserved weapon lengths (guandao 118px shaft + crescent, spear 132px,
 * sabre 52/74px, brute club 84px). Blade-contact frames match sim ticks;
 * per-frame foot alignment kept via ground origin. All keys unchanged.
 */
import Phaser from 'phaser';

function cv(scene: Phaser.Scene, key: string, w: number, h: number): CanvasRenderingContext2D {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t!.getContext();
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
function finish(scene: Phaser.Scene, key: string) {
  const t = scene.textures.get(key);
  if (t instanceof Phaser.Textures.CanvasTexture) t.refresh();
}

// ---------- helpers ----------
function robe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c1: string, c2: string) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, shade(c2, -18));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}
function limb(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number, col: string) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // fire rim on the upper edge
  ctx.strokeStyle = 'rgba(255,170,90,0.35)'; ctx.lineWidth = Math.max(1, w * 0.22);
  ctx.beginPath(); ctx.moveTo(x1, y1 - w * 0.28); ctx.lineTo(x2, y2 - w * 0.28); ctx.stroke();
}
function plate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#9aa5ba'); g.addColorStop(0.35, '#5b6679'); g.addColorStop(1, '#2b3040');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#171a24'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.30)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + w - 2, y + 2); ctx.stroke();
  // rivets + warm bounce
  ctx.fillStyle = '#1c2230';
  ctx.beginPath(); ctx.arc(x + 4, y + h - 4, 1.4, 0, 7); ctx.arc(x + w - 4, y + h - 4, 1.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,140,60,0.20)'; ctx.fillRect(x, y + h - 3, w, 3);
}
function folds(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n = 3) {
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
  for (let i = 1; i <= n; i++) {
    const fx = x + (w / (n + 1)) * i;
    ctx.beginPath(); ctx.moveTo(fx, y + 2); ctx.quadraticCurveTo(fx + 2, y + h / 2, fx - 2, y + h - 3); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,200,130,0.16)'; ctx.lineWidth = 1;
  for (let i = 1; i <= n; i++) {
    const fx = x + (w / (n + 1)) * i + 2;
    ctx.beginPath(); ctx.moveTo(fx, y + 3); ctx.quadraticCurveTo(fx + 2, y + h / 2, fx, y + h - 4); ctx.stroke();
  }
}
function guandaoBlade(ctx: CanvasRenderingContext2D, tx: number, ty: number, ang: number) {
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang);
  const bg = ctx.createLinearGradient(0, -18, 0, 18);
  bg.addColorStop(0, '#f2f6fd'); bg.addColorStop(0.45, '#aebdd6'); bg.addColorStop(0.8, '#5b6a85'); bg.addColorStop(1, '#39445a');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-2, 0); ctx.quadraticCurveTo(24, -20, 34, -32); ctx.lineTo(30, -6); ctx.quadraticCurveTo(20, 2, -2, 5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#232c3f'; ctx.lineWidth = 1.6; ctx.stroke();
  // fuller + edge shine
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(2, -2); ctx.quadraticCurveTo(18, -12, 28, -24); ctx.stroke();
  // red tassel + brass collar
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-8, 6, 4, 10);
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(-9, 22); ctx.moveTo(-6, 16); ctx.lineTo(-4, 22); ctx.stroke();
  ctx.fillStyle = '#c9a227'; ctx.fillRect(-5, -4, 6, 8);
  ctx.restore();
}

export interface PoseParams {
  lean?: number; crouch?: number; legA?: number; legB?: number;
  armF?: number; armB?: number; weapon?: number; headTilt?: number;
  lying?: boolean; kneel?: boolean; jumpLift?: number; beardSwing?: number;
  aimUp?: number; draw?: number; banner?: boolean;
}

function drawGuanyu(ctx: CanvasRenderingContext2D, W: number, H: number, p: PoseParams, variant: number) {
  const cx = W / 2, gy = H - 14; // ground origin
  const crouch = p.crouch ?? 0;
  const hipY = gy - 62 + crouch * 14 + (p.jumpLift ?? 0) * -30;
  const shY = hipY - 42 + (p.lean ?? 0) * 8;
  ctx.save();
  if (p.lying) {
    // knockdown: body horizontal, robe pooled, guandao dropped beside
    robe(ctx, cx - 48, gy - 24, 96, 17, '#2e8b4f', '#123f24');
    folds(ctx, cx - 40, gy - 24, 80, 17, 4);
    ctx.fillStyle = '#c9a227'; ctx.fillRect(cx - 48, gy - 10, 96, 2.5);
    ctx.fillStyle = '#b03a2a'; ctx.beginPath(); ctx.arc(cx - 54, gy - 20, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a1f16'; ctx.fillRect(cx - 62, gy - 26, 15, 4);
    ctx.fillStyle = '#14100c'; ctx.fillRect(cx - 60, gy - 16, 8, 20); // beard spilled
    plate(ctx, cx - 10, gy - 28, 32, 13);
    limb(ctx, cx + 10, gy - 18, cx + 34, gy - 8 + variant * 2, 7, '#274d2f');
    limb(ctx, cx - 6, gy - 18, cx - 28, gy - 8 - variant * 2, 7, '#274d2f');
    ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 42, gy - 4); ctx.lineTo(cx + 52, gy - 4); ctx.stroke();
    ctx.restore(); return;
  }
  const swing = variant % 2 === 0 ? 1 : -1;
  const legSpreadA = (p.legA ?? 0) + (p.kneel ? 0 : swing * 3);
  const legSpreadB = (p.legB ?? 0) - (p.kneel ? 0 : swing * 3);
  // legs: dark trousers + boots with straps
  limb(ctx, cx, hipY, cx - 12 + legSpreadA, gy, 9, '#232d22');
  limb(ctx, cx, hipY, cx + 12 + legSpreadB, gy, 9, '#232d22');
  ctx.fillStyle = '#171209';
  ctx.fillRect(cx - 17 + legSpreadA, gy - 7, 13, 7); ctx.fillRect(cx + 5 + legSpreadB, gy - 7, 13, 7);
  ctx.fillStyle = '#c9a227'; ctx.fillRect(cx - 17 + legSpreadA, gy - 7, 13, 1.6); ctx.fillRect(cx + 5 + legSpreadB, gy - 7, 13, 1.6);
  // robe skirt: layered green panels, gold hem, side slit shading
  robe(ctx, cx - 21, hipY - 9, 42, 35 - crouch * 8, '#35995a', '#123f24');
  folds(ctx, cx - 19, hipY - 8, 38, 32 - crouch * 8, 4);
  ctx.fillStyle = '#c9a227'; ctx.fillRect(cx - 21, hipY + 22 - crouch * 8, 42, 3.4);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(cx - 21, hipY - 9, 9, 30);
  ctx.fillStyle = 'rgba(255,170,90,0.14)'; ctx.fillRect(cx + 12, hipY - 9, 9, 30); // fire rim
  // torso + armor: mountain-pattern plates, shoulder guards, sash
  robe(ctx, cx - 16, shY, 32, 41, '#3aa563', '#14401f');
  folds(ctx, cx - 14, shY + 2, 28, 36, 2);
  plate(ctx, cx - 14, shY + 4, 28, 15);
  plate(ctx, cx - 24 - (p.armB ?? 0) * 0.1, shY - 3, 13, 11); // far pauldron
  plate(ctx, cx + 11, shY - 3, 13, 11); // near pauldron
  ctx.fillStyle = '#c9a227'; ctx.fillRect(cx - 16, shY + 36, 32, 2.6);
  ctx.fillStyle = '#7a5a1e'; ctx.fillRect(cx - 16, hipY - 13, 32, 7); // sash
  ctx.fillStyle = '#e8c84a'; ctx.fillRect(cx - 4, hipY - 13, 8, 7);
  ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 1; ctx.strokeRect(cx - 16.5, hipY - 13.5, 33, 8);
  // head: red face with brows/eyes/mustache, long beard with strands, headscarf knot
  const hx = cx + (p.lean ?? 0) * 6, hy = shY - 14 + (p.headTilt ?? 0) * 4;
  ctx.fillStyle = '#b03a2a'; ctx.beginPath(); ctx.arc(hx, hy, 10, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,150,110,0.35)'; ctx.beginPath(); ctx.arc(hx - 3, hy - 3, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#1a1210'; // brows + eyes (side view: one eye + brow ridge)
  ctx.fillRect(hx + 1, hy - 5, 6, 2);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + 4, hy - 1, 1.7, 0, 7); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + 4.4, hy - 1, 0.9, 0, 7); ctx.fill();
  ctx.fillStyle = '#0f0c09'; ctx.fillRect(hx - 10, hy - 15, 20, 6); // scarf
  ctx.fillStyle = '#7a1f16'; ctx.fillRect(hx - 10, hy - 10, 20, 3);
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(hx - 9, hy - 12, 3, 0, 7); ctx.fill(); // knot
  const bs = (p.beardSwing ?? 0) + swing * 1.5;
  ctx.fillStyle = '#14100c';
  ctx.beginPath(); ctx.moveTo(hx - 6, hy + 6); ctx.lineTo(hx + 6, hy + 6); ctx.lineTo(hx + bs, hy + 35); ctx.lineTo(hx + bs - 9, hy + 35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(hx - 2, hy + 8); ctx.lineTo(hx + bs - 3, hy + 33); ctx.moveTo(hx + 2, hy + 8); ctx.lineTo(hx + bs - 6, hy + 33); ctx.stroke();
  // arms + guandao through both hands (length preserved: 30 + 118)
  const wAng = (p.weapon ?? 0) * Math.PI / 180;
  const handX = cx + 10 + (p.armF ?? 0), handY = shY + 16;
  const handX2 = cx - 6 + (p.armB ?? 0), handY2 = shY + 20;
  limb(ctx, cx + 8, shY + 8, handX, handY, 8, '#2f8a4f');
  limb(ctx, cx - 8, shY + 8, handX2, handY2, 8, '#27703f');
  // vambraces
  ctx.fillStyle = '#4c5468'; ctx.fillRect(handX - 6, handY - 8, 12, 6); ctx.fillRect(handX2 - 6, handY2 - 8, 12, 6);
  ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(handX, handY, 4.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(handX2, handY2, 4.5, 0, 7); ctx.fill();
  const L = 118;
  const dx = Math.cos(wAng), dy = Math.sin(wAng);
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handX2 - dx * 30, handY2 - dy * 30); ctx.lineTo(handX + dx * L, handY + dy * L); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,120,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(handX2 - dx * 30, handY2 - dy * 30 - 1); ctx.lineTo(handX + dx * L, handY + dy * L - 1); ctx.stroke();
  guandaoBlade(ctx, handX + dx * L, handY + dy * L, wAng);
  ctx.restore();
}

function drawSoldier(ctx: CanvasRenderingContext2D, W: number, H: number, kind: 'sword' | 'spear' | 'archer' | 'brute' | 'yujin', p: PoseParams, variant: number) {
  const cx = W / 2, gy = H - 14;
  if (p.lying) {
    ctx.fillStyle = kind === 'brute' ? '#3d4a63' : kind === 'yujin' ? '#43335c' : '#4a5a70';
    ctx.fillRect(cx - 48, gy - 22, 96, 16);
    folds(ctx, cx - 44, gy - 22, 88, 16, 4);
    ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(cx - 54, gy - 16, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a1f16'; ctx.fillRect(cx - 60, gy - 20, 10, 3);
    ctx.fillStyle = '#222'; ctx.fillRect(cx + 20, gy - 6, 42, 4);
    return;
  }
  const pal = kind === 'sword' ? ['#63748f', '#2c3648'] : kind === 'spear' ? ['#75855a', '#333a22'] : kind === 'archer' ? ['#96754f', '#4a3826'] : kind === 'brute' ? ['#677284', '#2b3040'] : ['#7a5aa8', '#2c1f3d'];
  const trim = kind === 'sword' ? '#8a93a5' : kind === 'spear' ? '#a8b87a' : kind === 'archer' ? '#d9b87a' : kind === 'brute' ? '#ff8a5a' : '#c9a227';
  const hipY = gy - 58 + (p.crouch ?? 0) * 12 - (p.jumpLift ?? 0) * 26;
  const shY = hipY - 38 + (p.lean ?? 0) * 7;
  const sw = variant % 2 === 0 ? 1 : -1;
  const s = kind === 'brute' ? 1.22 : kind === 'yujin' ? 1.08 : 1.0;
  ctx.save(); ctx.translate(cx, 0); ctx.scale(s, s); ctx.translate(-cx, 0);
  limb(ctx, cx, hipY, cx - 11 + (p.legA ?? 0) + sw * 2, gy, kind === 'brute' ? 12 : 8, '#2b2f3a');
  limb(ctx, cx, hipY, cx + 11 + (p.legB ?? 0) - sw * 2, gy, kind === 'brute' ? 12 : 8, '#2b2f3a');
  ctx.fillStyle = '#14100c'; ctx.fillRect(cx - 15 + (p.legA ?? 0), gy - 6, 11, 6); ctx.fillRect(cx + 5 + (p.legB ?? 0), gy - 6, 11, 6);
  robe(ctx, cx - 18, hipY - 8, 36, 28, pal[0], pal[1]);
  folds(ctx, cx - 16, hipY - 6, 32, 24, 3);
  robe(ctx, cx - 13, shY, 26, 36, pal[0], pal[1]);
  folds(ctx, cx - 11, shY + 2, 22, 30, 2);
  plate(ctx, cx - 11, shY + 4, 22, 12);
  if (kind === 'brute') { plate(ctx, cx - 21, shY - 5, 15, 13); plate(ctx, cx + 6, shY - 5, 15, 13); }
  if (kind === 'yujin') {
    ctx.fillStyle = '#c9a227'; ctx.fillRect(cx - 13, shY + 30, 26, 3);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(cx - 2, shY - 27, 4, 15); // command plume
    ctx.fillStyle = '#ff6a5a'; ctx.fillRect(cx - 2, shY - 27, 4, 3);
    // Wei crest on chest
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 10px serif'; ctx.textAlign = 'center'; ctx.fillText('魏', cx, shY + 14);
  } else if (kind === 'sword' || kind === 'spear') {
    ctx.fillStyle = 'rgba(232,220,192,0.85)'; ctx.font = 'bold 9px serif'; ctx.textAlign = 'center'; ctx.fillText('魏', cx, shY + 13);
  }
  const hx = cx + (p.lean ?? 0) * 5, hy = shY - 12;
  ctx.fillStyle = '#d9a877'; ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(hx - 2, hy - 2, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#1a1210'; ctx.fillRect(hx + 1, hy - 4, 5, 1.8); // brow
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + 3.5, hy - 0.5, 1.1, 0, 7); ctx.fill();
  if (kind === 'archer') { ctx.fillStyle = '#4a3826'; ctx.fillRect(hx - 9, hy - 15, 18, 7); ctx.fillStyle = '#6b5233'; ctx.fillRect(hx - 9, hy - 15, 18, 2); }
  else { ctx.fillStyle = '#39414f'; ctx.beginPath(); ctx.arc(hx, hy - 3, 10, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#202635'; ctx.fillRect(hx - 10, hy - 6, 20, 3); ctx.fillStyle = trim; ctx.fillRect(hx - 10, hy - 6, 20, 1.2); }
  if (kind === 'yujin') { ctx.fillStyle = '#c9a227'; ctx.fillRect(hx - 10, hy - 6, 20, 2); }
  if (kind === 'brute') { // topknot + scar
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + 2, hy - 12, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a2a1a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx - 4, hy - 2); ctx.lineTo(hx - 1, hy + 3); ctx.stroke();
  }
  const handX = cx + 10 + (p.armF ?? 0), handY = shY + 16;
  const handX2 = cx - 8 + (p.armB ?? 0), handY2 = shY + 18;
  limb(ctx, cx + 7, shY + 8, handX, handY, 7, pal[0]);
  limb(ctx, cx - 7, shY + 8, handX2, handY2, 7, pal[0]);
  ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(handX, handY, 4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(handX2, handY2, 4, 0, 7); ctx.fill();
  const wAng = ((p.weapon ?? 0) * Math.PI) / 180;
  if (kind === 'sword' || kind === 'yujin') {
    const L = kind === 'yujin' ? 74 : 52;
    const dx = Math.cos(wAng), dy = Math.sin(wAng);
    ctx.strokeStyle = kind === 'yujin' ? '#e6edf7' : '#c8d2e2'; ctx.lineWidth = kind === 'yujin' ? 6 : 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + dx * L, handY + dy * L); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(handX + dx * 4, handY + dy * 4 - 1); ctx.lineTo(handX + dx * (L - 6), handY + dy * (L - 6) - 1); ctx.stroke();
    ctx.strokeStyle = '#7a5a1e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(handX - dx * 6, handY - dy * 6); ctx.lineTo(handX + dx * 4, handY + dy * 4); ctx.stroke();
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(handX, handY, 2.6, 0, 7); ctx.fill();
  } else if (kind === 'spear') {
    const L = 132;
    const dx = Math.cos(wAng), dy = Math.sin(wAng);
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(handX2 - dx * 34, handY2 - dy * 34); ctx.lineTo(handX + dx * L, handY + dy * L); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,200,120,0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(handX2 - dx * 34, handY2 - dy * 34 - 1); ctx.lineTo(handX + dx * L, handY + dy * L - 1); ctx.stroke();
    const tx = handX + dx * L, ty = handY + dy * L;
    ctx.fillStyle = '#d7dee9'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + dx * 16 - dy * 5, ty + dy * 16 + dx * 5); ctx.lineTo(tx + dx * 16 + dy * 5, ty + dy * 16 - dx * 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(tx - dx * 8 - 2, ty - dy * 8 - 2, 4, 4); // tassel knot
  } else if (kind === 'archer') {
    const draw = p.draw ?? 0;
    ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(handX + 10, handY - 6, 20, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.arc(handX - 8, handY - 6, 3, 0, 7); ctx.fill();
    if (draw > 0) {
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(handX + 10, handY - 26); ctx.lineTo(handX2, handY2 - 4); ctx.lineTo(handX + 10, handY + 14); ctx.stroke();
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(handX2, handY2 - 4); ctx.lineTo(handX2 + 34, handY2 - 4 + (p.aimUp ?? 0)); ctx.stroke();
      ctx.fillStyle = '#d7dee9'; ctx.beginPath(); ctx.moveTo(handX2 + 34, handY2 - 8 + (p.aimUp ?? 0)); ctx.lineTo(handX2 + 40, handY2 - 4 + (p.aimUp ?? 0)); ctx.lineTo(handX2 + 34, handY2 + (p.aimUp ?? 0)); ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'brute') {
    const L = 84;
    const dx = Math.cos(wAng), dy = Math.sin(wAng);
    // heavy mace: wrapped grip + studded head
    ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(handX2, handY2); ctx.lineTo(handX + dx * L, handY + dy * L); ctx.stroke();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { const gx = handX2 + dx * (14 + i * 10), gy2 = handY2 + dy * (14 + i * 10); ctx.beginPath(); ctx.moveTo(gx - dy * 4, gy2 + dx * 4); ctx.lineTo(gx + dy * 4, gy2 - dx * 4); ctx.stroke(); }
    const tx = handX + dx * L, ty = handY + dy * L;
    ctx.fillStyle = '#7a8494'; ctx.fillRect(tx - 6, ty - 18, 12, 24);
    ctx.fillStyle = '#39414f'; ctx.fillRect(tx - 6, ty - 18, 12, 5);
    ctx.fillStyle = '#202635';
    for (const [ox, oy] of [[-3, -8], [3, -8], [-3, 0], [3, 0]] as const) { ctx.beginPath(); ctx.arc(tx + ox, ty + oy, 1.6, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,140,60,0.25)'; ctx.fillRect(tx - 6, ty + 2, 12, 4);
  }
  ctx.restore();
}

function drawProp(ctx: CanvasRenderingContext2D, kind: string, W: number, H: number) {
  const cx = W / 2, by = H - 6;
  if (kind === 'crate') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, by + 2, 24, 5, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(cx - 22, 0, cx + 22, 0);
    g.addColorStop(0, '#6b4e28'); g.addColorStop(0.5, '#8a6a3a'); g.addColorStop(1, '#4a3517');
    ctx.fillStyle = g; ctx.fillRect(cx - 22, by - 42, 44, 42);
    ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 3; ctx.strokeRect(cx - 22, by - 42, 44, 42);
    ctx.beginPath(); ctx.moveTo(cx - 22, by - 42); ctx.lineTo(cx + 22, by); ctx.moveTo(cx + 22, by - 42); ctx.lineTo(cx - 22, by); ctx.stroke();
    ctx.fillStyle = '#2b2113';
    for (const [nx, ny] of [[-18, -38], [18, -38], [-18, -4], [18, -4]] as const) { ctx.beginPath(); ctx.arc(cx + nx, by + ny, 1.8, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,210,140,0.20)'; ctx.fillRect(cx - 22, by - 42, 44, 4);
  } else if (kind === 'barrel') {
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(cx, by + 2, 22, 5, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(cx - 20, 0, cx + 20, 0);
    g.addColorStop(0, '#5a3a1e'); g.addColorStop(0.4, '#a8763d'); g.addColorStop(0.6, '#8a5a2c'); g.addColorStop(1, '#3a2412');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, by - 25, 20, 25, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2b1f12'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,150,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx - 4, by - 25, 12, 20, -0.15, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#2b2f3a'; ctx.fillRect(cx - 20, by - 36, 40, 5); ctx.fillRect(cx - 20, by - 17, 40, 5);
    ctx.fillStyle = '#8b93a5'; ctx.fillRect(cx - 20, by - 36, 40, 1.4);
    ctx.fillStyle = '#c0392b'; ctx.font = 'bold 13px serif'; ctx.textAlign = 'center'; ctx.fillText('油', cx, by - 16);
    ctx.fillStyle = 'rgba(255,110,30,0.5)'; ctx.beginPath(); ctx.arc(cx + 8, by - 40, 2.4, 0, 7); ctx.fill(); // warning glint
  } else if (kind === 'bun') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, by + 1, 15, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2e4c8'; ctx.beginPath(); ctx.ellipse(cx, by - 10, 14, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9c49a'; ctx.beginPath(); ctx.ellipse(cx, by - 6, 14, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(cx - 4, by - 13, 4, 3, -0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 2, by - 20); ctx.quadraticCurveTo(cx - 4, by - 26, cx - 1, by - 30); ctx.stroke(); // steam
  } else if (kind === 'chicken' || kind === 'heal') {
    const big = kind === 'heal';
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(cx, by + 1, big ? 21 : 16, 4, 0, 0, 7); ctx.fill();
    // bowl
    ctx.fillStyle = '#3a5a8a'; ctx.beginPath(); ctx.ellipse(cx, by - 6, big ? 20 : 15, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#22344f'; ctx.beginPath(); ctx.ellipse(cx, by - 8, big ? 20 : 15, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = big ? '#f7ead0' : '#e8d0a0'; ctx.beginPath(); ctx.ellipse(cx, by - 12, big ? 18 : 13, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b06a2a'; ctx.beginPath(); ctx.ellipse(cx - 2, by - 15, 9, 6, -0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a3f16'; ctx.fillRect(cx + 8, by - 18, big ? 12 : 9, 4);
    if (big) {
      ctx.fillStyle = 'rgba(125,255,154,0.9)'; ctx.font = 'bold 12px serif'; ctx.textAlign = 'center'; ctx.fillText('藥', cx, by - 2);
      ctx.strokeStyle = 'rgba(125,255,154,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, by - 12, 21, 11, 0, 0, 7); ctx.stroke();
    }
  } else if (kind === 'fire') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, by + 1, 30, 5, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const fx = cx - 28 + i * 11;
      const h = 30 + (i % 3) * 7;
      const g = ctx.createLinearGradient(0, by - h, 0, by);
      g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.4, '#ff9a3a'); g.addColorStop(1, 'rgba(170,25,8,0.9)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(fx, by); ctx.quadraticCurveTo(fx + 3, by - h, fx + 6, by - 12); ctx.quadraticCurveTo(fx + 9, by - h * 0.6, fx + 12, by); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath(); ctx.ellipse(cx, by - 6, 16, 5, 0, 0, 7); ctx.fill();
  }
}

export function buildAllTextures(scene: Phaser.Scene) {
  const FW = 200, FH = 170;
  const guanyuPoses: Record<string, PoseParams[]> = {
    idle: [{ weapon: -18 }, { weapon: -16, beardSwing: 1 }, { weapon: -18 }, { weapon: -20, beardSwing: -1 }],
    walk: [{ weapon: -18, legA: 12, legB: -12 }, { weapon: -16, legA: 6, legB: -6 }, { weapon: -18, legA: -8, legB: 8 }, { weapon: -20, legA: -13, legB: 13 }],
    dash: [{ weapon: 8, lean: 1.4, legA: 20, legB: -16 }, { weapon: 10, lean: 1.5, legA: -14, legB: 18 }],
    jump: [{ weapon: -30, jumpLift: 1, legA: 10, legB: -6 }],
    air: [{ weapon: -10, jumpLift: 1, legA: 6, legB: 6 }],
    land: [{ weapon: -18, crouch: 1, legA: 10, legB: -10 }],
    atk1: [{ weapon: -50, lean: 0.4 }, { weapon: 24, lean: 1, armF: 12 }, { weapon: 30, lean: 1 }],
    atk2: [{ weapon: 40, lean: 0.6 }, { weapon: -34, lean: -0.4, armF: -8 }, { weapon: -40, lean: -0.5 }],
    atk3: [{ weapon: 30, crouch: 0.4 }, { weapon: -70, lean: -0.8, armF: -10 }, { weapon: -60, lean: -0.6 }],
    atk4: [{ weapon: -60, lean: -0.6 }, { weapon: 46, lean: 1.6, armF: 16 }, { weapon: 50, lean: 1.4 }],
    airN: [{ weapon: 30, jumpLift: 1, lean: 0.8 }, { weapon: 40, jumpLift: 1, lean: 1 }],
    airM: [{ weapon: -40, jumpLift: 1, lean: 0.8 }, { weapon: 34, jumpLift: 1, lean: 1.2 }],
    dashAtk: [{ weapon: -40, lean: 1 }, { weapon: 40, lean: 1.6 }],
    hold: [{ weapon: -18, armF: -14 }],
    pummel: [{ weapon: -18, armF: -14, lean: 0.8 }, { weapon: -18, armF: -6, lean: 1 }],
    throw: [{ weapon: 20, lean: 1.4, armF: 18 }, { weapon: 40, lean: 1.6 }],
    special: [{ weapon: -80, lean: -1 }, { weapon: 20, lean: 1.2 }, { weapon: 120, lean: 1.8 }],
    hit: [{ weapon: -18, lean: -1, headTilt: 1 }, { weapon: -18, lean: -0.8 }],
    knock: [{ lying: true }, { lying: true }],
    down: [{ lying: true }],
    wake: [{ crouch: 1, weapon: -18 }, { weapon: -18 }],
    defeat: [{ lying: true }],
    guard: [{ weapon: -60, crouch: 0.5, lean: -0.4 }],
  };
  for (const [name, arr] of Object.entries(guanyuPoses)) {
    arr.forEach((p, i) => {
      const key = `gy_${name}_${i}`;
      const ctx = cv(scene, key, FW, FH);
      drawGuanyu(ctx, FW, FH, p, i);
      finish(scene, key);
    });
  }
  const enemyKinds: ('sword' | 'spear' | 'archer' | 'brute' | 'yujin')[] = ['sword', 'spear', 'archer', 'brute', 'yujin'];
  const ePoses: Record<string, PoseParams> = {
    idle: { weapon: -14 }, walk0: { weapon: -14, legA: 10, legB: -10 }, walk1: { weapon: -14, legA: -10, legB: 10 },
    wind: { weapon: -52, lean: -0.6 }, strike: { weapon: 30, lean: 1.2 }, rec: { weapon: 10, lean: 0.4 },
    windb: { weapon: -52, lean: -0.6 }, strikeb: { weapon: 30, lean: 1.2 }, recb: { weapon: 10, lean: 0.4 },
    aim: { weapon: 0, draw: 0 }, hold: { weapon: 0, draw: 1 }, loose: { weapon: 0, draw: 0.5 },
    windB: { weapon: -60, lean: -0.8 }, swingB: { weapon: 44, lean: 1.6 }, recB: { weapon: 20, lean: 0.6, crouch: 0.6 },
    hit: { lean: -1 }, knock: { lying: true }, down: { lying: true }, wake: { crouch: 1 },
    charge: { weapon: 20, lean: 1.6, legA: 16, legB: -16 }, chargeb: { weapon: 20, lean: 1.6, legA: -16, legB: 16 }, leap: { jumpLift: 1, weapon: 40 }, land: { crouch: 1, weapon: 10 },
    signal: { weapon: -90, lean: -0.4 }, guard: { weapon: -50, crouch: 0.5 },
  };
  for (const k of enemyKinds) {
    for (const [pn, p] of Object.entries(ePoses)) {
      const key = `${k}_${pn}`;
      const ctx = cv(scene, key, FW, FH);
      drawSoldier(ctx, FW, FH, k, p, 0);
      finish(scene, key);
      const key2 = `${k}_${pn}b`;
      const ctx2 = cv(scene, key2, FW, FH);
      drawSoldier(ctx2, FW, FH, k, p, 1);
      finish(scene, key2);
    }
  }
  // props
  for (const pr of ['crate', 'barrel', 'bun', 'chicken', 'heal', 'fire']) {
    const ctx = cv(scene, `prop_${pr}`, 64, 56);
    drawProp(ctx, pr, 64, 56);
    finish(scene, `prop_${pr}`);
  }
  // shadow, effects, arrow, deck, go
  {
    const ctx = cv(scene, 'fx_shadow', 72, 20);
    const sg = ctx.createRadialGradient(36, 10, 2, 36, 10, 30);
    sg.addColorStop(0, 'rgba(0,0,0,0.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(36, 10, 30, 8, 0, 0, 7); ctx.fill();
    finish(scene, 'fx_shadow');
    const s2 = cv(scene, 'fx_spark', 64, 64);
    s2.strokeStyle = '#ffe27a'; s2.lineWidth = 4; s2.lineCap = 'round';
    s2.beginPath(); s2.moveTo(32, 4); s2.lineTo(32, 60); s2.moveTo(4, 32); s2.lineTo(60, 32); s2.stroke();
    s2.strokeStyle = '#ff6a2a'; s2.lineWidth = 2.5; s2.beginPath(); s2.moveTo(12, 12); s2.lineTo(52, 52); s2.moveTo(52, 12); s2.lineTo(12, 52); s2.stroke();
    s2.fillStyle = '#fff'; s2.beginPath(); s2.arc(32, 32, 4, 0, 7); s2.fill();
    finish(scene, 'fx_spark');
    // hit flash overlay (white silhouette flash)
    const fl = cv(scene, 'fx_flash', 64, 64);
    fl.fillStyle = 'rgba(255,255,255,0.85)'; fl.beginPath(); fl.arc(32, 32, 26, 0, 7); fl.fill();
    finish(scene, 'fx_flash');
    // dust puff for landings / dashes
    const du = cv(scene, 'fx_dust', 72, 28);
    du.fillStyle = 'rgba(210,190,160,0.5)';
    for (let i = 0; i < 5; i++) { du.beginPath(); du.arc(12 + i * 12, 16 - (i % 2) * 4, 5 - (i % 3), 0, 7); du.fill(); }
    finish(scene, 'fx_dust');
    const s3 = cv(scene, 'fx_arc', 150, 90);
    s3.strokeStyle = 'rgba(255,226,122,0.95)'; s3.lineWidth = 9; s3.lineCap = 'round';
    s3.beginPath(); s3.arc(20, 80, 110, -1.25, -0.25); s3.stroke();
    s3.strokeStyle = 'rgba(255,110,40,0.7)'; s3.lineWidth = 4;
    s3.beginPath(); s3.arc(20, 80, 98, -1.2, -0.3); s3.stroke();
    finish(scene, 'fx_arc');
    const ar = cv(scene, 'fx_arrow', 40, 10);
    ar.strokeStyle = '#8a6a3a'; ar.lineWidth = 3; ar.beginPath(); ar.moveTo(2, 5); ar.lineTo(28, 5); ar.stroke();
    ar.fillStyle = '#d7dee9'; ar.beginPath(); ar.moveTo(28, 0); ar.lineTo(40, 5); ar.lineTo(28, 10); ar.closePath(); ar.fill();
    ar.fillStyle = '#c0392b'; ar.fillRect(4, 2, 6, 6); // fletching
    finish(scene, 'fx_arrow');
    const go = cv(scene, 'fx_go', 120, 60);
    go.fillStyle = 'rgba(20,60,30,0.9)'; go.beginPath(); go.moveTo(8, 8); go.lineTo(78, 8); go.lineTo(78, 0); go.lineTo(118, 30); go.lineTo(78, 60); go.lineTo(78, 52); go.lineTo(8, 52); go.closePath(); go.fill();
    go.fillStyle = '#37d67a'; go.beginPath(); go.moveTo(11, 11); go.lineTo(76, 11); go.lineTo(76, 4); go.lineTo(112, 30); go.lineTo(76, 56); go.lineTo(76, 49); go.lineTo(11, 49); go.closePath(); go.fill();
    go.fillStyle = '#0d3a20'; go.font = 'bold 24px sans-serif'; go.textAlign = 'center'; go.fillText('GO', 46, 40);
    finish(scene, 'fx_go');
    const warn = cv(scene, 'fx_warn', 150, 60);
    warn.fillStyle = 'rgba(255,40,30,0.34)'; warn.beginPath(); warn.ellipse(75, 30, 70, 22, 0, 0, 7); warn.fill();
    warn.strokeStyle = '#ff3b2a'; warn.lineWidth = 3; warn.setLineDash([8, 6]); warn.beginPath(); warn.ellipse(75, 30, 66, 19, 0, 0, 7); warn.stroke();
    warn.setLineDash([]); warn.fillStyle = 'rgba(255,200,150,0.8)'; warn.font = 'bold 16px sans-serif'; warn.textAlign = 'center'; warn.fillText('!', 75, 36);
    finish(scene, 'fx_warn');
  }
  // deck strip + river + sky built as big canvases
  {
    const ctx = cv(scene, 'deck_tile', 256, 320);
    ctx.fillStyle = '#3a2a16'; ctx.fillRect(0, 0, 256, 320);
    for (let y = 0; y < 320; y += 32) {
      const g = ctx.createLinearGradient(0, y, 0, y + 32);
      g.addColorStop(0, '#7a5a34'); g.addColorStop(0.15, '#93714a'); g.addColorStop(0.6, '#5e4125'); g.addColorStop(1, '#412c17');
      ctx.fillStyle = g; ctx.fillRect(0, y + 1, 256, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, y, 256, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      for (let x = 24; x < 256; x += 64) ctx.fillRect(x, y + 4, 2, 24);
      ctx.fillStyle = 'rgba(255,220,150,0.12)'; ctx.fillRect(0, y + 2, 256, 3);
      // grain
      ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 1;
      for (let k = 0; k < 3; k++) { const gy2 = y + 8 + k * 8; ctx.beginPath(); ctx.moveTo(0, gy2); ctx.quadraticCurveTo(128, gy2 + 2, 256, gy2); ctx.stroke(); }
    }
    // scorch + blood-worn patches
    ctx.fillStyle = 'rgba(10,8,6,0.38)';
    ctx.beginPath(); ctx.ellipse(70, 250, 48, 17, 0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(190, 120, 54, 16, -0.2, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(120,20,12,0.20)';
    ctx.beginPath(); ctx.ellipse(140, 200, 26, 10, 0.2, 0, 7); ctx.fill();
    // iron chain links across the seam
    ctx.strokeStyle = '#23262e'; ctx.lineWidth = 5;
    for (let x = 8; x < 256; x += 32) { ctx.beginPath(); ctx.ellipse(x, 310, 10, 6, 0, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
    for (let x = 8; x < 256; x += 32) { ctx.beginPath(); ctx.ellipse(x, 309, 10, 6, 0, -1.2, 0.4); ctx.stroke(); }
    finish(scene, 'deck_tile');
    const hull = cv(scene, 'deck_hull', 256, 90);
    hull.fillStyle = '#241a10'; hull.fillRect(0, 0, 256, 90);
    hull.fillStyle = '#4e351d'; hull.fillRect(0, 0, 256, 26);
    hull.fillStyle = 'rgba(255,140,60,0.16)'; hull.fillRect(0, 0, 256, 8);
    hull.fillStyle = '#171008';
    for (let x = 12; x < 256; x += 42) { hull.fillRect(x, 30, 14, 40); hull.fillStyle = 'rgba(255,150,70,0.10)'; hull.fillRect(x, 30, 14, 5); hull.fillStyle = '#171008'; }
    finish(scene, 'deck_hull');
    const r = cv(scene, 'river', 512, 200);
    const rg = r.createLinearGradient(0, 0, 0, 200);
    rg.addColorStop(0, '#0d1a2e'); rg.addColorStop(0.5, '#152a44'); rg.addColorStop(1, '#0a1424');
    r.fillStyle = rg; r.fillRect(0, 0, 512, 200);
    // burning reflections
    for (let i = 0; i < 26; i++) {
      const x = (i * 89) % 512, w = 8 + (i % 5) * 6;
      r.fillStyle = `rgba(255,${100 + (i % 4) * 20},40,${0.05 + (i % 3) * 0.03})`;
      r.fillRect(x, 30 + (i % 7) * 20, w, 26);
    }
    r.strokeStyle = 'rgba(255,140,60,0.22)'; r.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = 12 + i * 14; r.beginPath(); for (let x = 0; x <= 512; x += 32) { const yy = y + Math.sin((x + i * 60) * 0.05) * 3; x === 0 ? r.moveTo(x, yy) : r.lineTo(x, yy); } r.stroke(); }
    r.fillStyle = 'rgba(255,110,30,0.10)'; r.fillRect(0, 0, 512, 26);
    finish(scene, 'river');
    const sk = cv(scene, 'skyfire', 1024, 220);
    const sg = sk.createLinearGradient(0, 0, 0, 220);
    sg.addColorStop(0, '#0a0e1a'); sg.addColorStop(0.45, '#33180f'); sg.addColorStop(0.72, '#8a3a12'); sg.addColorStop(0.9, '#c05a1a'); sg.addColorStop(1, '#2a140c');
    sk.fillStyle = sg; sk.fillRect(0, 0, 1024, 220);
    // smoke banks
    for (let i = 0; i < 8; i++) {
      const x = (i * 173) % 1024;
      sk.fillStyle = `rgba(20,12,10,${0.35 + (i % 3) * 0.1})`;
      sk.beginPath(); sk.ellipse(x, 130 + (i % 4) * 12, 120, 26, 0, 0, 7); sk.fill();
    }
    for (let i = 0; i < 110; i++) {
      const x = (i * 137) % 1024, y = 118 + ((i * 71) % 92), rr = 1 + (i % 3);
      sk.fillStyle = `rgba(255,${120 + (i % 60)},40,${0.25 + (i % 5) * 0.1})`;
      sk.beginPath(); sk.arc(x, y, rr, 0, 7); sk.fill();
    }
    sk.fillStyle = '#05070c';
    for (const [sx, sw] of [[80, 150], [380, 200], [720, 170]] as const) {
      sk.fillRect(sx, 150, sw, 40);
      sk.fillRect(sx + sw / 2 - 4, 90, 8, 70);
      sk.fillStyle = 'rgba(255,110,30,0.75)'; sk.fillRect(sx + 10, 148, sw - 20, 4);
      sk.fillStyle = '#05070c';
    }
    finish(scene, 'skyfire');
    const rail = cv(scene, 'rail', 256, 60);
    rail.fillStyle = '#33220f'; rail.fillRect(0, 40, 256, 12);
    rail.fillStyle = '#6b4a28';
    for (let x = 8; x < 256; x += 32) rail.fillRect(x, 8, 8, 36);
    rail.fillStyle = '#7a5a34'; rail.fillRect(0, 0, 256, 9);
    rail.fillStyle = 'rgba(255,170,90,0.25)'; rail.fillRect(0, 0, 256, 2);
    rail.fillStyle = '#2b2f3a';
    for (let x = 8; x < 256; x += 32) { rail.beginPath(); rail.arc(x + 4, 4, 2.4, 0, 7); rail.fill(); }
    finish(scene, 'rail');
    const mast = cv(scene, 'mast', 120, 300);
    mast.fillStyle = 'rgba(0,0,0,0.3)'; mast.beginPath(); mast.ellipse(60, 292, 40, 8, 0, 0, 7); mast.fill();
    mast.fillStyle = '#4a2f1a'; mast.fillRect(52, 0, 16, 300);
    mast.fillStyle = '#6b4a28'; mast.fillRect(52, 0, 5, 300);
    mast.fillStyle = 'rgba(255,170,90,0.2)'; mast.fillRect(63, 0, 5, 300);
    mast.fillStyle = '#8a1f16'; mast.fillRect(10, 30, 100, 56);
    mast.fillStyle = '#a82a1e'; mast.fillRect(10, 30, 100, 10);
    mast.fillStyle = '#e8dcc0'; mast.font = 'bold 26px serif'; mast.textAlign = 'center'; mast.fillText('曹', 60, 68);
    mast.strokeStyle = '#5a1410'; mast.lineWidth = 2; mast.strokeRect(10.5, 30.5, 99, 55);
    mast.fillStyle = 'rgba(255,110,30,0.55)'; mast.fillRect(10, 86, 100, 8);
    finish(scene, 'mast');
    const chain = cv(scene, 'deck_chain', 256, 40);
    chain.clearRect(0, 0, 256, 40);
    chain.strokeStyle = '#23262e'; chain.lineWidth = 6;
    for (let x = 12; x < 256; x += 30) { chain.beginPath(); chain.ellipse(x, 20, 11, 7, 0, 0, 7); chain.stroke(); }
    chain.strokeStyle = 'rgba(255,255,255,0.20)'; chain.lineWidth = 1.6;
    for (let x = 12; x < 256; x += 30) { chain.beginPath(); chain.ellipse(x, 19, 11, 7, 0, -1.1, 0.5); chain.stroke(); }
    finish(scene, 'deck_chain');
  }
}

export const GY_ANIMS: Record<string, { frames: string[]; fps: number; loop?: boolean }> = {
  idle: { frames: ['gy_idle_0', 'gy_idle_1', 'gy_idle_2', 'gy_idle_3'], fps: 6, loop: true },
  walk: { frames: ['gy_walk_0', 'gy_walk_1', 'gy_walk_2', 'gy_walk_3'], fps: 10, loop: true },
  dash: { frames: ['gy_dash_0', 'gy_dash_1'], fps: 14, loop: true },
  jump: { frames: ['gy_jump_0'], fps: 8 }, air: { frames: ['gy_air_0'], fps: 8 },
  land: { frames: ['gy_land_0'], fps: 10 },
  atk1: { frames: ['gy_atk1_0', 'gy_atk1_1', 'gy_atk1_2'], fps: 16 },
  atk2: { frames: ['gy_atk2_0', 'gy_atk2_1', 'gy_atk2_2'], fps: 16 },
  atk3: { frames: ['gy_atk3_0', 'gy_atk3_1', 'gy_atk3_2'], fps: 15 },
  atk4: { frames: ['gy_atk4_0', 'gy_atk4_1', 'gy_atk4_2'], fps: 13 },
  airN: { frames: ['gy_airN_0', 'gy_airN_1'], fps: 14 },
  airM: { frames: ['gy_airM_0', 'gy_airM_1'], fps: 14 },
  dashAtk: { frames: ['gy_dashAtk_0', 'gy_dashAtk_1'], fps: 13 },
  hold: { frames: ['gy_hold_0'], fps: 6, loop: true },
  pummel: { frames: ['gy_pummel_0', 'gy_pummel_1'], fps: 10 },
  throw: { frames: ['gy_throw_0', 'gy_throw_1'], fps: 12 },
  special: { frames: ['gy_special_0', 'gy_special_1', 'gy_special_2'], fps: 13 },
  hit: { frames: ['gy_hit_0', 'gy_hit_1'], fps: 12 },
  knock: { frames: ['gy_knock_0'], fps: 8 }, down: { frames: ['gy_down_0'], fps: 6 },
  wake: { frames: ['gy_wake_0', 'gy_wake_1'], fps: 8 },
  defeat: { frames: ['gy_defeat_0'], fps: 4 }, guard: { frames: ['gy_guard_0'], fps: 8 },
};
