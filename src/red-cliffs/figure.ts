import type { Fighter } from './run'
import { MOVES } from './run'
import { gradient, line, oval, path } from './scenery'

type Ctx = CanvasRenderingContext2D
type Point = readonly [number, number]
const palettes = {
  hero: ['#142d2e','#24564d','#68a280','#c69659','#422a22'],
  sword: ['#28252f','#54404a','#9a6463','#ac8157','#543733'],
  spear: ['#212b3b','#3f535d','#73918e','#ba925f','#524243'],
  archer: ['#312936','#674a43','#b48861','#d5aa74','#623737'],
  brute: ['#25282e','#3f4744','#85836b','#ba8c58','#5a3431'],
  boss: ['#331b29','#82363a','#cf7d61','#e6bb75','#75383a'],
} as const

export function shadow(c: Ctx, f: Fighter) {
  c.globalAlpha = Math.max(.13,1-f.z/110)*Math.max(0,1-Math.max(0,f.dead-48)/46)
  oval(c,'#070b10a0',f.x,f.y+1.5,f.role==='brute'?42:33,8)
  oval(c,'#090b0ecc',f.x,f.y,24,4.3)
  c.globalAlpha = 1
}

export function figure(c: Ctx, f: Fighter, tick: number, held = false) {
  if (f.entry || f.dead >= 94) return
  const [dark, mid, light, trim, rust] = palettes[f.role]
  const hero = f.role === 'hero', boss = f.role === 'boss', archer = f.role === 'archer', spear = f.role === 'spear', brute = f.role === 'brute'
  const size = brute ? 1.2 : boss ? 1.12 : hero ? 1 : .92
  const bob = f.moving ? 1.7 * Math.abs(Math.sin(f.motion * .19)) : Math.sin(tick*.067+f.id)*.7
  const gait = f.moving ? Math.sin(f.motion * (f.dash ? .29 : .19)) : 0
  const a = f.action
  const move = a && MOVES[a.name]
  const contact = a && move ? a.t >= move.start && a.t < move.start+move.active : false
  const startup = a && move ? Math.min(1,a.t/move.start) : 0
  const release = a && move ? Math.max(0,1-(a.t-move.start)/Math.max(10,move.active+move.end)) : 0
  const grounded = f.z === 0
  const head = (x: number, y: number) => {
    c.save(); c.translate(x,y)
    path(c,gradient(c,-22,-7,15,19,['#4b2522','#b36a49','#ecaf72','#9f573c']),'M-13 -9 Q-11 -21 0 -22 Q12 -21 15 -11 L14 -3 L22 3 L16 7 L16 12 L12 15 L7 22 L-6 16 L-11 8 L-15 4Z','#241a20',1.4)
    path(c,'#5a302a','M11 -6 L13 0 L18 3 L12 4 L10 8 L15 10 L9 11 L6 7Z')
    path(c,'#422421','M1 -8 L13 -10 L15 -7 L10 -6 L3 -3Z'); line(c,'#ffe0ac',.85,6,-4,12,-5); oval(c,'#291c20',10.5,-4.5,1.15,.93)
    path(c,'#cf8058','M-10 -5 Q-18 -10 -15 2 Q-12 9 -8 6Z','#683d2d'); line(c,'#f7b57788',1,-13,-3,-11,2,-8,1)
    if (hero || boss) {
      const end = hero ? 51 : 22
      path(c,gradient(c,-14,7,13,end,['#4e4237','#1b1b23','#0d161e'] ),`M-8 3 Q-2 9 5 7 Q8 5 14 10 Q13 20 5 ${end-2} L3 ${end+5} L0 ${end-2} L-2 ${end+2} Q-14 25 -8 3Z`,'#111418')
      for(let i=0;i<7;i++) line(c,i%3?'#826b5240':'#ae865c55',.7,-8+i*2,12,(-9+i*2)*.7,(end-8)*.66,(-8+i*2)*.45,end-(i%4)*3)
    } else if (brute) path(c,'#382e2a','M-10 2 L-6 6 L3 13 L16 11 L11 19 L-1 20 L-9 10Z')
    path(c,gradient(c,-14,-26,18,-4,[dark,light,mid,dark]), hero?'M-18 -9 Q-15 -18 -12 -24 L-9 -33 Q-3 -27 9 -29 L17 -16 L17 -9 Q-3 -13 -18 -9Z':'M-19 -7 Q-17 -30 -4 -29 Q9 -33 16 -21 L21 -10 L25 -7 L10 -8 Q-6 -5 -19 -7Z','#1b1920',1.65)
    line(c,trim,1.35,-16,-10,-2,-12,15,-10,21,-8)
    if (hero) path(c,mid,'M-12 -24 Q-26 -22 -28 -16 Q-24 -10 -44 -3 Q-26 -3 -22 -11 Q-19 -17 -13 -16Z','#141d23')
    if (boss) { path(c,trim,'M-3 -26 L3 -38 L10 -27 L6 -16Z','#432c23'); line(c,'#ffe3a3',1,2,-33,6,-25) }
    if (!hero) path(c,gradient(c,-15,-9,-6,14,[mid,light,dark]),'M-17 -8 L-10 -9 L-6 8 L-12 15 L-18 7Z','#442b27')
    c.restore()
  }
  const leg = (x: number, step: number, far: boolean) => {
    const fy = grounded ? -Math.max(0,step * .27) : -12 - Math.abs(step*.5)
    const knee = x*.5 + step*.63+6
    path(c,gradient(c,x-13,-43,knee+13,-6,[far?dark:mid,far?mid:light,dark]),`M${x-11} -46 Q${knee-16} -29 ${knee-8} -22 L${x+step-7} ${fy-8} L${x+step+5} ${fy-6} L${knee+8} -22 L${x+12} -47Z`,'#191b20',1.5)
    path(c,gradient(c,0,fy-16,0,fy+1,['#624735','#302c30','#181920']),`M${x+step-7} ${fy-15} L${x+step+7} ${fy-12} Q${x+step+9} ${fy-6} ${x+step+16} ${fy-5} L${x+step+18} ${fy-1} L${x+step+15} ${fy+2} L${x+step-9} ${fy+1}Z`,'#11161c',1.6)
    line(c,trim+'88',1,x+step-6,fy-11,x+step+7,fy-9)
  }
  c.save(); c.translate(f.x,f.y-f.z); c.scale(f.face*size,size)
  if (f.dead || f.thrown || f.down && f.z === 0) {
    const turn = f.thrown ? Math.min(.98,Math.abs(f.vx)*.08) : f.dead ? Math.min(1,f.dead/24) : .93
    c.translate(0,-54 * turn); c.rotate(-turn * 1.45); c.translate(0,54 * turn)
  }
  if (f.dead > 48) c.globalAlpha = 1-(f.dead-48)/46
  const lean = f.stun ? -7 : held ? -9 : a ? contact ? 12 : a.t < (move?.start ?? 0) ? -startup*8 : release*9 : gait*2
  leg(-12,-gait*22,true); leg(8,gait*22,false)
  c.translate(lean*.54,-bob)
  path(c,gradient(c,-26,-100,29,-34,[dark,mid,light,mid,dark]),`M-5 -101 Q-24 -102 -26 -83 L-17 -56 L-30 -22 L-19 -18 Q-5 -23 6 -28 L14 -19 Q22 -23 30 -26 L18 -56 L22 -77 Q22 -91 10 -98Z`,'#141a21',1.8)
  path(c,gradient(c,-19,-84,25,-20,[mid,dark,mid,light]),'M-14 -87 L-3 -78 L9 -58 L7 -39 L15 -23 L6 -26 L-10 -19 L-5 -45 L-15 -64Z','#171b24',1.1)
  for(let i=0;i<4;i++) line(c,i%2?'#101c24aa':`${light}83`,.85,-15+i*4,-55,-25+i*8,-24)
  path(c,gradient(c,-22,-95,22,-66,[trim,mid,dark,light]),'M-23 -84 L-17 -98 L-3 -100 L14 -96 L23 -86 L19 -72 L6 -64 L-14 -70Z','#252126',1.4)
  for(let row=0;row<4;row++) for(let col=0;col<6;col++) {
    const x = -18+col*6+row*.7, y=-91+row*6+Math.abs(col-3)*.9
    if (row===3 && (col===0 || col===5)) continue
    path(c,row%2?mid:light,`M${x} ${y} h6 v5 l-3 2 -3 -2Z`,dark,.8)
    line(c,trim+'88',.65,x+1,y+1,x+4,y+1)
  }
  path(c,'#332425','M-20 -60 L19 -60 L22 -52 L-20 -49Z','#1a2024',1.5)
  line(c,trim,1.3,-18,-58,19,-58); line(c,trim+'88',1,-19,-52,21,-54)
  oval(c,trim,4,-55,5,3.6); oval(c,'#603b2e',4,-55,3.2,2.2)
  if (archer) {
    path(c,rust,'M-32 -53 L-25 -107 L-15 -104 L-24 -49Z','#242022',1.5)
    for(let i=0;i<4;i++) line(c,'#cfaa7b',1,-27+i*3,-106,-28+i*3,-121)
  }
  const pole = hero || spear
  let hand: Point = held ? [24,-77] : [19,-66]
  let theta = hero ? -.96 : spear ? -.3 : -1.22
  if (a) {
    const swing = startup < 1 ? -startup*.57 : .1 + .68*(1-release)
    hand = [contact?43:22+(release*11), a.name==='rise'&&contact?-93:a.name==='chop'&&contact?-50:-71]
    theta = swing + (a.name==='rise' && contact?-.63:0)
    if (a.name === 'heavy' || a.name === 'chop' || a.name === 'crush') theta += startup < 1 ? -.68 : .18
    if (a.name === 'cleave') theta = startup < 1 ? -1.75 : -.12
    if (a.name === 'jab' || a.name === 'thrust') theta = contact ? -.04 : -.23
  }
  const arm = (start: Point,end: Point,far: boolean) => {
    const [sx,sy]=start, [ex,ey]=end; const mx=(sx+ex)*.5-2,my=(sy+ey)*.5+8
    line(c,'#1a1b21',far?13:15,sx,sy,mx,my,ex,ey)
    line(c,far?mid:light,far?9:11,sx,sy,mx,my,ex,ey)
    line(c,trim+'a0',1.1,mx-2,my-3,ex-3,ey-3)
    oval(c,'#59362c',ex,ey,5.8,5.5); oval(c,far?'#af7253':'#d89867',ex+1,ey-1,3.9,3.6)
  }
  const rear: Point = [hand[0]-Math.cos(theta)*18,hand[1]-Math.sin(theta)*18]
  arm([-15,-88],pole ? rear : [archer?hand[0]-15:3,archer?-84:-58],true)
  c.save(); c.translate(hand[0],hand[1]); c.rotate(theta)
  if (pole) {
    const length = spear?89:74
    line(c,'#181922',6,-55,0,length,0); line(c,'#8f6140',3,-57,0,length,0); line(c,'#dfab6d88',1,-54,-1,length,-1)
    for(let x=-30;x<10;x+=4) line(c,'#452e29',1,x,-2,x-1,2)
    if (hero) {
      path(c,gradient(c,65,-27,83,9,['#ffecaf','#b5c3b0','#7c9591','#dfe4ca','#476165']),'M66 4 L67 -8 Q75 -8 78 -24 Q89 -18 100 -20 Q100 -7 90 1 L85 5Z','#182b36',1.25)
      line(c,'#fff1bd',1.25,78,-23,86,-19,99,-20,97,-10,90,-2)
      path(c,'#9d6945','M67 -6 L75 -3 L78 3 L65 4Z','#332b26')
      if(a&&contact) line(c,'#fdd8a4a0',2,89,1,101,-3,109,-15)
    } else path(c,gradient(c,83,-8,100,5,['#e6dab3','#799092','#304e5a']),'M84 -4 L108 0 L85 6 L76 1Z','#1f2d34')
  } else if (archer) {
    c.rotate(1.19-theta)
    path(c,'#966344','M-5 -38 Q15 -26 19 -8 Q25 13 -4 37 L-6 34 Q13 17 13 1 Q15 -17 -8 -36Z','#332524',1.2)
    line(c,'#cec3a8',.9,-5,-36,a? -12 : 2,0,-4,35)
    if (a && !contact) line(c,'#bea477',1.3,-16,0,38,0)
  } else {
    line(c,'#2a211f',6,-11,0,11,0); line(c,trim,5,9,-7,9,8)
    path(c,gradient(c,21,-12,36,7,['#a2a4a5','#f2e2bc','#7d9399','#344b57']),boss||brute?'M11 -5 Q38 -8 67 -14 L62 -5 Q47 12 11 7Z':'M11 -5 L58 -4 L68 -8 L63 1 L47 7 L11 6Z','#1e2630',1.25)
    line(c,'#fff2bb',1.2,16,5,43,5,63,-4)
  }
  c.restore()
  head(lean*.38,-106)
  arm([14,-88],hand,false)
  path(c,gradient(c,-7,-96,21,-74,[dark,light,mid,dark]),'M5 -93 Q19 -99 25 -87 L25 -79 Q14 -74 6 -81Z','#25222a',1.3)
  line(c,trim,1,6,-91,16,-92,23,-86); oval(c,trim,16,-86,2.4,2)
  c.restore()
}
