import { expect, it } from 'vitest'
import { score } from '../../src/red-cliffs/records'
import { MOVES, Run } from '../../src/red-cliffs/run'
import { plan } from './planner'

it.each([['arcade',0],['remix',123],['remix',456]] as const)('clears all six decks in %s / seed %i by reading tells and using ordinary inputs', (mode,seed)=>{
  const r=new Run(mode,seed)
  const decks=new Set<number>(), phases=new Set<number>()
  for(let i=0;i<60*60*18 && r.status!=='victory';i++) {
    if(r.status==='defeat') r.continue()
    r.step(plan(r,MOVES)); decks.add(r.deckIndex); phases.add(r.phase)
    const active=r.enemies.filter(f=>f.action && f.hp>0)
    const ranged=active.filter(f=>f.action && MOVES[f.action.name].ranged).length
    expect(ranged).toBeLessThanOrEqual(1);expect(active.length-ranged).toBeLessThanOrEqual(2)
  }
  const evidence = { mode, seed, status:r.status, seconds:Math.round(r.stats.ticks/60), continues:r.continues, score:score(r.stats), hp:r.hero.hp, deck:r.deckIndex, phase:r.phase, remaining:r.enemies.filter(f=>f.hp>0).map(f=>({role:f.role,hp:f.hp,x:f.x,y:f.y})), hero:[r.hero.x,r.hero.y], medals:r.stats.medals }
  console.log('Input-driven route:',JSON.stringify(evidence))
  expect(r.status).toBe('victory'); expect([...decks]).toEqual([0,1,2,3,4,5]); expect([...phases]).toEqual([1,2,3]); expect(r.continues).toBeLessThan(6)
})
