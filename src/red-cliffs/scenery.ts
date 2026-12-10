import { HEIGHT, WIDTH } from './fleet'

type Context = CanvasRenderingContext2D
export const TAU = Math.PI * 2
export function gradient(c: Context, x: number, y: number, x2: number, y2: number, stops: readonly string[]) {
  const g = c.createLinearGradient(x,y,x2,y2)
  stops.forEach((color,i) => g.addColorStop(i / (stops.length-1),color))
  return g
}
export function path(c: Context, color: string | CanvasGradient, commands: string, stroke?: string, width = 1) {
  const p = new Path2D(commands)
  c.fillStyle = color; c.fill(p)
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p) }
}
export function line(c: Context, color: string, width: number, ...points: number[]) {
  c.beginPath(); c.moveTo(points[0] ?? 0, points[1] ?? 0)
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i] ?? 0, points[i+1] ?? 0)
  c.strokeStyle = color; c.lineWidth = width; c.stroke()
}
export function oval(c: Context, color: string | CanvasGradient, x: number, y: number, rx: number, ry: number) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); c.fillStyle = color; c.fill()
}
export function random(seed: number) {
  return () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed / 4294967296 }
}
const palettes = [
  ['#0c2025','#86483a','#ff8d49','#554035','#251e24'], ['#101924','#47565c','#f5a46a','#453c39','#1a2029'],
  ['#1e202d','#934a3f','#ffa968','#57433a','#26212b'], ['#271622','#b35430','#ff9635','#57392f','#211922'],
  ['#16222c','#745047','#fbc077','#4e4039','#211e28'], ['#151b25','#805048','#ffab6d','#674938','#201d25'],
] as const
export function scenery(c: Context, deck: number) {
  const [dark, horizon, hot, board, edge] = palettes[deck] ?? palettes[0]
  const r = random(79471 + deck * 433)
  c.fillStyle = gradient(c,0,30,0,292,[dark,dark,horizon,'#dc7750']); c.fillRect(0,0,WIDTH,HEIGHT)
  // Atmospheric clouds and a broad reflection, painted behind the dark silhouettes.
  for (let i=0;i<105;i++) {
    const x = r()*1100-70, y = 80+r()*192, rad = 28+r()*135
    const g = c.createRadialGradient(x,y,0,x,y,rad)
    g.addColorStop(0,i%3 ? '#0b171b33' : '#ff9d5225'); g.addColorStop(1,'#00000000')
    c.save(); c.translate(x,y); c.scale(1,.38); c.translate(-x,-y); oval(c,g,x,y,rad,rad); c.restore()
  }
  for (let layer=0;layer<3;layer++) {
    const y = 272 + layer*6
    let d = `M-20 ${y}`
    for (let x=-20;x<=1000;x+=20) d += ` L${x} ${y - r() * (layer===0 ? 43 : 17) - Math.sin((x+layer*77)*.009)*12}`
    path(c,['#392c34','#263036','#11272b'][layer] ?? dark,`${d} V343 H-20Z`)
  }
  c.fillStyle = gradient(c,0,274,0,465,['#455052','#173338','#0b1c23']); c.fillRect(0,274,960,266)
  for (let i=0;i<580;i++) {
    const x = 960*r(), y=275+r()*239, length=(1+r()*25)*(y-251)/155
    line(c,i%17===0 ? `${hot}55` : i%3 ? '#b5aa8b17' : '#091e2388',.4+r(),x,y,x+length,y)
  }
  for (let i=0;i<6;i++) {
    const x = 26+i*167+(r()-.5)*62, y = 287+(r()-.5)*14, s = .4+r()*.3
    c.save(); c.translate(x,y); c.scale(s,s)
    path(c,'#11191e','M-61 -3 H111 L91 21 L-48 19Z'); line(c,'#855c465f',2,-54,2,98,2)
    line(c,'#19191e',4,23,4,23,-132); line(c,'#472a30',3,-21,-99,67,-94)
    path(c,i%2?'#573334':'#462e30','M22 -125 Q60 -118 67 -96 L50 -102 L52 -89 Q41 -106 22 -107Z','#1d282d')
    const gx=c.createRadialGradient(65,-11,0,65,-11,58); gx.addColorStop(0,`${hot}aa`); gx.addColorStop(1,'#ff783400')
    oval(c,gx,65,-11,58,58)
    for (let j=0;j<7;j++) flame(c,33+j*10,2,14+r()*29,hot,r()*8)
    c.restore()
  }

  const narrow = deck === 1, trim = deck === 5
  const top = narrow ? 390 : 346, bottom = narrow ? 490 : 523
  const left = narrow ? 37 : -8, right = narrow ? 919 : 984
  path(c,edge,`M${left-34} ${top+40} H${right+40} L${right} ${bottom+26} L${left+30} ${bottom+48}Z`,'#111b20',5)
  path(c,gradient(c,0,top,0,bottom,[edge,board,edge]),`M${left} ${top} H${right} L${right+50} ${bottom} H${left-37}Z`,'#a0795750',2)
  let y = top
  while (y < bottom) {
    const h=8+(y-top)*.075
    const start = left - (y-top)*.2
    c.fillStyle = `rgba(${r()>.44?'189,129,80':'13,16,20'},${r()*.12})`; c.fillRect(start,y,right-start+12,h-1)
    line(c,'#15181ce0',1,start,y,right+32,y); line(c,'#bd8b6244',1,start,y+1,right+28,y+1)
    for (let x=start-r()*170;x<right;x+=145+r()*135) {
      line(c,'#17191b99',1.4,x,y,x-1,y+h); oval(c,'#171b20',x+6,y+3,1.1,.75); oval(c,'#171b20',x-6,y+3,1.1,.75)
    }
    y += h
  }
  for (let i=0;i<1050;i++) {
    const x = left + r()*(right-left), yy=top+r()*(bottom-top)
    line(c,i%3 ? '#140f172b' : '#d8a16b20',.55+r()*.6,x,yy,x+r()*56,yy+r()*2-.7)
  }
  c.fillStyle = gradient(c,0,top-50,0,top+37,['#11191a','#382d29','#261d1c']); c.fillRect(left,top-39,right-left,39)
  for (let i=0;i<18;i++) {
    const x = left+27+i*56
    line(c,'#151b1d',7,x,top-54,x,top+3); line(c,'#73513a',2,x+2,top-54,x+2,top+2)
    line(c,'#9e6b48aa',1,x-5,top-48,x+5,top-48)
  }
  line(c,'#1c1a1c',12,left,top-41,right,top-41); line(c,'#a77750',2,left,top-45,right,top-45)
  line(c,'#171a1f',4,left,top-9,right,top-9)
  line(c,'#160f17',9,left-37,bottom,right+50,bottom); line(c,'#af7c5466',2,left-37,bottom-4,right+50,bottom-4)
  for (const x of (trim ? [199,760] : narrow ? [45,907] : [65+deck*17,830-deck*23])) {
    const mast = gradient(c,x-12,0,x+12,0,['#16181d','#704939','#281d21'])
    c.fillStyle = mast; c.fillRect(x-10,67,20,top-50)
    line(c,'#1c1820',2,x,109,x-104,top-38); line(c,'#dec09c66',1,x+1,112,x+98,top-42)
    line(c,'#3b2b26',8,x-57,136,x+88,140); line(c,'#ab755766',2,x-57,133,x+89,137)
    const flag = trim ? '#851f22' : deck===3 ? '#79301c' : '#4b3534'
    path(c,gradient(c,x,115,x,260,[flag,trim?'#541a25':'#2c252b',flag]),`M${x+7} 144 Q${x+39} 156 ${x+81} 142 L${x+74} 268 L${x+42} 251 L${x+14} 270Z`,'#171923',2)
    path(c,'#c79a5b88',`M${x+43} 171 l17 15 -13 19 -19 -17Z`,'#cf9f6988')
    line(c,'#d59c5966',1,x+23,240,x+66,240)
    for(let i=0;i<5;i++) line(c,'#161217',2,x-12,top-19-i*4,x+11,top-13-i*4)
  }
  if (trim) {
    path(c,'#171a21','M348 296 H608 V316 H348Z','#9d6749',2)
    for(let x=363;x<607;x+=31) path(c,'#321f24',`M${x} 300 v40 h4 v-40Z`,'#a1784855')
  }
  const vignette = c.createRadialGradient(480,275,175,480,275,620)
  vignette.addColorStop(0,'#03050700'); vignette.addColorStop(1,'#050b13b0'); c.fillStyle=vignette; c.fillRect(0,0,WIDTH,HEIGHT)
}

export function flame(c: Context, x: number, y: number, size: number, hot: string, age: number) {
  c.save(); c.translate(x,y); c.scale(size/30,size/30)
  const bend = Math.sin(age)*7
  path(c,gradient(c,0,-35,0,6,['#e8552205',hot,'#ffcb5b','#e03920']),`M-12 0 C-20 -13 -6 -12 -6 -25 C-1 -17 3 -25 ${bend} -38 C${bend+12} -21 7 -17 12 -24 C24 -10 9 -3 15 0Z`)
  path(c,'#ffdc7ba5',`M-6 0 Q-10 -11 2 -18 Q-1 -10 8 -17 Q12 -8 7 0Z`)
  c.restore()
}
