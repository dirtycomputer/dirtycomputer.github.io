// A closed tube follows a winding orbit. Its moving frame defines both the
// silhouette and the fine etched lines on the surface.
function orbitalGlass(canvas) {
 const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!gl)return null
 const program=gl.createProgram()
 function add(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
  gl.deleteShader(shader)
 }
 add(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 uniform vec4 view;
 uniform vec2 tilt;
 out vec3 normal, position;
 out vec2 uv;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 center(float t){
   float a=t*2., b=t*3.+view.x*.14;
   return vec3((1.+.40*cos(b))*cos(a),(1.+.40*cos(b))*sin(a),.66*sin(b));
 }
 void main(){
   int i=gl_VertexID/2;
   float u=float(i/73+gl_VertexID%2)/384., v=float(i%73)/72.;
   float t=6.2831853*u, f=6.2831853*v;
   vec3 c=center(t);
   vec3 tangent=normalize(center(t+.002)-center(t-.002));
   vec3 side=normalize(cross(tangent,vec3(0,0,1)));
   vec3 up=cross(side,tangent);
   vec3 n=normalize(side*cos(f)+up*sin(f));
   vec3 p=c+(.298+.048*sin(3.*t+view.x*.33))*n;
   mat2 rx=rot(.46+.29*sin(view.x*.24)+tilt.y);
   mat2 ry=rot(-.28+.36*sin(view.x*.18)+tilt.x);
   mat2 rz=rot(.46+view.x*.112);
   p.yz=rx*p.yz; n.yz=rx*n.yz;
   p.xz=ry*p.xz; n.xz=ry*n.xz;
   p.xy=rz*p.xy; n.xy=rz*n.xy;
   p.x*=1.19;
   n.x/=1.19;
   normal=n;position=p;uv=vec2(u,v);
   gl_Position=vec4(p.xy*view.yz,-p.z*.32,1.-p.z*.08);
 }`)
 add(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 normal,position;
 in vec2 uv;
 out vec4 outColor;
 uniform vec4 view;
 float line(float v){
   float w=fwidth(v);
   return (1.-smoothstep(.01,.04+w*.6,abs(fract(v+.5)-.5)))*(1.-smoothstep(.5,1.2,w));
 }
 void main(){
   vec3 n=normalize(normal);
   vec3 look=normalize(vec3(0,0,12.5)-position);
   vec3 r=reflect(-look,n);
   float facing=abs(dot(look,n));
   float a=uv.x*6.2831853;
   vec3 deep=vec3(.012,.25,.24);
   vec3 ink=vec3(.035,.44,.42);
   vec3 sky=vec3(.38,.86,.96);
   vec3 ice=vec3(.71,.96,1.);
   vec3 lime=vec3(.79,1.,.34);
   float drift=a*3.+view.x*.29+.9*n.y+.4*position.x;
   float green=smoothstep(.30,.99,sin(drift));
   float light=.5+.48*dot(n,normalize(vec3(-.42,.7,.45)));
   vec3 base=mix(sky,lime,green);
   vec3 col=mix(ink,base,smoothstep(.02,.69,light));
   col=mix(col,ice,.23+.26*sin(r.y*4.+r.x*2.4));
   col=mix(col,deep,.32*(1.-smoothstep(-.75,.35,position.z)));
   col=mix(col,deep,.64*pow(1.-facing,2.));
   float edge=pow(1.-facing,4.);
   col=mix(col,deep,.7*smoothstep(.81,.96,sin(facing*14.-.25))*(1.-facing));
   col+=vec3(.37,.34,.28)*exp(-pow(abs(r.y-.3*r.x-.55)*6.,2.));
   col+=vec3(.47)*pow(max(0.,dot(r,normalize(vec3(-.63,.44,.45)))),35.);
   col=mix(col,vec3(1.),.7*smoothstep(.91,.99,cos(r.x*6.+r.y*4.))*light);
   float ribs=uv.y*52.+3.*sin(a*3.)+view.x*.22;
   col=mix(col,deep,line(ribs)*.46);
   col+=.13*line(ribs+.24);
   col=mix(col,deep,line(uv.x*150.)*.13);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   col+=.11*(grain-.5);
   col=mix(col,deep,edge);
   outColor=vec4(col,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.enable(gl.DEPTH_TEST)
 const view=gl.getUniformLocation(program,'view'),tilt=gl.getUniformLocation(program,'tilt')
 // Join successive strips with primitive restart, keeping a single draw call.
 const indices=new Uint16Array(384*147)
 for(let i=0;i<384;i++){
  for(let j=0;j<146;j++) indices[i*147+j]=i*146+j
  indices[i*147+146]=65535
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 return (t,scale,x=0,y=0)=>{
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4f(view,t,scale*canvas.height/canvas.width,scale,0)
  gl.uniform2f(tilt,x,y)
  gl.drawElements(gl.TRIANGLE_STRIP,indices.length,gl.UNSIGNED_SHORT,0)
 }
}

// Plotting-paper panels. All measurements are CSS pixels.
function drawField(c,w,h,left,right,t,dark) {
 const {cos,sin,PI}=Math, tau=2*PI
 const ink=dark?'#8be2cd':'#256451',bg=dark?'#0f211f':'#fcfdfa',mint=dark?'#125052':'#b1eff6'
 const tip=dark?'#9aeada':'#206652',lime=dark?'#5a862d':'#cefc74'
 function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
 function grid(x,y,a,b,dx,alpha=.35){
  c.beginPath()
  for(let i=x;i<x+a;i+=dx){c.moveTo(i,y);c.lineTo(i,y+b)}
  for(let j=y;j<y+b;j+=dx){c.moveTo(x,j);c.lineTo(x+a,j)}
  stroke(.7,alpha)
 }
 function stroke(size,alpha=1,color=ink){
  c.lineWidth=size;c.strokeStyle=color;c.globalAlpha=alpha;c.stroke();c.globalAlpha=1
 }
 function panel(x,y,a,b){
  c.save();c.beginPath();c.rect(x,y,a,b);c.clip();c.translate(x,y)
 }
 function mark(x,y,k=8){rect(x-k/2,y-k/2,k,k,tip)}
 function rule(x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(.9,.75)}
 const small=w<=760, band=small?0:Math.min(w*.042,h*.19)
 const width=right-left, mid=(right+left)*.5, top=h*.615
 rect(0,0,w,h,bg)
 panel(left,0,width,h)
 const d=Math.min(width/1.5,h)
 grid(0,0,width,h,Math.round(h/13),.22)
 c.translate(width*.5,h*.5)
 // A curved dot field gathers around the centre of the knot.
 c.beginPath()
 for(let i=0;i<76;i++){
  for(let j=6;j<74;j++){
   const r=(j/52)**1.32*d*.86, a=i*tau/76+r/d*.88+t*.018
   const x=cos(a)*r*1.31,y=sin(a)*r*.87
   c.rect(x,y,1.35,1.35)
  }
 }
 c.globalAlpha=.53;c.fillStyle=ink;c.fill();c.globalAlpha=1
 for(let i=0;i<3;i++){
  const a=-.34+i*.41+.10*sin(.2*t+i), rx=d*(.76+.14*i), ry=d*(.24+.046*i)
  c.beginPath();c.ellipse(0,0,rx,ry,a,0,tau)
  c.setLineDash(i===1?[3,5]:[]);stroke(i===0?1:.74,.75);c.setLineDash([])
  for(let j=0;j<2;j++){
   const p=i*2.47+t*(.18-i*.03)+PI*j
   const x=rx*cos(p)*cos(a)-ry*sin(p)*sin(a),y=rx*cos(p)*sin(a)+ry*sin(p)*cos(a)
   c.save();c.translate(x,y);c.rotate(a+.14*t);mark(0,0,10)
   if(i!==1)rect(-3.7,-3.7,7.4,7.4,bg)
   c.restore()
  }
 }
 c.restore()
 // Left panel: undulating point cloud above a signal trace.
 if(small){
  rect(0,0,left,h,mint)
  grid(0,0,left,h,10,.45)
  grid(right,0,w-right,top,12,.4)
  rect(right,top,w-right,h-top,lime)
  grid(right,top,w-right,h-top,12,.4)
  rule(left,0,left,h);rule(right,0,right,h)
  mark(left,h-top);mark(right,top)
  return
 }
 const a=left-band
 panel(0,0,a,top)
 c.fillStyle=ink
 for(let j=0;j<52;j++){
  const z=j/52
  const steps=Math.min(69,Math.round(a/4))
  for(let i=0;i<steps;i++){
   const x=i/steps,u=6*x+z*3+.45*t
   const y=.16+.69*z+.19*sin(u)+.09*sin(3*z-4*x-.3*t)
   const s=.9+1.95*(.5+.5*cos(5*z+4*x+.33*t))
   c.fillRect(a*x,top*y,s,s)
  }
 }
 c.restore()
 rect(0,top,a,h-top,mint)
 grid(0,top,a,h-top,14)
 panel(0,top,a,h-top)
 for(let j=0;j<19;j++){
  c.beginPath()
  for(let i=0;i<=120;i++){
   const z=j/18,u=i/120
   c.lineTo(u*a,(h-top)*(.5+.33*sin(8*u+t*.49+z*2.4)*sin(u*4+z*2-.25*t)))
  }
  stroke(.9,.74)
 }
 c.restore()
 rect(a,0,band,h,mint)
 if(band)grid(a,0,band,h,11,.45)
 // Right panel: a harmonograph over a granular green field.
 const b=w-right
 grid(right,0,b,top,Math.max(20,top/9),.4)
 panel(right,0,b,top)
 c.translate(b/2,top/2)
 const r=Math.min(b,top)*.44
 for(let j=0;j<4;j++){
  c.beginPath()
  for(let i=0;i<=640;i++){
   const u=i/640*tau,p=t*.13+j*.046
   c.lineTo(r*(.62*cos(4*u+p)+.37*cos(-5*u-p)),r*(.62*sin(4*u+p)+.37*sin(-5*u-p)))
  }
  stroke(1.15,.88)
 }
 c.restore()
 rect(right,top,b,h-top,lime)
 panel(right,top,b,h-top)
 let seed=331
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 c.fillStyle='#205f44'
 for(let i=0;i<b*(h-top)/20;i++){
  const u=random(),v=random(),s=.9+random()*2.1
  const x=u*1.2-.10+.067*cos(12*v+6*u+.2*t),y=v*1.2-.10+.074*sin(13*u+8*v+.44*t)
  c.fillRect(b*x,(h-top)*y,s,s)
 }
 c.restore()
 rule(a,0,a,h);rule(left,0,left,h);rule(right,0,right,h)
 rule(0,top,a,top);rule(right,top,w,top)
 mark(a,top);mark(right,top);mark(mid,0);mark(mid,h)
}

;(()=>{
 const sky=$('.sky'), canvas=$('#orbit'), field=$('#field'), c=field.getContext('2d')
 const pause=$('#sky-time'), panels=[$('#west'),$('#east')], widths=[22,22]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let stopped=reduced.matches, visible=true, frame, prev=0, elapsed=0, x=0, y=0, tx=0, ty=0
 let w,h,scale,draw
 try{ if(localStorage.getItem('xw-still')==='yes')stopped=true }catch{}
 function labels(){
  label('#sky-time',stopped?'Play motion':'Pause motion',stopped?'播放动画':'暂停动画')
  pause.title=pause.getAttribute('aria-label')
  pause.setAttribute('aria-pressed',String(stopped))
  label('#west','Left panel width','左侧画幅宽度')
  label('#east','Right panel width','右侧画幅宽度')
  label('#lunar-open','Moon phase','月相')
 }
 function render(){
  x+=(tx-x)*.095;y+=(ty-y)*.095
  const left=w<=760?w*.085:w*widths[0]/100,right=w<=760?w*.915:w*(1-widths[1]/100)
  drawField(c,w,h,left,right,elapsed,page.dataset.theme==='dark')
  draw(elapsed,scale,x,y)
 }
 function resize(){
  w=sky.clientWidth;h=sky.clientHeight
  const px=Math.min(devicePixelRatio,2)
  const area=w<=760?w*.83:w*(100-widths[0]-widths[1])/100
  const center=w<=760?w/2:w*(100+widths[0]-widths[1])/200
  const cw=Math.min(area,1.52*h)
  canvas.width=Math.round(cw*px);canvas.height=Math.round(h*px)
  canvas.style.width=cw+'px';canvas.style.left=center+'px'
  field.width=Math.round(w*px);field.height=Math.round(h*px)
  c.setTransform(px,0,0,px,0,0)
  scale=Math.min(.55,.46*area/h)
  render()
 }
 function update(i,n){
  widths[i]=Math.max(12,Math.min(32,Math.round(n)))
  panels[i].style.left=(i?100-widths[i]:widths[i])+'%'
  panels[i].setAttribute('aria-valuenow',widths[i])
  resize()
 }
 function step(now){
  if(now-prev>=1000/30-1){
   if(prev)elapsed+=Math.min(80,now-prev)*.001
   prev=now
   render()
  }
  frame=requestAnimationFrame(step)
 }
 function sync(){
  cancelAnimationFrame(frame)
  prev=0
  if(!stopped&&visible&&!document.hidden&&!$('dialog[open]'))frame=requestAnimationFrame(step)
  labels()
 }
 function init(){
  try{draw=orbitalGlass(canvas)}catch{draw=null}
  if(!draw||!c){
   for(const el of [pause,...panels,canvas,field])el.hidden=true
   labels()
   return
  }
  for(const [i,panel] of panels.entries()){
   panel.addEventListener('pointerdown',e=>panel.setPointerCapture(e.pointerId))
   panel.addEventListener('pointermove',e=>{
    if(!panel.hasPointerCapture(e.pointerId))return
    const u=(e.clientX-sky.getBoundingClientRect().left)/w
    update(i,(i?1-u:u)*100)
   })
   panel.addEventListener('keydown',e=>{
    const n=widths[i],dir=i?-1:1
    const value={ArrowLeft:n-dir,ArrowRight:n+dir,ArrowUp:n+1,ArrowDown:n-1,Home:12,End:32,Enter:22}[e.key]
    if(value!=null){e.preventDefault();update(i,value)}
   })
   panel.ondblclick=()=>update(i,22)
  }
  sky.addEventListener('pointermove',e=>{
   if(stopped||e.pointerType==='touch')return
   const box=sky.getBoundingClientRect()
   tx=(.5-(e.clientX-box.left)/w)*.55;ty=((e.clientY-box.top)/h-.5)*.5
  })
  sky.addEventListener('pointerleave',()=>{tx=ty=0})
  pause.onclick=()=>{stopped=!stopped;remember('still',stopped?'yes':'no');sync()}
  reduced.addEventListener('change',()=>{if(reduced.matches){stopped=true;sync()}})
  document.addEventListener('visibilitychange',sync)
  new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
  new MutationObserver(render).observe(page,{attributes:true,attributeFilter:['data-theme']})
  if('IntersectionObserver' in window)
   new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(sky)
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(sky)
  else window.addEventListener('resize',resize)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();field.hidden=true;cancelAnimationFrame(frame)})
  canvas.addEventListener('webglcontextrestored',()=>{draw=orbitalGlass(canvas);field.hidden=false;resize();sync()})
  resize()
  sync()
 }
 $('#language').addEventListener('click',labels)
 init()
})()
