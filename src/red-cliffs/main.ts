import './style.css'
import { Clock, Controls } from './controls'
import type { Input } from './controls'
import { MOVES, Run } from './run'
import type { Mode } from './fleet'
import { MEDALS, rank, Records, score, scoreParts } from './records'
import type { Medal } from './records'
import { Sound } from './audio'
import { launch } from './stage'

const get = (id: string) => document.getElementById(id)!
const panel = get('panel'), hud = get('hud'), mute = get('mute'), pause = get('pause')
const clock = new Clock(), controls = new Controls(), sound = new Sound()
let storage: Storage | undefined
try { storage = window.localStorage } catch { /* Disabled storage. */ }
const records = new Records(storage)
let run: Run | undefined
let screen: 'loading' | 'title' | 'ready' | 'playing' | 'pause' | 'defeat' | 'results' | 'error' = 'loading'
const buttons: Record<string, () => void> = {}
const practice = import.meta.env.DEV
let drive: ((r: Run, moves: typeof MOVES) => Input) | undefined
let batch = 1
if (import.meta.env.DEV && new URLSearchParams(location.search).get('verify') === '1') {
  void import('./dev-bridge').then(({exposeVerifier})=>exposeVerifier({ read:()=>run, drive:(planner,frames=1)=>{ drive=planner; batch=frames } }))
}
const help = `<dl><dt>WASD / Arrows</dt><dd>Move · double-tap left or right to dash</dd><dt>J</dt><dd>Strike · chain on hit · during dash, knock down</dd><dt>K, then J</dt><dd>Jump, then chop or moving slash</dd><dt>Close + J</dt><dd>Grab automatically on approach; J pummels</dd><dt>Direction + J</dt><dd>Throw a held enemy through the line</dd><dt>J + K</dt><dd>Dragon Cleave · 青龙斩 · costs HP on hit</dd><dt>P / Esc · M</dt><dd>Pause · mute</dd></dl>`
function button(name: string, fn: () => void) {
  const id = `b${Object.keys(buttons).length}`; buttons[id] = fn
  return `<button type="button" data-action="${id}">${name}</button>`
}
function show(next: typeof screen, content = '', center = false) {
  screen = next; clock.clear(); controls.clear()
  panel.hidden = next === 'playing'; hud.hidden = !(next === 'playing' || next === 'pause'); pause.hidden = hud.hidden
  panel.classList.toggle('center',center)
  if (!panel.hidden) {
    panel.innerHTML = content
    panel.querySelector('button')?.focus({preventScroll:true})
  } else if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
function options(build: () => string) { for (const k of Object.keys(buttons)) delete buttons[k]; return `<div class="buttons">${build()}</div>` }
function title() {
  run = undefined
  show('title',`<article class="card title"><p class="eyebrow">THE BATTLE OF RED CLIFFS &nbsp; / &nbsp; 208 CE</p><h1>RED CLIFFS<br><em>ABLAZE</em></h1><p class="han" lang="zh-Hans">赤壁烽火</p><p>Cross the burning fleet as Guan Yu.<br>Challenge Yu Jin on the command deck.</p>${options(()=>button('Enter the Fleet ↵',ready))}</article>`)
}
function seed() { const array = new Uint32Array(1); crypto.getRandomValues(array); return array[0] ?? 1 }
function start(mode: Mode, value = 0, drill = false) {
  run = new Run(mode,value,drill); show('playing'); paintHud()
}
function ready() {
  run = undefined
  show('ready',`<article class="card"><p class="eyebrow">YOUR WARRIOR · CONTROLS</p><h2>Guan Yu · 关羽</h2>${help}${options(()=>button('Start Arcade ↵',()=>start('arcade'))+button('Start Remix',()=>start('remix',seed()))+(practice ? button('Practice',()=>start('arcade',0,true)) : '')+button('Title',title))}</article>`)
}
function retry(r: Run) { start(r.mode,r.seed,r.training) }
function doPause() {
  if (screen==='pause') { show('playing'); return }
  if (screen!=='playing' || !run) return
  const r = run
  show('pause',`<article class="card"><p class="eyebrow">${r.deck.name.toUpperCase()} / ${r.deck.chinese}</p><h2>Paused</h2>${help}${options(()=>button('Resume ↵',()=>show('playing'))+button('Restart Run',()=>retry(r))+button('Title',title))}</article>`,true)
}
function lose(r: Run) {
  show('defeat',`<article class="card"><p class="eyebrow">${r.deck.name.toUpperCase()} / ${r.deck.chinese}</p><h2>Guan Yu has fallen</h2><p>Continue from the start of this deck with full health. Points and medals earned on this failed attempt are rolled back.</p><p class="muted-copy">Continues used: ${r.continues}</p>${options(()=>button('Continue ↵',()=>{r.continue();show('playing');paintHud()})+button('Retry',()=>retry(r))+button('Title',title))}</article>`,true)
}
const number = (n: number) => n.toLocaleString('en-US')
function time(ticks: number) { const secs = Math.floor(ticks/60); return `${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}` }
function modeLabel(r: Run) { return r.training ? 'PRACTICE' : r.mode === 'arcade' ? 'ARCADE' : `REMIX · SEED ${r.seed >>> 0}` }
function results(r: Run) {
  records.finish(r.mode,r.seed,r.stats,r.continues)
  const grade = rank(r.stats), best = records.best(r.mode,r.seed)
  const totals = Object.entries(scoreParts(r.stats)).map(([label,n])=>`<span>${label}: <b>${number(n)}</b></span>`).join('')
  const medals = (Object.keys(MEDALS) as Medal[]).map(k=>`<li>${r.stats.medals[k]?'✓':'○'} <b>${MEDALS[k].name}</b> <small>${MEDALS[k].detail}${records.medals[k]&&!r.stats.medals[k]?' (previously earned)':''}</small></li>`).join('')
  show('results',`<article class="card"><p class="eyebrow">VICTORY · ${modeLabel(r)}</p><h2>Yu Jin defeated · Rank ${grade.name}</h2><p><b>${number(score(r.stats))}</b> points &nbsp;·&nbsp; ${time(r.stats.ticks)} &nbsp;·&nbsp; Best combo ${r.stats.combo} &nbsp;·&nbsp; Continues ${r.continues}</p><div class="score-row">${totals}</div><p class="muted-copy">Personal best: ${best === undefined ? '—' : number(best)}${r.mode==='arcade'&&r.continues?' (continued run not eligible)':''} · ${grade.next ? `Rank ${grade.next[0]} at ${number(grade.next[1])}` : 'Top rank'}</p><ul>${medals}</ul>${options(()=>r.mode==='remix'?button('Retry This Seed ↵',()=>retry(r))+button('New Seed',()=>start('remix',seed()))+button('Retry Arcade',()=>start('arcade'))+button('Title',title):button('Retry Arcade ↵',()=>retry(r))+button('Play Remix',()=>start('remix',seed()))+button('Title',title))}</article>`,true)
}
const bar = (hp: number, max: number) => `<span class="bar" role="meter" aria-label="Health" aria-valuemin="0" aria-valuenow="${hp}" aria-valuemax="${max}"><b style="width:${100*hp/max}%"></b></span>`
let lastHud = ''
function paintHud() {
  if (!run) return
  const r=run, h=r.hero, boss=r.enemies.find(f=>f.role==='boss'), foe=boss ?? r.lastEnemy
  const html = `<div class="hud-left"><b>Guan Yu · 关羽</b>${bar(h.hp,h.maxHp)}<div class="hud-meta"><span>HP ${h.hp} / ${h.maxHp}</span><span>COMBO ${r.combo}</span></div></div><div class="hud-mid"><span class="hud-label">${modeLabel(r)} · ${r.deckIndex+1} / 6</span><br><b>${r.deck.name} · ${r.deck.chinese}</b></div><div class="hud-right">${foe?`<b>${r.enemyName(foe)}</b>${bar(foe.hp,foe.maxHp)}`:'<span class="hud-label">SCORE</span>'}<div class="hud-meta"><span>${boss?`PHASE ${r.phase}`:time(r.stats.ticks)}</span><b>${number(score(r.stats))}</b></div></div>`
  if (html !== lastHud) { hud.innerHTML = html; lastHud = html }
  const phase = r.travel ? 'travel' : r.intro > 0 ? 'intro' : 'combat'
  if (hud.dataset.phase !== phase) hud.dataset.phase = phase
}
function applyMute() { sound.mute(records.muted); mute.textContent = `M · Sound ${records.muted?'off':'on'}`; mute.setAttribute('aria-pressed',String(records.muted)) }
function toggleMute() { records.setMute(!records.muted); applyMute() }
applyMute()
const gameKeys = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyM','Enter','Escape','KeyP'])
window.addEventListener('keydown', e => {
  if (!gameKeys.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return
  if(e.code==='Enter' && e.target instanceof HTMLButtonElement && e.target !== mute && e.target !== pause) return
  e.preventDefault()
  if(e.repeat) return
  sound.unlock()
  if(e.code==='KeyM') { toggleMute(); return }
  if(e.code==='KeyP'||e.code==='Escape') { doPause(); return }
  if(e.code==='Enter' && !panel.hidden) { panel.querySelector('button')?.click(); return }
  if(screen==='playing') controls.down(e.code)
})
window.addEventListener('keyup',e=>controls.up(e.code))
const loseFocus = () => { controls.clear(); if(screen==='playing') doPause() }
window.addEventListener('blur',loseFocus)
document.addEventListener('visibilitychange',()=>{ if(document.hidden) loseFocus() })
panel.addEventListener('click',e=>{
  if (!(e.target instanceof Element)) return
  const id=e.target.closest('button')?.dataset.action
  if(id) { sound.unlock(); buttons[id]?.() }
})
mute.addEventListener('click',()=>{sound.unlock(); toggleMute()})
pause.addEventListener('click',doPause)
const loadMeter = get('fleet-load') as HTMLProgressElement
const loadCount = get('fleet-load-count')
let bootTimeout = 0
function bootError(message: string) {
  if (screen !== 'loading') return
  window.clearTimeout(bootTimeout)
  show('error',`<article class="card"><p class="eyebrow">LOAD ERROR</p><h2>The fleet could not load</h2><p id="fleet-load-error"></p><p>Reload from a local HTTP server or try a modern desktop browser with canvas support.</p>${options(()=>button('Reload',()=>location.reload()))}</article>`,true)
  get('fleet-load-error').textContent = message
}
function watchBoot() {
  window.clearTimeout(bootTimeout)
  bootTimeout = window.setTimeout(() => bootError('Artwork loading stopped responding.'),12000)
}
watchBoot()
try {
  launch(get('battlefield'), {
    current:()=>run,
    ready:()=>{ window.clearTimeout(bootTimeout); if(screen==='loading') title() },
    loading:(loaded,total)=>{
      if (screen !== 'loading') return
      loadMeter.max = total
      loadMeter.value = loaded
      loadCount.textContent = `${loaded} / ${total} images loaded`
      watchBoot()
    },
    failed:(asset)=>bootError(`Could not load ${asset}.`),
    update:(ms)=>{
      if(!run || screen!=='playing') return
      const r=run
      const events: Run['events'] = []
      clock.advance(ms,()=>{
        if (import.meta.env.DEV && drive) {
          for (let i=0; i<Math.min(120,Math.max(1,batch)) && r.status==='playing'; i++) {
            r.step(drive(r,MOVES)); events.push(...r.events)
          }
        } else {
          r.step(controls.sample()); events.push(...r.events)
          for(const e of r.events) sound.cue(e.kind)
        }
      })
      r.events = events
      sound.music(r.deckIndex===5); paintHud()
      if(r.status==='defeat') lose(r)
      if(r.status==='victory') results(r)
    },
  })
} catch { bootError('The canvas renderer could not start.') }
