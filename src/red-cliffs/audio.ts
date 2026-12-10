import type { Event } from './run'

// Original synthesized score and foley. Nothing downloads or plays before a gesture.
export class Sound {
  private context?: AudioContext
  private output?: GainNode
  private next = 0
  private beat = 0
  private muted = false
  unlock() {
    try {
      if (!this.context) {
        this.context = new AudioContext(); this.output = this.context.createGain()
        this.output.gain.value = this.muted ? 0 : .45; this.output.connect(this.context.destination)
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined)
    } catch { /* No Web Audio: play silently. */ }
  }
  mute(on: boolean) {
    this.muted = on
    if (this.output && this.context) this.output.gain.setTargetAtTime(on ? 0 : .45,this.context.currentTime,.025)
  }
  private tone(hz: number, duration: number, channel: OscillatorType, level: number, end = hz) {
    const ctx = this.context
    if (!ctx || !this.output || this.muted || ctx.state !== 'running') return
    const now = ctx.currentTime; const o=ctx.createOscillator(), g=ctx.createGain()
    o.type=channel; o.frequency.setValueAtTime(hz,now); o.frequency.exponentialRampToValueAtTime(end,now+duration)
    g.gain.setValueAtTime(.0001,now); g.gain.exponentialRampToValueAtTime(level,now+.016); g.gain.exponentialRampToValueAtTime(.0001,now+duration)
    o.connect(g); g.connect(this.output); o.start(now); o.stop(now+duration+.02)
    o.onended = () => { o.disconnect(); g.disconnect() }
  }
  cue(event: Event['kind']) {
    if(event==='heavy'||event==='hazard') { this.tone(114,.25,'triangle',.3,37); this.tone(805,.13,'square',.06,94) }
    if(event==='hit') this.tone(218,.085,'triangle',.21,67)
    if(event==='windup') this.tone(135,.19,'sine',.12,254)
    if(event==='resist') this.tone(375,.13,'triangle',.14,301)
    if(event==='heal'||event==='clear'||event==='medal') { this.tone(313,.16,'sine',.16,520); this.tone(783,.24,'sine',.12,1046) }
    if(event==='phase'||event==='victory') { this.tone(88,.63,'triangle',.16,66); this.tone(440,.53,'sine',.13,659) }
  }
  music(boss: boolean) {
    const ctx = this.context
    if (!ctx || this.muted || ctx.state !== 'running' || ctx.currentTime < this.next) return
    const beat = this.beat++ % 16
    this.next = ctx.currentTime + (boss ? .225 : .36)
    if (beat % 4 === 0 || (boss && beat % 4 === 3)) this.tone(boss?87:67,.2,'triangle',.15,34)
    const notes = boss ? [130.8,155.6,130.8,116.5,103.8,155.6,174.6,116.5] : [146.8,220,196,174.6,146.8,261.6,220,174.6]
    if (boss || beat % 2 === 0) this.tone(notes[boss ? beat%8 : Math.floor(beat/2)] ?? 147,.3,'sine',.10)
  }
}
