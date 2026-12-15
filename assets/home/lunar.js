/* Geocentric phase for a specified instant. The short periodic series follows
   Meeus' Astronomical Algorithms, chapters 25 and 47. Used for illustration. */
function lunarPhase(ms) {
  const t=(ms/86400000-10957.5)/36525
  const rad=Math.PI/180
  const sin=a=>Math.sin(rad*a)
  const cos=a=>Math.cos(rad*a)
  const L=218.316448+481267.881234*t-.001579*t*t
  const D=297.850192+445267.111403*t-.001882*t*t
  const M=357.529109+35999.05029*t-.000154*t*t
  const P=134.963396+477198.867506*t+.008741*t*t
  const F=93.272095+483202.017523*t-.003654*t*t
  const sun=280.46646+36000.76983*t+.000303*t*t+
    (1.914602-.004817*t)*sin(M)+.019993*sin(2*M)+.000289*sin(3*M)
  const moon=L+6.288774*sin(P)+1.274027*sin(2*D-P)+.658314*sin(2*D)
    +.213618*sin(2*P)-.185116*sin(M)-.114332*sin(2*F)
    +.058793*sin(2*D-2*P)+.057066*sin(2*D-M-P)+.053322*sin(2*D+P)
    +.045758*sin(2*D-M)-.040923*sin(M-P)-.03472*sin(D)
    -.030383*sin(M+P)+.015327*sin(2*D-2*F)-.012528*sin(2*F+P)
    +.01098*sin(P-2*F)+.010675*sin(4*D-P)
  const lat=5.128122*sin(F)+.280602*sin(P+F)+.277693*sin(P-F)+.173237*sin(2*D-F)
  const delta=((moon-sun)%360+360)%360
  const separation=Math.acos(Math.min(1,Math.max(-1,cos(lat)*cos(delta))))
  const angle=Math.atan2(Math.sin(separation),.00257-Math.cos(separation))
  const fraction=(1+Math.cos(angle))/2
  const major=Math.round(delta/90)
  const phase=Math.abs(delta-major*90)<6.5?(major*2)%8:1+Math.floor(delta/90)*2
  return {phase,fraction,side:delta<180?1:-1}
}

;(()=>{
 const dialog=$('#lunar'), trigger=$('#lunar-open'), range=$('#moon-scrub')
 const day=86400000
 const names=[
  ['New moon','新月'],['Waxing crescent','娥眉月'],['First quarter','上弦月'],['Waxing gibbous','盈凸月'],
  ['Full moon','满月'],['Waning gibbous','亏凸月'],['Last quarter','下弦月'],['Waning crescent','残月']
 ]
 // Sample every date at 20:00 in Shanghai (12:00 UTC).
 const tonight=()=>Math.floor((Date.now()+day/3)/day)*day+day/2
 const canvas=$('#lunar-disk')
 const ctx=canvas.getContext('2d')
 const n=canvas.width
 const frame=ctx.createImageData(n,n)
 const normals=new Float32Array(n*n*2)
 const albedo=new Float32Array(n*n)
 let prepared=false
 let requested=false
 let currentDay=tonight()
 // Orthographic, north-up view. A simplified fixed near side without libration.
 function prepare(texture){
  const w=texture?.width,h=texture?.height
  for(let j=0;j<n;j++){
   const y=(2*j+1)/n-1
   const lat=Math.asin(y)
   for(let i=0;i<n;i++){
    const x=(2*i+1)/n-1,zz=1-x*x-y*y
    if(zz<=0)continue
    const z=Math.sqrt(zz),p=j*n+i
    normals[2*p]=x
    normals[2*p+1]=z
    frame.data[4*p+3]=Math.min(255,zz*n*72)
    if(texture){
     const u=Math.floor(w*(.5+Math.atan2(x,z)/(2*Math.PI)))
     const v=Math.floor(h*(.5+lat/Math.PI))
     const k=(v*w+u)*4
     const l=texture.data[k]*.26+texture.data[k+1]*.65+texture.data[k+2]*.09
     albedo[p]=Math.max(42,(l-120)*1.44+143)
    }else albedo[p]=202
   }
  }
  prepared=true
 }
 function requestMap(){
  if(requested)return
  requested=true
  const atlas=new Image()
  atlas.onload=()=>{
   const tmp=document.createElement('canvas')
   tmp.width=atlas.naturalWidth
   tmp.height=atlas.naturalHeight
   const dest=tmp.getContext('2d')
   dest.drawImage(atlas,0,0)
   prepare(dest.getImageData(0,0,tmp.width,tmp.height))
   update()
  }
  atlas.src='assets/home/lroc.webp'
 }
 function drawLunarDisk(info,miniOnly=false){
  const zsun=info.fraction*2-1
  const xsun=info.side*Math.sqrt(Math.max(0,1-zsun*zsun))
  if(miniOnly){
   const mini=$('#lunar-mini'),c=mini.getContext('2d'),r=mini.width/2
   c.clearRect(0,0,r*2,r*2)
   for(let j=0;j<r*2;j++){
    const u=Math.sqrt(r*r-(r-j-.5)**2)
    c.fillStyle='#253955'
    c.fillRect(r-u,j,2*u,1)
    c.fillStyle='#d3e8ff'
    c.fillRect(r-info.side*zsun*u,j,info.side*u*(1+zsun),1)
   }
   return
  }
  if(!prepared)prepare()
  const data=frame.data
  for(let p=0;p<n*n;p++){
   const z=normals[p*2+1]
   if(!z) continue
   const cosine=xsun*normals[p*2]+z*zsun
   const sunlight=Math.max(0,cosine)
   const intensity=.078+1.85*sunlight/(sunlight+z+.03)
   const base=intensity*albedo[p]
   data[4*p]=base*.97+2
   data[4*p+1]=base+9
   data[4*p+2]=base*1.03+20
  }
  ctx.putImageData(frame,0,0)
 }
 function update(){
  const date=currentDay+Number(range.value)*day
  const info=lunarPhase(date)
  const format=ms=>new Date(ms).toLocaleDateString(lang('en-US','zh-CN'),{month:'short',day:'numeric',timeZone:'Asia/Shanghai'})
  const phaseName=lang(...names[info.phase])
  const percent=Math.round(info.fraction*100)
  $('#phase-name').textContent=phaseName
  $('#moon-stats').textContent=lang('≈ '+percent+'% illuminated · 20:00 UTC+8','受光比例约 '+percent+'% · 北京时间 20:00')
  const dateText=new Date(date).toLocaleDateString(lang('en-US','zh-CN'),{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Shanghai'})
  $('#moon-date').textContent=dateText
  range.setAttribute('aria-valuetext',dateText+', '+phaseName)
  $('#start-date').textContent=format(currentDay-15*day)
  $('#end-date').textContent=format(currentDay+15*day)
  drawLunarDisk(info)
 }
 function open(){
  currentDay=tonight()
  range.value=0
  drawLunarDisk(lunarPhase(currentDay),true)
  requestMap()
  update()
  dialog.showModal()
 }
 trigger.onclick=open
 $('.dismiss',dialog).onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{
  const b=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()
 })
 range.addEventListener('input',update)
 $('#today').onclick=()=>{currentDay=tonight();range.value=0;update()}
 drawLunarDisk(lunarPhase(currentDay),true)
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&currentDay!==tonight()){
   currentDay=tonight()
   drawLunarDisk(lunarPhase(currentDay),true)
   if(dialog.open)update()
  }
 })

 // These paths are decorative. The lunar phase above is calculated independently.
 const sky=$('.sky'),pause=$('#sky-time')
 const orbits=$$('.orbiter')
 const group=$('.glints')
 const dots=[]
 let seed=77
 const random=()=>((seed=(seed*16807)%2147483647)/2147483647)
 for(let i=0;i<36;i++){
  const x=360+random()*1660,y=45+random()*493
  if(Math.hypot(x-1479,y-306)<189)continue
  const star=document.createElementNS('http://www.w3.org/2000/svg','circle')
  star.setAttribute('cx',x);star.setAttribute('cy',y)
  star.setAttribute('fill',i%4===3?'#ffdfba':'#d3e8ff')
  star.setAttribute('r',.75+1.1*random())
  group.appendChild(star)
  dots.push(star)
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let stopped=reduced.matches, inView=true, handle=null,prev=0,elapsed=0
 try{if(localStorage.getItem('xw-still')==='yes')stopped=true}catch{}
 function refreshControls(){
  label('#sky-time',stopped?'Play motion':'Pause motion',stopped?'播放星轨':'暂停星轨')
  pause.title=pause.getAttribute('aria-label')
  pause.setAttribute('aria-pressed',String(stopped))
  label('#lunar .dismiss','Close','关闭')
  label('#moon-scrub','Date','观测日期')
 }
 function renderSky(t){
  const angle=2.62+t*.038
  const a2=-.59-t*.026
  const u=(.285+t*.006)%1
  orbits[0].setAttribute('transform','translate('+395*Math.cos(angle)+' '+108*Math.sin(angle)+')')
  orbits[1].setAttribute('transform','translate('+456*Math.cos(a2)+' '+125*Math.sin(a2)+')')
  const q=(a,b,c)=>(1-u)**2*a+2*(1-u)*u*b+u*u*c
  orbits[2].setAttribute('transform','translate('+q(903,1362,1997)+' '+q(65,456,485)+')')
  orbits[2].style.opacity=Math.min(1,10*u,10*(1-u))
  dots.forEach((dot,i)=>{dot.style.opacity=(.44+.36*Math.sin(i*3.3+t*(.6+i%5*.19))).toFixed(2)})
 }
 function step(now){
  if(now-prev>45){
   if(prev)elapsed+=Math.min(100,now-prev)*.001
   prev=now
   renderSky(elapsed)
  }
  handle=requestAnimationFrame(step)
 }
 function sync(){
  cancelAnimationFrame(handle)
  prev=0
  if(!stopped&&inView&&!document.hidden&&!dialog.open)handle=requestAnimationFrame(step)
  refreshControls()
 }
 pause.onclick=()=>{stopped=!stopped;remember('still',stopped?'yes':'no');sync()}
 reduced.addEventListener('change',()=>{if(reduced.matches){stopped=true;sync()}})
 $('#language').addEventListener('click',refreshControls)
 document.addEventListener('visibilitychange',sync)
 dialog.addEventListener('close',sync)
 trigger.addEventListener('click',sync)
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(sky)
 }
 renderSky(0)
 sync()
})()
