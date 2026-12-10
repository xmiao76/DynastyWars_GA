import type { Input } from '../../src/red-cliffs/controls'
import type { Run } from '../../src/red-cliffs/run'

export function plan(run: Run, moves: Record<string,{ start: number; active: number; lane: number }>): Input {
  const h=run.hero, target=run.grip ?? run.enemies.filter(f=>f.hp>0 && !f.entry).sort((a,b)=>(Math.abs(a.x-h.x)+Math.abs(a.y-h.y)*2)-(Math.abs(b.x-h.x)+Math.abs(b.y-h.y)*2))[0]
  const idle={x:0,y:0}
  if (run.intro || h.down || h.stun) return idle
  if (run.go) return {x:1,y:0}
  const heal = run.props.find(p=>!p.gone && ['bun','chicken'].includes(p.kind) && h.hp < h.maxHp-48)
  if (heal && !h.action) return {x:Math.abs(heal.x-h.x)>11?Math.sign(heal.x-h.x):0,y:Math.abs(heal.y-h.y)>7?Math.sign(heal.y-h.y):0}
  if (!target) return idle
  const dx=target.x-h.x, dy=target.y-h.y, action=target.action
  const spec=action && moves[action.name]
  if (run.grip) return {...idle,x:h.face,action:'strike'}
  if (!h.action && action && spec && action.t<spec.start+spec.active && Math.abs(h.y-action.lane)<=spec.lane+6) {
    return {x:0,y:action.lane > (run.deck.min+run.deck.max)/2 ? -1 : 1}
  }
  if (Math.abs(dy)>10 || Math.abs(dx)>93 || (h.face!==Math.sign(dx) && Math.abs(dx)>10)) return {x:Math.abs(dx)>87 || h.face!==Math.sign(dx)?Math.sign(dx):0,y:Math.abs(dy)>7?Math.sign(dy):0}
  return {...idle,action:'strike'}
}
