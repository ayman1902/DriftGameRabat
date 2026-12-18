import {labels} from './input.js'
// Small pieces shared by the menus: control lists and settings rows.
export const value=(id,text)=>document.getElementById(id).querySelector('strong').textContent=text

export function controlSets(pullDown,bomber=false){
 const [pull,dive]=pullDown?['↓','↑']:['↑','↓']
 const jet=[['← →','Rudder'],[pull+' / '+dive,'Pull up / dive'],['W / S','Throttle'],['A / D','Roll'],['X','Level the wings'],['V','Landing gear']]
 jet.push(['2','Pilot career / next mission'],['0','Formation wingman'],['T','Wingtip paint'],['C','Chase / wide / cockpit / flyby'],['Ctrl + '+pull,'Manual high angle · F-22 / Su-35'],['H','Hold for instruments'],['5','Dogfight / free flight'],['Space / E','Cannon / missile'],['Q / F','Target / flares'])
 if(!bomber)jet.push(['Z','Airbrake'],['Shift','Afterburner'])
 return {
  car:['Cars',[['W / S','Gas, brake, reverse'],['A / D','Steer'],['Space','Handbrake drift'],['Shift','Nitro'],['T','Auto cruise'],['0','Manual / automatic'],['PgUp / PgDn','Shift up / down'],['B','Go to the Drift Park'],['E','Horn'],['R','Reset ride']]],
  bike:['Motorbike',[['W / S','Gas and brake'],['A / D','Lean and steer'],['W + X','Wheelie'],['Space','Drift'],['Shift','Nitro'],['R','Reset ride']]],
  fighter:[bomber?'Bomber':'Fighter jets',jet],
  liner:['Airliners',[['A / D','Bank and turn'],[pull+' / '+dive,'Climb / descend'],['W / S','Throttle'],['X','Level the wings'],['V','Landing gear'],['J / L','Take off / landing']]],
  heli:['Helicopters',[['W / S','Forward / back'],['A / D','Turn'],['Space / Shift','Climb / descend'],['Q / E','Slide sideways'],['R','Reset ride']]],
  boat:['Boats',[['W / S','Power ahead / astern'],['A / D','Helm'],['Shift','Full power'],['C','Camera, on board'],['R','Back to the start']]],
  sub:['Submarine',[['W / S','Power ahead / astern'],['A / D','Helm'],['Space','Dive'],['X','Surface'],['C','Camera and periscope'],['R','Back to the start']]],
  any:['Anywhere',[['Tab','Quick switch · hold for wheel'],['4','Midnight drift challenge'],['U','Replay'],['6','Music / external player'],['7 8 9','Previous / play / next'],['C','Camera'],['M','Map'],['Esc','Pause or go back'],['H','Hide road HUD / hold for flight instruments'],['Y','Time of day'],['K','Weather'],['O','Photo mode'],['N','Mute'],['F','Fullscreen']]],
  pad:['Controller',[['Left stick','Steer or fly'],['RT / LT','Gas / brake'],['A','Drift or climb'],['B','Nitro / back'],['LB / RB','Roll'],['Back','Camera'],['D-pad right','Horn / siren'],['Start','Pause']]]
 }
}

export function keyList(element,rows){
 element.replaceChildren(...rows.map(([keys,action])=>{
  const row=document.createElement('div'),label=document.createElement('span'),key=document.createElement('kbd')
  label.textContent=action;key.textContent=labels(keys);row.append(label,key)
  return row
 }))
}

export function howToPlay(element,pullDown){
 element.replaceChildren(...Object.entries(controlSets(pullDown)).filter(([key])=>['car','fighter','any','pad'].includes(key)).map(([,v])=>v).map(([title,rows])=>{
  const section=document.createElement('section'),heading=document.createElement('h3'),list=document.createElement('div')
  heading.textContent=title;list.className='keyList';keyList(list,rows);section.append(heading,list)
  return section
 }))
}
