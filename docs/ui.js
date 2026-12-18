const el=id=>document.getElementById(id)
const press=(b,state)=>b.setAttribute('aria-pressed',String(state))
const dialog=el('cinema'),film=dialog.querySelector('video')
function preview(){
 if(!dialog.open)dialog.showModal()
 film.play().catch(()=>{})
}
document.querySelectorAll('.watch').forEach(b=>b.onclick=preview)
dialog.querySelector('button').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onclose=()=>{film.pause();film.currentTime=0}
if(location.hash==='#gameplay')preview()
function menu(on){
 el('menu').setAttribute('aria-expanded',String(on))
 el('links').classList.toggle('open',on)
}
el('menu').onclick=()=>menu(!el('links').classList.contains('open'))
document.querySelectorAll('header a').forEach(a=>a.onclick=()=>menu(false))
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
document.querySelectorAll('.modeList button').forEach(b=>b.onclick=()=>{
 for(const other of b.parentElement.children)press(other,b===other)
 el('capture').src='img/v3-'+b.dataset.image+'.png'
 el('capture').alt=b.dataset.alt
})
for(const id of ['azerty','qwerty'])el(id).onclick=()=>{
 const az=id==='azerty'
 press(el('azerty'),az);press(el('qwerty'),!az)
 const keys=document.querySelectorAll('dl kbd')
 keys[0].textContent=az?'Z':'W';keys[2].textContent=az?'Q':'A'
}
for(const id of ['road','air'])el(id).onclick=()=>{
 const stage=document.querySelector('.journey')
 window.scrollTo({top:stage.offsetTop+(id==='road'?0:(stage.offsetHeight-stage.firstElementChild.clientHeight)*.82),behavior:'smooth'})
}
