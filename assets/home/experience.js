// Sync the orbital calendar with the visible entries.
;(()=> {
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
 const topbar = document.querySelector('.topbar')
 const number = n => String(n).padStart(2,'0')
 const cnMode = () => document.documentElement.lang === 'zh-CN'
 function focalLine(){
  const h=topbar.offsetHeight
  return h+(window.innerWidth<=760 ? Math.max(110,(innerHeight-h)*.30) : Math.min(206,(innerHeight-h)*.36))
 }
 let selected=-1, records=entries, frame, currentGroup, onScreen=true
 function localize(){
  previous.setAttribute('aria-label',cnMode()?'上一段经历':'Previous experience')
  next.setAttribute('aria-label',cnMode()?'下一段经历':'Next experience')
  selected=-1
  requestPaint()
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

})()
