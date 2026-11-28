/**
 * Keyboard with short buffering, double-tap dash, J+K chord priority, focus-loss clear.
 * Buffered presses (jBuf/kBuf) survive across fixed-tick substeps so a tap is never
 * lost when the frame runs several 60Hz simulation steps.
 */
export interface InputState {
  left: boolean; right: boolean; up: boolean; down: boolean;
  jDown: boolean; kDown: boolean; jPressed: boolean; kPressed: boolean;
  enterPressed: boolean; pausePressed: boolean; mutePressed: boolean;
  jBuf: number; kBuf: number; lastTapLeft: number; lastTapRight: number;
  dashDir: 1 | -1 | 0; time: number;
}
export function createInput(): InputState {
  return { left: false, right: false, up: false, down: false, jDown: false, kDown: false, jPressed: false, kPressed: false, enterPressed: false, pausePressed: false, mutePressed: false, jBuf: -9, kBuf: -9, lastTapLeft: -9, lastTapRight: -9, dashDir: 0, time: 0 };
}
const keymap: Record<string, string> = {
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  j: 'j', J: 'j', z: 'j', Z: 'j',
  k: 'k', K: 'k', x: 'k', X: 'k',
  Enter: 'enter', ' ': 'enter',
  p: 'pause', P: 'pause', Escape: 'pause',
  m: 'mute', M: 'mute',
};
/** Buffered attack/jump presses: direct edge OR a tap within the last 160ms. */
export function jFresh(input: InputState): boolean {
  return input.jPressed || (input.time - input.jBuf < 0.16);
}
export function kFresh(input: InputState): boolean {
  return input.kPressed || (input.time - input.kBuf < 0.16);
}
/** Consume buffered presses after the simulation has acted on them. */
export function consumeAttack(input: InputState) {
  input.jPressed = false; input.jBuf = -9;
}
export function consumeJump(input: InputState) {
  input.kPressed = false; input.kBuf = -9;
}
export function consumeChord(input: InputState) {
  input.jPressed = false; input.kPressed = false; input.jBuf = -9; input.kBuf = -9;
}
export function attachKeyboard(input: InputState, onFirstGesture: () => void) {
  let gestured = false;
  const gesture = () => { if (!gestured) { gestured = true; onFirstGesture(); } };
  window.addEventListener('keydown', (e) => {
    gesture();
    if (e.repeat) { if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault(); return; }
    const k = keymap[e.key];
    if (!k) return;
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault();
    const now = input.time;
    if (k === 'left') { input.left = true; if (now - input.lastTapLeft < 0.28) input.dashDir = -1; input.lastTapLeft = now; }
    if (k === 'right') { input.right = true; if (now - input.lastTapRight < 0.28) input.dashDir = 1; input.lastTapRight = now; }
    if (k === 'up') input.up = true;
    if (k === 'down') input.down = true;
    if (k === 'j') { input.jDown = true; input.jPressed = true; input.jBuf = now; }
    if (k === 'k') { input.kDown = true; input.kPressed = true; input.kBuf = now; }
    if (k === 'enter') input.enterPressed = true;
    if (k === 'pause') input.pausePressed = true;
    if (k === 'mute') input.mutePressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const k = keymap[e.key];
    if (!k) return;
    if (k === 'left') input.left = false;
    if (k === 'right') input.right = false;
    if (k === 'up') input.up = false;
    if (k === 'down') input.down = false;
    if (k === 'j') input.jDown = false;
    if (k === 'k') input.kDown = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = input.jDown = input.kDown = false;
    input.dashDir = 0;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { input.left = input.right = input.up = input.down = input.jDown = input.kDown = false; input.dashDir = 0; }
  });
}
