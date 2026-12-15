/* A reversible flight through a particle field. Native scroll is the camera clock.
   Stars keep a stable identity between the limb, spherical horizon and spiral. */
;(()=>{
 'use strict'
 const journey=document.querySelector('.journey')
 const stage=journey.querySelector('.hero')
 const sky=stage.querySelector('.sky')
 const art=sky.querySelector('.panorama')
 const intro=stage.querySelector('.intro')
 const controls=stage.querySelector('.sky-buttons')
 const captions=stage.querySelectorAll('.sky-caption>div')
 const pause=stage.querySelector('#sky-time')
 const hint=stage.querySelector('.scroll-mark')
 const canvas=stage.querySelector('.stardust')
 const ctx=canvas.getContext('2d',{alpha:true})
 if(!ctx)return

 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const mobile=matchMedia('(max-width:720px)')
 const PI=Math.PI,TAU=PI*2,cos=Math.cos,sin=Math.sin
 const clamp=x=>Math.max(0,Math.min(1,x))
 function smooth(lo,hi,x){const v=clamp((x-lo)/(hi-lo));return v*v*(3-2*v)}
 const mix=(x,y,p)=>x+(y-x)*p
 let seed=196808
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const normal=()=>rand()+rand()+rand()+rand()-2
 const dprLimit=mobile.matches?2:1.65
 let W=0,H=0,pixelRatio=1,cx,cy,radius,travel,overhang,viewH,unit,buttonShift
 let visible=true,animating=true,clock=0,last=0,raf=null,lastRender=0,dirty=true
 const colors=[[119,180,255],[179,213,255],[202,244,255],[255,248,233],[255,182,117],[91,145,255]]
 const stars=[],background=[]
 const count=mobile.matches?6900:12600
 const sprites=[]
 function sprite(rgb,soft=false){
  const plate=document.createElement('canvas'),r=soft?128:32
  plate.width=plate.height=r*2
  const c=plate.getContext('2d'),g=c.createRadialGradient(r,r,0,r,r,r)
  const ramp=soft?[[0,.85],[.15,.74],[.35,.42],[.7,.09],[1,0]]:
    [[0,1],[.07,.98],[.135,.66],[.2,.36],[.31,.14],[.48,.055],[.72,.014],[1,0]]
  ramp.forEach(([t,a])=>g.addColorStop(t,'rgba('+rgb+','+a+')'))
  c.fillStyle=g;c.fillRect(0,0,2*r,2*r)
  return plate
 }
 colors.forEach(c=>sprites.push(sprite(c)))
 const fog=sprite([41,116,219],true),ice=sprite([89,205,255],true)
 const haze=sprite([132,147,255],true),gold=sprite([255,156,68],true)
 const white=sprite([255,253,250],true)
 function draw(img,x,y,w,h,amount){
  if(amount<=.001)return
  ctx.globalAlpha=Math.min(amount,1)
  ctx.drawImage(img,x-w*.5,y-h*.5,w,h)
 }
 function flare(x,y,scale,a,warm){
  if(a<=0)return
  const halo=warm?gold:ice
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  draw(halo,0,0,470,400,.23*a)
  draw(halo,0,0,160,148,.49*a)
  draw(white,0,0,74,74,.6*a)
  draw(halo,0,0,340,5,.87*a)
  draw(white,0,0,243,2,.9*a)
  draw(halo,0,0,4,226,.68*a)
  draw(white,0,0,1.65,140,.9*a)
  draw(sprites[3],0,0,78,78,a)
  draw(white,0,0,16,16,a)
  ctx.restore()
 }

 // Sample physical shells and a logarithmic spiral once to avoid scroll jitter.
 for(let i=0;i<count;i++){
  let t=rand()*TAU
  const volume=rand(),whorl=rand()
  const ring=whorl<.46
  const size=rand()**4
  const rare=rand()>.993
  const brightness=.45+.55*rand()
  const color=rand()
  const tint=color<.34?0:color<.6?1:color<.76?2:color<.85?3:color<.93?4:5
  // Inclined orbit, with a second component in the solar corona.
  const scatter=normal()
  let ex,ey
  if(ring){
   const orbit=2.4+scatter*.21
   const xx=orbit*cos(t),yy=orbit*.274*sin(t)+normal()*.048
   ex=xx*.9455+yy*.3256
   ey=yy*.9455-xx*.3256
  }else{
   const r=1.025+.14*Math.abs(scatter)+.54*rand()**5
   ex=cos(t)*r
   ey=sin(t)*r
  }
  // Near a tangent, the surface density grows as the view grazes the limb.
  const az=(rand()-.5)*2.48,lat=.99*rand()**1.5
  const shell=1+normal()*(rand()>.87?.15:.033)
  const xx=sin(az)*cos(lat)*shell
  const yy=cos(az)*cos(lat)*shell
  const zz=sin(lat)*shell
  // Spiral arms. Compact warm core, thin dust lanes and a diffuse outer population.
  const core=volume<.145
  const diffuse=volume>.75
  const radial=core?.135*rand()**1.45:.07+(.99-.07)*(rand()**1.22)
  const arm=rand()<.5?0:PI
  const phi=arm+3.52*Math.log(radial+.12)+normal()*(.13+.10/radial)+(diffuse||core?TAU*rand():0)
  const dx=radial*cos(phi),dz=radial*sin(phi)
  const dy=normal()*(core?.075:(diffuse?.094:.024))*(1-.52*radial)
  const temp=radial<.24&&rand()<.76?(rand()<.48?4:3):tint
  const p=rand()
  const v=rand()
  stars.push({ex,ey,exposed:Math.hypot(ex,ey)>1.019,ring,xx,yy,zz,dx,dy,dz,tint,temp,
    brightness,size,rare,variation:rand()*.85+.45,phase:t,radial,
    driftX:normal()*.22,driftY:normal()*.14,
    distance:p,release:v,opacity:rand(), near:rand()<.045})
 }
 for(let i=0;i<count/14;i++){
  background.push({x:rand()-.5,y:rand()-.5,z:rand(),a:rand(),seed:rand()*TAU})
 }
 function measure(){
  if(motion.matches)return
  const outer=journey.getBoundingClientRect(),box=stage.getBoundingClientRect()
  W=box.width;H=box.height
  if(!W||!H)return
  viewH=Math.min(H,window.innerHeight)
  overhang=Math.max(0,H-viewH)
  journey.style.setProperty('--pin-top',-overhang+'px')
  // Relative coordinates survive the sticky transition and changes in viewport aspect ratio.
  const surface=art.getBoundingClientRect(),stageRect=stage.getBoundingClientRect()
  cx=surface.left-stageRect.left+surface.width*1479/2041
  cy=surface.top-stageRect.top+surface.height*306/770
  radius=surface.width*166/2041
  travel=Math.max(1,outer.height-H)
  buttonShift=mobile.matches?H-controls.offsetHeight-24-controls.offsetTop:0
  pixelRatio=Math.max(1,Math.min(window.devicePixelRatio||1,dprLimit,Math.sqrt(3000000/(W*H))))
  const w=Math.round(W*pixelRatio),h=Math.round(H*pixelRatio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  unit=Math.min(1.55,Math.max(.7,Math.min(W/1100,viewH/640)))
  dirty=true
 }
 function moveCaption(item,opacity,shift){
  item.style.opacity=opacity
  item.style.transform='translate3d(0,'+shift+'px,0)'
 }
 function layout(p){
  const lift=smooth(0,.235,p)
  const gone=p>=.235
  intro.style.transform='translate3d(0,'+(-lift*viewH*.24)+'px,0)'
  intro.style.opacity=1-smooth(.005,.219,p)
  if(intro.inert!==gone)intro.inert=gone
  intro.style.visibility=gone?'hidden':'visible'
  sky.style.opacity=1-smooth(.018,.345,p)
  hint.style.opacity=1-smooth(0,.09,p)
  // On compact screens the moon controls share the portrait row.
  // Fade with it, then reappear in the footer without passing over the bio.
  const docked=mobile.matches&&p>=.16
  const controlFade=mobile.matches?(docked?smooth(.16,.265,p):1-smooth(.035,.155,p)):1
  const controlY=mobile.matches?(docked?buttonShift+12*(1-controlFade):-lift*viewH*.24):0
  controls.style.transform='translate3d(0,'+controlY+'px,0)'
  controls.style.opacity=controlFade
  controls.style.visibility=controlFade<.015?'hidden':'visible'
  const c1=smooth(.26,.38,p)-smooth(.53,.66,p)
  const c2=smooth(.715,.87,p)-smooth(1.02,1.26,p)
  experienceTimeline.flight(p)
  moveCaption(captions[0],c1,viewH*(.47-p)*.055)
  moveCaption(captions[1],c2,viewH*(.94-p)*.055)
 }
 function drawFrame(p,time){
  const into=smooth(.03,.38,p), expand=smooth(.16,.51,p)
  const turn=smooth(.49,.875,p),zoomOut=smooth(.65,1.43,p)
  const space=smooth(.025,.29,p),exitProgress=smooth(1.01,1.7,p)
  const half=W/2
  const centerX=mix(cx,half,smooth(.02,.37,p))
  const centerY=mix(cy,overhang+viewH*(.325+.036*turn+.05*exitProgress),smooth(.02,.365,p))
  const sweepScale=Math.max(W*.63,Math.min(viewH*.88,W*1.16))*(.92+expand*.16)
  const fall=Math.min(viewH*.745,W*.69)
  const discR=Math.min(W*.535,viewH*1.03)*(1.26-.63*zoomOut)
  const orientation=-.85+p*1.44+.028*time, tilt=.16+.52*turn+.2*zoomOut
  const roll=-.23+.21*zoomOut
  const axisX=cos(orientation),axisY=sin(orientation),lean=cos(roll),cant=sin(roll)
  const twist=time*.012+.85*smooth(0,.34,p),rotate=cos(twist),spin=sin(twist)
  const slope=.38-.91*expand
  const cosA=cos(slope),sinA=sin(slope)
  const focusScale=(1-smooth(.16,.37,p))*(1+smooth(.01,.32,p)*1.13)
  const gleam=smooth(.11,.355,p)*(1-smooth(.49,.74,p))
  const bloom=smooth(.61,.885,p)*(1-.6*exitProgress)
  const headY=overhang+viewH*(.343-.073*expand)
  const intensity=1-exitProgress*.92
  const widthScale=mobile.matches?.86:1
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0)
  ctx.clearRect(0,0,W,H)
  ctx.globalCompositeOperation='lighter'
  const glowX=mix(cx-radius*.78,half,into),glowY=mix(cy+radius*.64,headY,into)
  if(space>0){
   for(const star of background){
    const z=1+star.z*p*.82
    const x=half+star.x*W*z,y=centerY+star.y*viewH*z
    if(x<-4||x>W+4||y<0||y>H)continue
    const size=(2.1+star.a**4*7.3)*z*unit
    draw(sprites[1],x,y,size,size,(.26+.21*star.a+.14*cos(star.seed+time*.75))*space*intensity)
   }
   draw(fog,half,centerY,W*1.4,viewH*1.22,space*.13*intensity)
  }
  if(gleam>0){
   // Optically thin atmospheric glow along the projected horizon.
   for(let j=-23;j<=23;j++){
    const a=j*.05
    const sc=1-.7*Math.abs(a)
    const x=half+sweepScale*sin(a),y=headY+fall*(1-cos(a))
    draw(j%3===1?ice:fog,x,y+fall*.085,sweepScale*.34,fall*.49,.055*sc*gleam)
    draw(ice,x,y,sweepScale*.18,fall*.074,.05*sc*gleam)
   }
  }
  if(bloom>0){
   ctx.save()
   ctx.translate(half,centerY)
   ctx.rotate(roll)
   draw(haze,0,0,discR*1.78,discR*1.28*tilt,.21*bloom)
   draw(gold,0,0,discR*.63,discR*.47*tilt,.47*bloom)
   draw(white,0,0,discR*.31,discR*.135,.54*bloom)
   ctx.restore()
  }

  // Perspective: forward stars subtend a larger angle and cross the view faster.
  const occlude=1-smooth(.115,.285,p)
  const rayW=1+expand*.26
  const bridge=4*turn*(1-turn)
  const drift=4*into*(1-into)
  const still=1-smooth(0,.085,p)
  const tail=smooth(.76,1.26,p)
  const transition=smooth(.52,.76,p)
  const maxR=radius*radius*1.015
  for(let i=0;i<stars.length;i++){
   const s=stars[i]
   if(still===1&&s.opacity>.15)continue
   let x,y,depth,light
   if(turn<1){
    const a=s.xx*cosA+s.zz*sinA,b=s.zz*cosA-s.xx*sinA
    const near=1/(1-.28*b)
    x=half+(a*near*sweepScale)*rayW
    y=headY+(1-s.yy)*fall*near+b*expand*fall*.13
    depth=near*(1+.85*b)
    if(into<1){
     const a0=s.ring?s.ex:s.ex*rotate-s.ey*spin
     const b0=s.ring?s.ey:s.ey*rotate+s.ex*spin
     const size=radius*(1+1.4*p)
     x=mix(cx+size*a0,x,into)+s.driftX*W*drift*.38
     y=mix(cy+size*b0,y,into)+s.driftY*viewH*drift*.62
     depth=mix(.74,depth,into)
    }
   }
   if(turn>0){
    const px=s.dx*axisX+s.dz*axisY
    const pz=s.dz*axisX-s.dx*axisY
    const py=pz*tilt+s.dy
    const factor=1/(1-.33*pz)
    const galX=half+discR*factor*(px*lean-py*cant)
    const galY=centerY+discR*factor*(px*cant+py*lean)
    if(turn===1){
     x=galX;y=galY;depth=factor
    }else{
     x=mix(x,galX,turn)+bridge*s.driftX*discR*.55
     y=mix(y,galY,turn)+bridge*s.driftY*fall*.43
     depth=mix(depth,factor,turn)
    }
   }
   if(x<-26||y<-26||x>W+26||y>H+26)continue
   const distance=(x-cx)*(x-cx)+(y-cy)*(y-cy)
   const limb=occlude>0&&distance<maxR*1.04?1-occlude*(1-smooth(.98,1.04,distance/maxR)):1
   if(limb<.005)continue
   const show=smooth(.01,.235,p-s.opacity*.096)
   const base=mix(s.opacity<.15?(s.ring?.33:.18):0,1,show)
   if(base<.01)continue
   const field=mix(1-.61*smooth(.45,1.18,s.radial),.68,exitProgress)
   const fogging=(1-.84*smooth(.43,.72,(y-overhang)/viewH)*space)
   const shimmer=1+.22*sin(s.phase+time*s.variation+p*12)
   light=base*limb*s.brightness*shimmer*fogging*intensity*mix(1,field,turn)
   if(!s.near)light*=mix(.85,.63,turn)
   if(s.rare)light*=1.4
   const r=unit*widthScale*(s.rare?25+19*s.size:3.7+9*s.size)*(.87+.20*s.variation)*Math.max(.48,depth)*(1-.23*tail)
   if(light<.016||r<.8)continue
   if(s.temp!==s.tint&&transition>0){
    draw(sprites[s.tint],x,y,r,r,light*(1-transition))
    draw(sprites[s.temp],x,y,r,r,light*transition)
   }else draw(sprites[s.tint],x,y,r,r,light)
   if(s.rare||s.size>.8)draw(sprites[3],x,y,r*.32,r*.32,light*.74)
  }
  const energy=Math.min(1,focusScale*.52+gleam),cooling=smooth(.26,.77,into)
  const flareScale=unit*(.48+gleam*.8)
  flare(glowX,glowY,flareScale,energy*(1-cooling),true)
  flare(glowX,glowY,flareScale,energy*cooling,false)
  flare(half,centerY,unit*(.61-.18*exitProgress),bloom*.74,true)
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 }
 // Scroll never gets cancelled or redirected. A passive listener only requests a paint.
 let priorProgress=-1
 function schedule(){
  if(raf===null&&visible&&!document.hidden&&!motion.matches)raf=requestAnimationFrame(tick)
 }
 function tick(now){
  raf=null
  if(!visible||motion.matches||document.hidden)return
  if(dirty)measure()
  const top=journey.getBoundingClientRect().top
  // Keep the initial eclipse and exit short. Give each stop enough wheel travel to read.
  const distance=Math.max(0,-top-overhang)
  const lead=Math.min(travel*.18,viewH*.31)
  const p=distance<lead ? .22*distance/lead :
    distance<travel ? .22+.78*(distance-lead)/(travel-lead) : 1+(distance-travel)/(viewH*1.28)
  const moved=Math.abs(p-priorProgress)>.00001
  const active=animating&&!document.querySelector('dialog[open]')
  const interval=p<.015?48:38
  if(moved||dirty||(active&&now-lastRender>=interval)){
   if(active&&last)clock+=Math.min(95,now-last)*.001
   if(moved||dirty)layout(p)
   drawFrame(p,clock)
   priorProgress=p;lastRender=now;last=now;dirty=false
  }
  if(active)schedule()
 }
 function invalidate(){dirty=true;schedule()}
 function configure(){
  const on=!motion.matches
  journey.classList.toggle('in-flight',on)
  if(!on){
   intro.inert=false
   for(const node of [sky,intro,controls,hint,...captions]){
    for(const name of ['opacity','transform','visibility'])node.style.removeProperty(name)
   }
   canvas.width=canvas.height=1
   last=0
  }else invalidate()
 }
 const stopWatcher=new MutationObserver(()=>{
  animating=pause.getAttribute('aria-pressed')!=='true'
  last=0;schedule()
 })
 stopWatcher.observe(pause,{attributes:true,attributeFilter:['aria-pressed']})
 animating=pause.getAttribute('aria-pressed')!=='true'
 document.querySelectorAll('dialog').forEach(el=>el.addEventListener('close',schedule))
 window.addEventListener('scroll',schedule,{passive:true})
 window.addEventListener('resize',invalidate,{passive:true})
 window.addEventListener('pageshow',invalidate)
 document.addEventListener('visibilitychange',()=>{last=0;schedule()})
 motion.addEventListener('change',configure)
 if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(stage)
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting
   last=0
   if(visible)invalidate()
  },{rootMargin:'48px 0px'}).observe(journey)
 }
 configure()
})()
