// Controller support for menus and the in-game shortcuts. Driving and flight
// axes are read by the simulation.
const press=code=>{
 window.dispatchEvent(new KeyboardEvent('keydown',{code}))
 window.dispatchEvent(new KeyboardEvent('keyup',{code}))
}
import {screen,next,toward,adjust} from './navigate.js'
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
   if(dx&&!adjust(dx))toward(root,dx,0)
   else if(dy)next(root,dy)
  }
  if(pressed.includes(4)||pressed.includes(5)){
   const next=pressed.includes(5)
   if(root.id==='garage')press(next?'KeyE':'KeyQ')
   if(root.id==='home')press(next?'ArrowRight':'ArrowLeft')
  }
  if(pressed.includes(0)){
   if(root.contains(document.activeElement))document.activeElement.click()
   else next(root,1)
  }
  if(pressed.includes(1)){
   if(root.tagName==='DIALOG')root.close()
   else if(root.id!=='home')press('Escape')
  }
 }}
 return state
}
