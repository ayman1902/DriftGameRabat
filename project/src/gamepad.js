// Controller support for menus and the in-game shortcuts. Driving and flight
// axes are read by the simulation.
const press=code=>{
 window.dispatchEvent(new KeyboardEvent('keydown',{code}))
 window.dispatchEvent(new KeyboardEvent('keyup',{code}))
}
const $=id=>document.getElementById(id)
function screen(){
 const dialog=document.querySelector('dialog[open]')
 if(dialog)return dialog
 for(const id of ['garage','photo','pauseMenu','menu','home'])if(!$(id).hidden)return $(id)
 return null
}
// Move focus to the closest control in the direction pushed.
function move(root,dx,dy){
 const all=[...root.querySelectorAll('button,input')].filter(e=>!e.disabled&&e.getClientRects().length)
 if(!all.length)return
 const from=all.includes(document.activeElement)?document.activeElement:null
 if(!from){all[0].focus();return}
 const mid=e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
 const [x,y]=mid(from)
 let best,score=Infinity
 for(const e of all){
  const [u,v]=mid(e),along=(u-x)*dx+(v-y)*dy,across=Math.abs((u-x)*dy)+Math.abs((v-y)*dx)
  if(e!==from&&along>6&&along+across*2.4<score){score=along+across*2.4;best=e}
 }
 best?.focus();best?.scrollIntoView({block:'nearest'})
}
export function pads(){
 let held=[],repeat=0
 window.addEventListener('pointerdown',()=>document.body.classList.remove('pad'))
 const state={current:null,
  rumble(strong,weak,duration){
   this.current?.vibrationActuator?.playEffect?.('dual-rumble',{duration,strongMagnitude:strong,weakMagnitude:weak})?.catch(()=>{})
  },
  poll(dt){
  const pad=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.mapping==='standard')||null
  state.current=pad
  if(!pad){held=[];return}
  const down=pad.buttons.map(b=>b.pressed),hit=i=>down[i]&&!held[i]
  const root=screen()
  const pressed=[0,1,4,5,8,9,12,13,14,15].filter(hit)
  held=down
  if(down.some(Boolean))document.body.classList.add('pad')
  if(pressed.includes(9)){
   if(root?.tagName==='DIALOG')root.close()
   else press(root?.id==='home'?'Enter':'Escape')
   return
  }
  if(!root){
   for(const [button,code] of [[8,'KeyC'],[12,'KeyR'],[13,'KeyV'],[14,'KeyM'],[15,'KeyE']])if(pressed.includes(button))press(code)
   return
  }
  // In photo mode the sticks fly the camera; A takes the picture.
  if(root.id==='photo'){
   if(pressed.includes(0))press('Enter')
   if(pressed.includes(1))press('Escape')
   if(pressed.includes(8))press('KeyL')
   return
  }
  const [x,y]=pad.axes
  const dx=down[15]||x>.6?1:down[14]||x<-.6?-1:0,dy=down[13]||y>.6?1:down[12]||y<-.6?-1:0
  repeat-=dt
  if(!dx&&!dy)repeat=0
  else if(repeat<=0){
   repeat=.22
   const el=document.activeElement
   if(el?.type==='range'&&dx){el.value=+el.value+dx*(+el.step||5);el.dispatchEvent(new Event('input'))}
   else move(root,dx,dy)
  }
  if(pressed.includes(4)||pressed.includes(5)){
   const next=pressed.includes(5)
   if(root.id==='garage')press(next?'KeyE':'KeyQ')
   if(root.id==='home')press(next?'ArrowRight':'ArrowLeft')
  }
  if(pressed.includes(0)){
   if(root.contains(document.activeElement))document.activeElement.click()
   else move(root,0,1)
  }
  if(pressed.includes(1)){
   if(root.tagName==='DIALOG')root.close()
   else if(root.id!=='home')press('Escape')
  }
 }}
 return state
}
