// The opening animation and the detailed timeline share the same ordered records.
const experienceTimeline = (() => {
 const root = document.getElementById('experience')
 const list = root.querySelector('.xp-list')
 const entries = Array.from(list.children)
 const clock = root.querySelector('.xp-clock')
 const year = clock.querySelector('b')
 const month = clock.querySelector('.dial-time span')
 const count = clock.querySelector('.xp-switch span')
 const [previous, next] = clock.querySelectorAll('button')
 const choices = Array.from(root.querySelectorAll('.xp-choices a'))
 const axis = root.querySelector('.meridian')
 const orbit = clock.querySelector('.dial-progress')
 const needle = clock.querySelector('.dial-needle')
 const motion = matchMedia('(prefers-reduced-motion: reduce)')
 const passage = document.querySelector('.passage')
 const story = passage.querySelector('.passage-text')
 const title = passage.querySelector('.passage-link')
 const ruler = passage.querySelector('.xp-rail')
 const beam = ruler.querySelector('.xp-hairline')

 const topbar = document.querySelector('.topbar')
 const number = n => String(n).padStart(2,'0')
 const clamp = n => Math.max(0,Math.min(n,1))
 const ease = n => { const u=clamp(n);return u*u*(3-2*u) }
 const cnMode = () => document.documentElement.lang === 'zh-CN'
 function focalLine(){
  const h=topbar.offsetHeight
  return h+(window.innerWidth<=760 ? Math.max(110,(innerHeight-h)*.30) : Math.min(206,(innerHeight-h)*.36))
 }
 const dots=[], slides=[]
 let lastStop=-1, selected=-1, records=entries, frame, currentGroup, onScreen=true
 let prevYear=''
 entries.forEach((row,i)=>{
  const fragment=row.querySelector('template').content
  const frame=document.createElement('span')
  frame.className='passage-slide'
  frame.append(fragment.cloneNode(true))
  const dates=row.querySelector('.date').cloneNode(true)
  dates.className='passage-dates'
  frame.append(dates)
  story.append(frame)
  slides.push(frame)
  const dot=document.createElement('a')
  dot.href='#'+row.id
  dot.className='station'
  const label=document.createElement('span')
  const stamp=row.dataset.start.slice(0,4)
  if(stamp!==prevYear){
   label.textContent=stamp
   dot.classList.add('labeled')
   prevYear=stamp
  }
  dot.append(label)
  ruler.append(dot)
  dots.push(dot)
 })
 function localize(){
  const sel=cnMode()?'[lang="zh-CN"]':'[lang="en"]'
  dots.forEach((dot,i)=>{
   const text=Array.from(slides[i].querySelectorAll(sel), el=>el.textContent).join(' · ')
   dot.title=text
   dot.setAttribute('aria-label',text)
  })
  previous.setAttribute('aria-label',cnMode()?'上一段经历':'Previous experience')
  next.setAttribute('aria-label',cnMode()?'下一段经历':'Next experience')
  selected=-1
  requestPaint()
 }
 function flight(p){
  const alpha=ease((p-.195)/.092)*(1-ease((p-1.06)/.23))
  passage.style.opacity=alpha
  passage.style.visibility=alpha>0?'visible':'hidden'
  if(passage.inert !== (alpha<.3))passage.inert=alpha<.3
  if(alpha===0)return
  const pos=clamp((p-.276)/.721)*(entries.length-1)
  const i=Math.round(pos)
  // The tracer slows at each milestone and moves faster between milestones.
  const floor=Math.floor(pos)
  const progress=(floor+ease((pos-floor-.10)/.80))/(entries.length-1)
  beam.firstElementChild.style.transform='scaleX('+progress+')'
  beam.lastElementChild.style.left=(100*progress)+'%'
  if(i!==lastStop){
   if(lastStop>=0){
    dots[lastStop].removeAttribute('aria-current')
    slides[lastStop].classList.remove('is-here')
   }
   dots[i].setAttribute('aria-current','step')
   slides[i].classList.add('is-here')
   title.href=dots[i].getAttribute('href')
   dots.forEach((dot,j)=>dot.classList.toggle('passed',j<i))
   const y=entries[i].dataset.start.slice(0,4)
   dots.forEach(dot=>dot.classList.toggle('year-now',dot.textContent===y))
   if(lastStop>=0 && story.animate && !motion.matches){
    story.getAnimations().forEach(animation=>animation.cancel())
    story.animate([{opacity:.42,transform:'translateY('+(i>lastStop?9:-9)+'px)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.2,.7,.25,1)'})
   }
   lastStop=i
  }
 }
 function paint(){
  frame=0
  if(!onScreen)return
  const bounds=list.getBoundingClientRect()
  const origin=records[0].querySelector('.waypoint').getBoundingClientRect()
  const start=origin.top+origin.height*.5
  const nodes=records.map(item=>{
   const box=item.querySelector('.waypoint').getBoundingClientRect()
   return box.top+box.height*.5-start
  })
  const length=nodes[nodes.length-1]||1
  const pin=focalLine()
  const pos=Math.max(0,Math.min(pin-start,length))
  const index=nodes.reduce((best,val,i)=>Math.abs(val-pos)<Math.abs(nodes[best]-pos)?i:best,0)
  const progress=pos/length
  axis.style.top=(start-bounds.top)+'px'
  axis.style.height=length+'px'
  axis.firstElementChild.style.transform='scaleY('+progress+')'
  axis.lastElementChild.style.transform='translateY('+pos+'px)'
  const fraction=motion.matches?index/(records.length-1):progress
  orbit.style.strokeDashoffset=1-fraction
  needle.style.transform='rotate('+(fraction*360)+'deg)'
  if(selected===index)return
  selected=index
  const [y,m]=records[index].dataset.start.split('-')
  year.textContent=y
  month.textContent=cnMode()?Number(m)+' 月':new Intl.DateTimeFormat('en',{month:'long'}).format(new Date(Number(y),Number(m)-1,1))
  count.textContent=number(index+1)+' / '+number(records.length)
  previous.disabled=index===0
  next.disabled=index===records.length-1
  records.forEach((row,i)=>{
   row.classList.toggle('visited',i<index)
   if(i===index)row.setAttribute('aria-current','step')
   else row.removeAttribute('aria-current')
  })
 }
 function requestPaint(){
  if(!frame&&onScreen)frame=requestAnimationFrame(paint)
 }
 function applyGroup(hash){
  if(!['#education','#internships','#experience'].includes(hash)&&!hash.startsWith('#xp-'))return
  const group=hash.startsWith('#xp-')?'experience':hash.slice(1)
  if(group===currentGroup)return
  currentGroup=group
  choices.forEach(a=>{
   if(a.hash==='#'+group)a.setAttribute('aria-current','true')
   else a.removeAttribute('aria-current')
  })
  entries.forEach(item=>{
   item.hidden=group!=='experience'&&item.dataset.group!==group
   item.removeAttribute('aria-current')
  })
  records=entries.filter(item=>!item.hidden)
  selected=-1
  requestPaint()
 }
 function jump(row,instant){
  if(!row)return
  const rect=row.querySelector('.waypoint').getBoundingClientRect()
  const pin=focalLine()
  const y=scrollY+rect.top+rect.height*.5-pin
  window.scrollTo({top:y,behavior:instant||motion.matches?'instant':'smooth'})
 }
 previous.onclick=()=>jump(records[selected-1],false)
 next.onclick=()=>jump(records[selected+1],false)
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]')
  if(!link||event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
  applyGroup(link.hash)
  if(!link.hash.startsWith('#xp-'))return
  const target=document.getElementById(link.hash.slice(1))
  if(!target)return
  event.preventDefault()
  history.pushState(null,'',link.hash)
  jump(target,true)
  target.tabIndex=-1
  target.focus({preventScroll:true})
 })
 function followHash(){
  applyGroup(location.hash)
  requestPaint()
 }
 window.addEventListener('scroll',requestPaint,{passive:true})
 window.addEventListener('resize',requestPaint,{passive:true})
 window.addEventListener('pageshow',followHash)
 window.addEventListener('hashchange',followHash)
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([e])=>{
   onScreen=e.isIntersecting
   if(onScreen)requestPaint()
  },{rootMargin:'120px 0px'})
  observer.observe(list)
 }
 if('ResizeObserver' in window){
  const sizes=new ResizeObserver(requestPaint)
  for(const element of [document.body,list,...entries])sizes.observe(element)
 }
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 followHash()
 localize()
 root.classList.add('sync')
 return { flight }
})()
