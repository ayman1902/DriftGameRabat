// Moving around menus without a mouse, shared by the keyboard and controllers.
const $=id=>document.getElementById(id)
export function screen(){
 const dialog=document.querySelector('dialog[open]')
 if(dialog)return dialog
 for(const id of ['garage','photo','pauseMenu','menu','home'])if(!$(id).hidden)return $(id)
 return null
}
const controls=root=>[...root.querySelectorAll('button,input')].filter(e=>!e.disabled&&e.getClientRects().length)
function show(el){
 if(!el)return
 document.body.classList.add('pad')
 el.focus();el.scrollIntoView({block:'nearest'})
}
// The next or previous control, in reading order.
export function next(root,by){
 const all=controls(root),i=all.indexOf(document.activeElement)
 show(all[i<0?0:(i+by+all.length)%all.length])
}
// The closest control in the direction pushed.
export function toward(root,dx,dy){
 const all=controls(root)
 const from=all.includes(document.activeElement)?document.activeElement:null
 if(!from)return show(all[0])
 const mid=e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
 const [x,y]=mid(from)
 let best,score=Infinity
 for(const e of all){
  const [u,v]=mid(e),along=(u-x)*dx+(v-y)*dy,across=Math.abs((u-x)*dy)+Math.abs((v-y)*dx)
  if(e!==from&&along>6&&along+across*2.4<score){score=along+across*2.4;best=e}
 }
 show(best)
}
// Left and right change a slider or a setting. False when nothing changed.
export function adjust(by){
 const el=document.activeElement
 if(el?.type==='range'){
  el.value=+el.value+by*(+el.step>1?+el.step:5)
  el.dispatchEvent(new Event('input'))
  return true
 }
 if(!el?.classList.contains('row'))return false
 if(by<0&&el.onback)el.onback()
 else el.click()
 return true
}
