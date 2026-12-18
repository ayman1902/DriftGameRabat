// Three short cards the first time someone plays.
import {labels} from './input.js'
import {settings,save} from './settings.js'

const $=id=>document.getElementById(id)
const keys=(...list)=>list.map(k=>'<kbd>'+k+'</kbd>').join('')
const PAGES=[
 ['Drive',[[keys('W','S'),'Gas, and brake or reverse. The arrows work too.'],[keys('A','D'),'Steer'],[keys('Space'),'Handbrake: tap it as you turn to drift'],[keys('Shift'),'Nitro'],[keys('RT','LT'),'On a controller: gas and brake']]],
 ['Your ride',[[keys('Tab'),'Switch car / jet · hold for wheel'],[keys('U'),'Replay your last 20 seconds'],[keys('6'),'Music · stations or your own player'],[keys('G'),'Garage'],[keys('C'),'Change the camera'],[keys('R'),'Back on the road when you are stuck']]],
 ['Rabat',[[keys('M'),'The map: set a route or fast travel'],[keys('Esc'),'Pause, then <strong>Famous Rabat</strong> to be driven to a monument'],[keys('O'),'Photo mode'],[keys('Y','K'),'Time of day and weather']]]
]

export function firstRun(){
 if(settings.guided)return
 const card=$('guideCard')
 let page=0
 function draw(){
  const [title,rows]=PAGES[page]
  $('guideTitle').textContent=title
  $('guideList').innerHTML=rows.map(([k,text])=>'<li><b>'+labels(k)+'</b><span>'+text+'</span></li>').join('')
  $('guideStep').textContent=(page+1)+' / '+PAGES.length
  $('guideNext').textContent=page<PAGES.length-1?'Next':'Start driving'
 }
 $('guideNext').onclick=()=>{
  if(++page<PAGES.length)draw()
  else card.close()
 }
 card.addEventListener('close',()=>{settings.guided=true;save();document.activeElement?.blur()},{once:true})
 draw();card.showModal();$('guideNext').focus()
}
