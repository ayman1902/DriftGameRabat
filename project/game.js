import {runwayData} from './src/runway.js'
import {airfield} from './src/airfield.js'
import {cockpit} from './src/cockpit.js'
import {guide} from './src/guide.js'
import {showroom} from './src/garage.js'
import {dress,tuneOf} from './src/tune.js'
import {value,controlSets,keyList,howToPlay} from './src/menus.js'
import {playable,vehicleIndex,choice,lineup,aircraft,boats,craft,isHeli,sportJet,isFighter,isRoadSlot} from './src/vehicles.js'
import {sea,openness} from './src/sea.js'
import {wake,boatOf,isSub,SEA} from './src/boats.js'
import {disableNavy} from './src/carrier.js'
import {midnight} from './src/midnight.js'
import {duel} from './src/duel.js'
import {stations} from './src/radio.js'
import {replay} from './src/replay.js'
import {binding,labels,rebind} from './src/input.js'
import {settings,save} from './src/settings.js'
import {pads} from './src/gamepad.js'
import {cityView} from './src/cityView.js'
import {weathers,rainfall} from './src/weather.js'
import {corniche} from './src/corniche.js'
import {jumps} from './src/jumps.js'
import {heightAt} from './src/ramps.js'
import {props} from './src/props.js'
import {smoother} from './src/smooth.js'
import {screen as openScreen,next,toward,adjust} from './src/navigate.js'
import {photoMode} from './src/photo.js'
import {people,cityStep} from './src/city.js'
import {controls} from './src/navigation.js'
import {clearRoute} from './src/streets.js'
import {audioSystem} from './src/audio.js'
import * as T from 'three'
import {clamp,ground,places,nearby,data} from './src/island.js'
import {tramCars} from './src/tram.js'
import {skyWater} from './src/art.js'
import {world} from './src/world.js'
import {rides,blob} from './src/rides.js'
import {cloudBanks} from './src/clouds.js'
import {shiftGear} from './src/roadPhysics.js'
import {airframes,instruments} from './src/airframe.js'
import {squadron} from './src/squadron.js'
import {$,drawMap,hud,map,hints,toast} from './src/hud.js'
import {p,keys,readController,change,airportStart,step,traffic,cruise,autopilot,reset,angle,damp} from './src/sim.js'
import {famous} from './src/famous.js'
import {firstRun} from './src/firstrun.js'

import {effects,avoidWalls,tireMarks} from './src/effects.js'
const desktop=document.documentElement.dataset.runtime==='windows' && window.chrome?.webview
let stage='graphics'
function run(){
 const canvas=$('view')
 let context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
 if(!context)context=canvas.getContext('webgl2',{antialias:false,alpha:false})
 if(!context)throw new Error('WebGL 2 is unavailable in this session.')
 stage='renderer'
 const renderer=new T.WebGLRenderer({canvas,context,alpha:false})
 stage='scenery'
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.09,5500)
 scene.fog=new T.FogExp2(0xf6d3b0,.00176)
 const ambient=new T.HemisphereLight(0xd7e7ff,0xe5c4ad,1.73)
 scene.add(ambient)
 let sun=new T.DirectionalLight(0xffd499,2.42)
 sun.position.set(-740,450,-380);scene.add(sun,sun.target)
 sun.castShadow=true
 const sc=sun.shadow.camera
 Object.assign(sc,{left:-103,right:103,top:103,bottom:-103,near:4,far:620});sc.updateProjectionMatrix()
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00024;sun.shadow.normalBias=.065
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 let sx=Infinity,sz=Infinity,shading=false
 const banks=cloudBanks(scene)
 const sky=skyWater(scene,{sea,openness}), landscape=world(scene), {models,lamps,jets}=rides()
 const weather={kind:weathers[settings.weather]?settings.weather:'clear',rain:0}
 for(const model of models)model.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 // Live reflections in the paint of the cars and the bike: one face of a small
 // cube map is redrawn each frame, and only while there is frame rate to spare.
 const mirror=new T.WebGLCubeRenderTarget(128),probe=new T.CubeCamera(.6,320,mirror)
 let face=-1,shiny=null,shared=[]
 function reflect(model){
  if(!settings.reflections||quality===2||p.type>1||home||fps&&fps<38)return
  probe.position.set(p.x,p.y+1.1,p.z)
  const seen=model.visible
  model.visible=false
  if(face<0){
   probe.update(renderer,scene);face=0
   // Every road vehicle reflects the live cube.
   shiny=new Set()
   models.forEach((m,i)=>{if(isRoadSlot(i))m.traverse(o=>{for(const k of [o.material].flat())if(k?.envMap)shiny.add(k)})})
   for(const k of shiny){k.envMap=mirror.texture;k.needsUpdate=true}
  }else{
   // Glass, chrome and paint are shared with traffic and parked cars. They
   // must not be drawn into the cube they sample (a feedback loop), so they
   // are hidden while the probe draws. The list is refreshed once per cycle.
   if(face===0){
    shared=[]
    scene.traverse(o=>{if(o.isMesh&&[o.material].flat().some(k=>shiny.has(k)))shared.push(o)})
   }
   probe.updateMatrixWorld()
   const shown=shared.map(o=>o.visible)
   for(const o of shared)o.visible=false
   renderer.setRenderTarget(mirror,face);renderer.render(scene,probe.children[face]);renderer.setRenderTarget(null)
   shared.forEach((o,i)=>o.visible=shown[i])
   face=(face+1)%6
  }
  model.visible=seen
 }
 models.forEach(dress)
 const field=airfield(scene,models)
 scene.add(camera)
 const periods=[
  ['Sunset',[-.85,.25,-.45],0xf7ba80,2.3,0xffeadf,1.44,0xffc7a6,.18,.6],
  ['Night',[-.21,.47,-.9],0xa3bfff,.86,0x889de2,.63,0x243152,1,0],
  ['Morning',[.84,.36,-.3],0xffdfb8,2.12,0xf0f6ff,1.66,0xf8ddca,.05,.25],
  ['Noon',[.4,.95,.21],0xfff5df,2.35,0xdcefff,1.85,0xb8d4ea,0,0]
 ]
 let period=0,light
 function setTime(i){
  period=i%periods.length
  const [name,xyz,color,power,fill,strength,haze,night,dusk]=periods[period]
  const sky=weathers[weather.kind]
  ambient.color.set(fill);ambient.intensity=strength*sky.ambient;ambient.groundColor.set(period===1?0x9689bc:0xe5c4ad)
  sun.color.set(color);sun.intensity=power*sky.sun
  scene.fog.color.set(haze).lerp(new T.Color(night>.5?0x1b2233:weather.kind==='fog'?0xc3c9d1:0x8f9aa8),sky.cover)
  if(sky.cover)ambient.color.lerp(new T.Color(0xc4d0e0),.6)
  light={dir:new T.Vector3(...xyz).normalize(),haze:scene.fog.color.clone().convertLinearToSRGB().toArray(),night,dusk:dusk*(1-sky.cover),cover:sky.cover}
  landscape.lighting(night);landscape.wet(sky.rain,light.haze);sx=Infinity
  weather.rain=sky.rain;p.wet=sky.rain
  value('daytime',name);$('lightKey').querySelector('span').textContent=name
  value('weather',sky.name);$('weatherKey').querySelector('span').textContent=sky.name
 }
 function setWeather(kind){
  weather.kind=settings.weather=kind;save();setTime(period)
 }
 const nextWeather=()=>{const all=Object.keys(weathers);setWeather(all[(all.indexOf(weather.kind)+1)%all.length])}
 setTime(0)
 $('daytime').onclick=()=>setTime(period+1)
 $('weather').onclick=nextWeather
 $('daytime').onback=()=>setTime(period+periods.length-1)
 $('weather').onback=()=>{nextWeather();nextWeather()}
 const rain=rainfall(scene),coast=corniche(scene)
 jumps(scene)
 const clutter=props(scene)
 // Knocks reach the hands through the controller.
 let felt={hit:0,knock:0,thud:0,buzz:0}
 function feel(dt){
  if(p.type===2)return
  if(p.hit!==felt.hit){
   if(p.impact>5)p.damage=Math.min(4,(p.damage||0)+p.impact/14)
   controller.rumble(Math.min(1,p.impact/13),.7,240)
  }else if((p.knock||0)!==felt.knock)controller.rumble(Math.min(.8,p.knockForce/14),.5,150)
  else if((p.thud||0)!==felt.thud)controller.rumble(Math.min(.9,p.thudForce/8),.35,130)
  else if((felt.buzz+=dt)>.09){
   felt.buzz=0
   const slide=p.scrub>.45?.32:0,rough=p.off&&Math.abs(p.speed)>4?.3:0
   if(slide||rough)controller.rumble(rough*.6,slide+rough*.5,120)
  }
  felt.hit=p.hit;felt.knock=p.knock||0;felt.thud=p.thud||0
 }
 const interior=cockpit(camera)
 const particles=effects(scene),tracks=tireMarks(scene)
 const shadow=blob(3.85,6.85)
 scene.add(...models,shadow)
 const population=cityView(scene),directions=guide(scene)
 stage='controls'
 // Come back to the last ride.
 Object.assign(p,{type:settings.type,car:settings.car,plane:aircraft[settings.plane]?settings.plane:0,boat:boats[settings.boat]?settings.boat:0,aircraftPitch:settings.pullDown})
 const foam=wake(scene),scope=$('periscope')
 // Migrate legacy saves before any preview can select a removed model.
 if(!Number.isInteger(p.car)||!playable.some(i=>choice(i)[0]===0&&choice(i)[1]===p.car))p.car=0
 if(!playable.some(i=>choice(i)[0]===2&&choice(i)[1]===p.plane))p.plane=0
 if(p.type!==2)p.type=0
 disableNavy()
 let camAx=0,jolt=0,lastHit=0,savedCar=p.car,savedPlane=p.plane,home=true,startMode="air",paused=true,hide=false,cam=0,quality=settings.quality??1,scale=1,yaw=p.yaw,orbit=-.36,lift=0,intro=true,drag,fps=0
 const sfx=audioSystem()
 const challenge=midnight(scene,p,models,toast)
 const battle=duel(scene,models,p,keys,sfx)
 const sorties=squadron(scene,p,models,toast)
 const fighterDetails=airframes(models),pit=instruments($('pit'))
 let passTime=-1
 const passPoint=new T.Vector3()
 function mission(n){
  keys.clear();clearRoute()
  if(n>2){sorties.stop();toast('Free flight  ·  2 Flight school');return}
  const index=p.type===2&&[0,8].includes(p.plane)?p.plane:[0,8].includes(savedPlane)?savedPlane:0
  select(2,index);startMode='air'
  if(home)play()
  if(n===2)airportStart('approach')
  else reset(['Air course',0,0,0])
  orbit=lift=cam=0;intro=false;hide=false;$('hud').hidden=paused
  sorties.start(n);yaw=p.yaw
  toast(n===2?'Reduced power  ·  Land and brake with S':'Fly through the green gates  ·  0 Formation')
 }
 $('pilotNow').onclick=()=>mission(0)
 function applyTune(){
  const look=p.type===0?tuneOf(vehicleIndex(p)):{}
  p.setup=p.type===0?(look.setup||([1,6,9].includes(p.car)?'drift':'stock')):undefined
  p.upgrades=look
 }
 function select(i,variant){
  passTime=-1;if(i!==2&&cam===3)cam=0
  sorties.stop();challenge.stop();battle.clear();change(i,variant);intro=false;orbit=lift=0;yaw=p.yaw
  p.siren=false
  applyTune()
  Object.assign(settings,{type:p.type,car:p.car,plane:p.plane,boat:p.boat});save()
 }
 function size(){
  let dpr=Math.min(devicePixelRatio,Math.max(1920/innerWidth,1080/innerHeight))
  if(quality===0)scale=1
  if(quality===2)scale=.67
  if(quality===3)scale=settings.resolution/100
  $('customScale').hidden=quality!==3
  $('scaleLabel').textContent=settings.resolution+'%'
  $('resolution').value=settings.resolution
  if(renderer.getPixelRatio()!==dpr*scale)renderer.setPixelRatio(dpr*scale)
  if(canvas.width!==Math.floor(innerWidth*dpr*scale)||canvas.height!==Math.floor(innerHeight*dpr*scale))renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  if(paused&&!home&&$('garage').hidden){
   if(!$('menu').hidden)map(p,true)
   renderer.render(scene,camera)
  }
  value('quality',['Quality','Balanced','Performance','Custom'][quality])
  $('performance').textContent=$('view').width+' × '+$('view').height+(fps?'   •   '+Math.round(fps)+' FPS':'')
 }
 // Every screen remembers where it was opened from, so Back and Esc always
 // return exactly one step.
 let mapFrom='game',garageFrom='game'
 function pause(v,page='pause'){
   paused=v;keys.clear();drag=null
   $('pauseMenu').hidden=!(v&&page==='pause');$('menu').hidden=!(v&&page==='map')
   $('hud').hidden=v||hide
   sfx.pause(v)
   if(!v){hud(p);return}
   if(page==='map')refreshMap()
   else{
    $('pauseRide').textContent=lineup[vehicleIndex(p)][0]
    keyList($('pauseKeys'),controlSets(p.aircraftPitch,p.type===2&&craft(p).kind==='bomber')[rideKind()][1])
   }
   size()
 }
 const rideKind=()=>p.type===3?(isSub(p)?'sub':'boat'):p.type===0?'car':p.type===1?'bike':isHeli(p)?'heli':sportJet(p)?'fighter':'liner'
 function openMap(from){mapFrom=from;pause(true,'map')}
 const mapBack=()=>pause(mapFrom==='pause')
 const garage=showroom(renderer,models,p,(type,i)=>{
  select(type,i);cam=0;if(!home)toast(lineup[vehicleIndex(p)][0])
 },picked=>{
  if(home)showHome()
  else if(picked||garageFrom==='game')pause(false)
  else pause(true,garageFrom)
 },applyTune)
 function openGarage(){
  garageFrom=!$('pauseMenu').hidden?'pause':!$('menu').hidden?'map':'game'
  paused=true;keys.clear();drag=null;sfx.pause(true)
  $('menu').hidden=$('pauseMenu').hidden=$('hud').hidden=true
  $('home').hidden=true;garage.open()
 }
 $('openGarage').onclick=$('fromPause').onclick=openGarage
 function full(){
   if(desktop){desktop.postMessage('fullscreen');return}
   let f=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
   f?.catch(()=>toast('Use F11 for fullscreen'))
 }
 function volume(){
   const level=Math.round(sfx.volume*100)
   $('volume').value=level
   value('sound',level?'On · '+level+'%':'Muted')
 }
 function mute(){
  sfx.toggle();volume();settings.volume=Math.round(sfx.volume*100);save();sfx.pause(paused)
  // Say so: a stray key press should not leave the game silent for good.
  toast(sfx.volume?'Sound on':'Sound off  ·  press N to turn it on')
 }
 sfx.mix({engine:settings.engineVol/100,world:settings.worldVol/100,music:settings.musicVol/100,clicks:settings.clicks})
 sfx.set(settings.volume/100)
 // Sound can only start after a click or a key. Menus keep their own clicks.
 window.addEventListener('pointerdown',()=>sfx.unlock())
 window.addEventListener('keydown',()=>sfx.unlock())
 window.addEventListener('focus',()=>sfx.wake())
 navigator.mediaDevices?.addEventListener?.('devicechange',()=>setTimeout(()=>{sfx.rebuild();sfx.pause(paused)},600))
 document.addEventListener('visibilitychange',()=>sfx.sleep(document.hidden))
 let hovered
 const backwards=b=>b.hasAttribute('data-close')||b.id==='leave'||b.id==='mapBack'
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)sfx.ui(backwards(b)?'back':'select')})
 for(const type of ['pointerover','focusin'])document.addEventListener(type,e=>{
  const b=e.target.closest?.('button')
  if(b&&b!==hovered){hovered=b;sfx.ui('move')}
 })
 for(const id of ['engineVol','worldVol','musicVol']){
  $(id).value=settings[id]
  $(id).oninput=e=>{settings[id]=+e.target.value;save();sfx.mix({[id.slice(0,-3)]:settings[id]/100})}
 }
 $('volume').oninput=e=>{sfx.set(e.target.value/100);settings.volume=+e.target.value;save();volume();sfx.pause(paused)}
 window.addEventListener('resize',()=>{size();if(home&&$('garage').hidden)showHome()})
 window.addEventListener('blur',()=>{if(!paused&&!intro)pause(true);keys.clear()})
 $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();pause(true);$('loadingText').textContent='Restoring graphics…';$('loading').hidden=false})
 $('view').addEventListener('webglcontextrestored',()=>{$('loading').hidden=true;size()})
 if(desktop){
  $('exitHome').hidden=$('quit').hidden=false
  $('exitHome').onclick=()=>desktop.postMessage('exit')
  $('quit').onclick=()=>desktop.postMessage('exit')
  $('platform').textContent='Laptop edition   /   v'+GAME_VERSION
 }
 const pitchLabel=()=>value('pitchMode',p.aircraftPitch?'↓ pulls up':'↑ pulls up')
 function switchPitch(){
  p.aircraftPitch=!p.aircraftPitch
  settings.pullDown=p.aircraftPitch;save()
  pitchLabel()
  if(p.type===2)hints(true,p)
 }
 function flyFrom(mode){
  clearRoute();airportStart(mode);select(2);cam=0;keys.clear();pause(false)
  if(mode==='catapult'||mode==='trap'||mode==='skijump'){toast(isHeli(p)?(mode==='trap'?'Helicopter carrier ahead  ·  Come down on a white circle':'On the carrier  ·  Hold Space to lift off'):mode==='catapult'?'On the catapult  ·  Hold W and hold on':mode==='skijump'?'Ski-jump carrier  ·  Hold W: full power up the ramp':'Carrier ahead  ·  Stay on the yellow line and touch the deck');return}
  toast(isHeli(p)?(mode==='departure'?'Helipad  ·  Hold Space to lift off':'Hover above the field  ·  Shift to descend'):mode==='departure'?'Rabat–Salé  ·  W for power  ·  Pull up at '+Math.ceil(runwayData(p).rotate*3.6)+' km/h':'Final approach  ·  Keep wings level  ·  S to brake on touchdown')
 }
 $('depart').onclick=()=>flyFrom('departure')
 $('approach').onclick=()=>flyFrom('approach')
 $('pitchMode').onclick=switchPitch
 $('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
 $('openMap').onclick=()=>openMap('pause');$('mapBack').onclick=mapBack
 // Recovery when something goes wrong: put the ride back on the road, or
 // reload the whole game.
 const resetRide=()=>{if(sorties.mode>=0){mission(sorties.mode);return}keys.clear();reset();select(p.type);toast('Ride reset')}
 $('unstick').onclick=e=>{e.currentTarget.blur();resetRide()}
 $('resetRide').onclick=()=>{resetRide();pause(false)}
 $('restartGame').onclick=()=>location.reload()
 $('full').onclick=full;$('sound').onclick=mute;volume()
 $('resolution').oninput=e=>{settings.resolution=+e.target.value;save();size()}
 const graphics=by=>{quality=(quality+by)%4;settings.quality=quality;save();scale=1;size()}
 $('quality').onclick=()=>graphics(1)
 $('quality').onback=()=>graphics(3)
 const tape=replay({models,camera,player:p,notify:toast,
  select(type,id){clearRoute();select(type,id);cam=0;yaw=p.yaw;flightFrame=null;keys.clear()},
  pause(v){pause(v);$('pauseMenu').hidden=true},
  draw(fly,model){
   $('pit').hidden=true;
   interior(false,p,t);shadow.visible=false
   landscape(camera,fly?1700:850);sky(camera,t,light);renderer.render(scene,camera)
  }
 })
 window.addEventListener('blur',()=>{if(tape.held)tape.input('Tab',false)})
 const visit=famous(p,{
  open:()=>keys.clear(),
  // From the title screen or the pause menu, get into a car and play.
  start:()=>{
   if(home)play()
   else if(paused)pause(false)
   if(p.type!==0){select(0);cam=0}
  },
  travel:place=>{if(p.type===3)select(0);reset(place);select(p.type)},
  drive:autopilot,toast
 })
 const refreshMap=controls(p,()=>map(p,true),()=>pause(false),place=>{
   if(place===places.at(-1)||p.type===3)select(0)
   reset(place);select(p.type);pause(false);toast(place[0])
 })
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(listening){
   e.preventDefault()
   if(e.code==='Escape'){listening=null;settingsLabels();return}
   const letter=e.key?.toUpperCase()
   if(!/^[A-Z]$/.test(letter))return
   rebind(listening,letter);listening=null;settingsLabels();return
  }
  const code=binding(e)
  if(e.ctrlKey&&!paused&&p.type===2)e.preventDefault()
  if(tape.active||tape.menu||(!paused&&!document.querySelector('dialog[open]')&&(code==='Tab'||code==='KeyU'))){
   e.preventDefault()
   if(!e.repeat||code.startsWith('Arrow'))tape.input(code,true)
   return
  }
  // Arrows work every menu: up and down move, left and right change.
  const menu=openScreen()
  if(menu&&menu.id!=='garage'&&menu.id!=='photo'&&e.code.startsWith('Arrow')){
   const way=e.code==='ArrowUp'||e.code==='ArrowLeft'?-1:1
   const across=e.code==='ArrowLeft'||e.code==='ArrowRight'
   // On the title screen left and right still choose the vehicle.
   if(!(across&&menu.id==='home')){
    e.preventDefault();sfx.ui('move')
    if(!across)next(menu,way)
    else if(!adjust(way))toward(menu,way,0)
    return
   }
  }
  const dialog=$('musicBox').open?$('musicBox'):document.querySelector('dialog[open]')
  if((!dialog||dialog===$('musicBox'))&&settings.externalMusic&&desktop&&['Digit7','Digit8','Digit9'].includes(code)){
   e.preventDefault()
   if(!e.repeat)mediaCommand(['prev','toggle','next'][Number(code[5])-7])
   return
  }
  if(dialog){
   if(dialog===$('musicBox')&&code==='Digit6'){e.preventDefault();if(!e.repeat)dialog.close();return}
   if(code==='Escape'){e.preventDefault();sfx.ui('back');dialog.close()}
   return
  }
  if(e.code==='Escape'&&(paused||!$('garage').hidden))sfx.ui('back')
  if(visit.visiting&&!paused&&!home&&!photo.active&&(e.code==='Escape'||e.code==='Enter')){
   e.preventDefault();e.code==='Enter'?visit.next():visit.close();return
  }
  if(['Space','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code))e.preventDefault()
  if(e.repeat)return
  let k=code
  if(k==='Digit2'&&(home||!paused)&&$('garage').hidden&&!photo.active){e.preventDefault();mission(sorties.mode+1);return}
  if(k==='Digit4'&&$('garage').hidden&&(home||!paused)){$('nightNow').click();return}
  if(k==='Digit6'&&(home||!$('pauseMenu').hidden)&&$('garage').hidden){openMusic();return}
  if(k==='KeyN'){mute();return}
  if(!paused&&battle.active&&k==='KeyF'){battle.action(k);return}
  if(k==='KeyF'||k==='F11'&&desktop){full();return}
  if(!$('garage').hidden){e.preventDefault();if(k.startsWith('Arrow'))sfx.ui('move');garage.key(k);return}
  if(home){
   if(k==='ArrowLeft'||k==='ArrowRight')cycle(k==='ArrowLeft'?-1:1)
   if((k==='Space'||k==='Enter')&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
   if(k==='KeyY')$('lightKey').click()
   if(k==='KeyK')$('weatherKey').click()
   if(k==='KeyG'){e.preventDefault();openGarage()}
   if(k==='KeyB')$('driftNow').click()
   if(k==='Digit3')$('flyNow').click()
   if(k==='Digit5')$('duelNow').click()
   return
  }
  if(photo.active){
   e.preventDefault()
   if(k==='KeyY')setTime(period+1)
   else if(k==='KeyK')nextWeather()
   else photo.key(k)
   return
  }
  if(k==='KeyO'){openPhoto();return}
  if(k==='KeyG'){openGarage();return}
  if(!paused)sfx.unlock()
  if(!$('menu').hidden){if(['Escape','KeyM','KeyP'].includes(k)){mapBack();return}}
  else if(!$('pauseMenu').hidden){
   if(k==='Escape'||k==='KeyP'){pause(false);return}
   if(k==='KeyM'){openMap('pause');return}
   if(k==='KeyR'){resetRide();pause(false);return}
  }else{
   if(k==='Escape'||k==='KeyP'){pause(true);return}
   if(k==='KeyM'){openMap('game');return}
  }
  if(k==='KeyY'){setTime(period+1);if(!paused)toast(periods[period][0]);return}
  if(k==='KeyK'){nextWeather();if(!paused)toast(weathers[weather.kind].name);return}
  if(!paused&&p.type===2){
   if(k==='KeyR'&&sorties.mode>=0){mission(sorties.mode);return}
   if(k==='Digit0'&&p.frame&&!p.grounded&&!p.crashed){sorties.formation();return}
   if(k==='KeyT'){sorties.paint();return}
   if(k==='Digit5'){sorties.stop();if(battle.active)battle.clear();else battle.start();return}
   if(battle.active&&k==='KeyR'){reset();battle.start();return}
   if(k==='KeyE'){keys.add('Missile');return}
   if(battle.active&&k==='KeyQ'){battle.action(k);return}
  }
  if(k==='KeyJ'||k==='KeyL'){flyFrom(k==='KeyJ'?'departure':'approach');return}
  if(k==='KeyI'){switchPitch();return}
  if(paused)return
  if(p.type===0&&!p.cruise){
   if(k==='Digit0'){p.manual=!p.manual;toast(p.manual?'Manual  ·  Page Up / Page Down to shift':'Automatic gearbox');return}
   if(p.manual&&(k==='PageUp'||k==='PageDown')){
    e.preventDefault()
    if(!shiftGear(p,k==='PageUp'?1:-1))toast('Shift unavailable')
    return
   }
  }
  if(k==='Digit6'){openMusic();return}
  if(k==='KeyV'&&p.type===2&&!isHeli(p)&&!p.grounded&&!p.crashed){
   p.gearDown=!p.gearDown;p.returning=false;toast(p.gearDown?'Gear down  ·  Approach trim':'Gear up')
  }
  keys.add(k)
  if(['KeyW','KeyS','KeyA','KeyD','KeyT','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(k))intro=false
  if(/^Digit[13]$/.test(k))select(+k[5]-1)
  if(k==='KeyB'){clearRoute();select(0);reset(places.at(-1));yaw=p.yaw;cam=0;toast('Drift Park   •   Build speed, turn and tap Space')}
  if(k==='KeyR'&&challenge.active){$('nightNow').click();return}
  if(k==='KeyR'){reset();select(p.type);toast('Ride reset')}
  if(k==='KeyT'&&p.type!==2){cruise();yaw=p.yaw}
  if(k==='KeyC'){cam=(cam+1)%(p.type===2&&p.frame?4:3);passTime=-1;intro=false;orbit=lift=0;toast(['Chase camera','Wide camera','First person','Tower flyby'][cam])}
  if(k==='KeyH'&&p.type===2){$('hud').hidden=hide=false}
  if(k==='KeyH'&&p.type!==2){$('hud').hidden=hide=!hide}
  if(k==='KeyE'&&p.type!==2){
   sfx.horn(p)
  }
 })
 window.addEventListener('keyup',e=>{if(e.code==='Tab'&&tape.held)tape.input('Tab',false);if(binding(e)==='KeyE')keys.delete('Missile');keys.delete(binding(e))})
 $('view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('view').setPointerCapture(e.pointerId);intro=false}
 $('view').onpointermove=e=>{
   if(!drag)return
   if(settings.mouseFly&&p.type===2){drag=[e.clientX,e.clientY];return}
  orbit+=(e.clientX-drag[0])*.006
   lift=clamp(lift+(e.clientY-drag[1])*.005,-.105,.9);drag=[e.clientX,e.clientY]
 }
 $('view').onlostpointercapture=()=>drag=null
 
 // Driver's eye height and the extra chase height for the tall vehicles.
 const eyes=[1.18,1.18,1.2,1.3,1.27,1.72,1.14,.82,1.02,1.22,1.72,1.95,2.6,2.9]
 // The chase camera sits further back and higher behind long vehicles.
 const reach=[1,1,1,1,1,1,1,1.05,1,1,1.15,1.25,2.1,2.6]
 // Chase only: further back and higher still, to see over a long trailer.
 const over={13:[1.4,1.5]}
 // Photo mode freezes the world and renders it from a free camera.
 const focus=new T.Vector3()
 let photoTime=0
 function drawPhoto(dt){
  const m=models[vehicleIndex(p)]
  photo.apply(camera);interior(false,p,photoTime)
  for(const x of models)x.visible=x===m
  focus.copy(m.position)
  if(sx!==focus.x||sz!==focus.z){
   sx=focus.x;sz=focus.z
   sun.position.set(sx,0,sz).addScaledVector(light.dir,245);sun.target.position.set(sx,0,sz)
   sun.castShadow=p.type!==2;renderer.shadowMap.needsUpdate=true
  }
  landscape(camera,p.type===2?1930:970)
  coast(photoTime,light.night,weather.rain>0)
  clutter.draw(p)
  rain(camera,dt,weather.rain>0,light.night)
  sky(camera,photoTime,light);renderer.render(scene,camera)
 }
 const photo=photoMode({canvas,ground,draw:()=>drawPhoto(0),
  onClose:()=>{sx=Infinity;pause(false)},
  onSaved(png,name){
   sfx.ui('select')
   if(desktop){desktop.postMessage('photo:'+png.slice(png.indexOf(',')+1));toast('Saved to Pictures\\Rabat Rush')}
   else{Object.assign(document.createElement('a'),{href:png,download:name}).click();toast('Photo saved')}
  }})
 function openPhoto(){
  pause(true);$('pauseMenu').hidden=true;$('hud').hidden=true
  photoTime=t;sx=Infinity
  const ride=craft(p)
  photo.open(models[vehicleIndex(p)].position,p.yaw,p.type===3?boatOf(p).view:p.type===2?ride.view*1.3:p.type===1?5:7.5)
 }
 $('openPhoto').onclick=openPhoto
 const chase=new T.Quaternion(),trim=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
 let flightFrame=null,rollOffset=0
 // What can be heard around the vehicle: walls that echo and passing trams.
 let echo=0,echoAt=0
 function surroundings(t){
  if(t>echoAt){
   echoAt=t+.4
   echo=Math.min(1,nearby(p.x,p.z).filter(b=>p.x>b.l-22&&p.x<b.r+22&&p.z>b.k-22&&p.z<b.f+22).length/6)
  }
  let tram=null
  for(const c of tramCars){
   if(!c.end)continue
   const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)
   if(d<55&&(!tram||d<tram.d))tram={d,v:c.v,side:(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/(d+1)}
  }
  return {rain:weather.rain,night:period===1,day:period>1,echo,tram}
 }
 function render(dt,t){
  const fly=p.type===2,bike=p.type===1,sp=Math.abs(p.speed),hood=cam===2
  const index=vehicleIndex(p),ride=craft(p),liner=fly&&ride.kind==='airliner',heli=fly&&ride.kind==='heli'
  models.forEach((m,i)=>m.visible=i===index&&!hood)
  banks(fly&&!home&&quality!==2,t,light)
  field(p,dt);foam(p,dt);fighterDetails(p,t,sorties.accent);pit(p,fly&&hood&&!home&&!photo.active,t)
  if(fly)for(const part of models[index].children)if(part.name==='rotor')part.rotation[part.userData.axis]+=dt*part.userData.speed*(p.grounded?.35+.4*(p.rotor??1):1)
  if(!fly){
   const flames=models[index].getObjectByName('nitro')
   if(flames)flames.visible=!!p.boost
   if(p.boost&&flames)flames.children.forEach((o,i)=>{if(o.isMesh)o.scale.y=.84+.23*Math.sin(t*97+i)})
  }
  let model=models[index]
  if(fly){
   const speedRatio=sp/Math.max(295,340-p.y*.0036)
   const cloud=model.getObjectByName('condensation')
   if(cloud){
    const transonic=clamp(1-Math.abs(speedRatio-.98)*14,0,1)
    const load=clamp((Math.abs(p.loadG)-2.8)/4.8,0,1)
    const incidence=clamp((p.noseAngle||0)*1.5,0,1)
    const humidity=weather.kind==='clear'?.78:1
    const target=settings.wingMist&&!home&&!p.grounded&&!p.crashed?humidity*clamp((sp-48)/65,0,1)*Math.max(transonic*.62,load*.57,incidence*.6):0
    const u=cloud.children[0].material.uniforms
    u.density.value=damp(u.density.value,target,12,dt)
    u.phase.value+=dt*(8+speedRatio*18)
    cloud.visible=!home&&u.density.value>.012
   }
   $('mach').hidden=p.grounded||home
   $('mach').textContent='M '+speedRatio.toFixed(2)+'    /    '+(p.loadG||0).toFixed(1)+' G'+(p.override?'    ·    LIMITER OFF':'')
   if(desktop)canvas.dataset.alpha=p.noseAngle
  }else $('mach').hidden=true
  const rideHeight=model.userData.rideHeight||0
  model.position.set(p.x,p.y+p.roadLift+rideHeight,p.z)
  let tilt=fly?0:p.lean
  model.rotation.set(p.pitch+(fly?0:p.heave+(p.nose||0)),p.yaw,p.bank+tilt,'YXZ')
  if(p.frame&&fly){
   model.quaternion.copy(!p.grounded&&p.bodyFrame?p.bodyFrame:p.frame)
   if(!p.bodyFrame&&!p.grounded)model.rotateX(p.alpha-.0365+(p.noseAngle||0))
  }
  for(const wheel of model.userData.wheels){
   const front=wheel.position.z<0
   const r=wheel.userData.radius
   wheel.rotation.x-=(front?p.frontSpeed:p.rearSpeed)*dt/r
   if(!bike){
    // The sprung body pitches and rolls above tires planted on the road.
    const under=p.ground?.[(front?0:2)+(wheel.position.x>0?1:0)]||0
    wheel.position.y=r-rideHeight-p.roadLift+under+wheel.position.z*Math.sin(p.heave)-wheel.position.x*Math.sin(tilt)
    wheel.rotation.z=-tilt
   }
   if(front)wheel.rotation.y=damp(wheel.rotation.y,clamp(p.wheel,-.78,.78),36,dt)
  }
  if(bike){
   // Pivot the model about the rear axle instead of sinking the rear tire.
   const pitch=p.wheelie
   model.rotateX(pitch)
   model.position.y+=Math.abs(tilt)*.04+.79*Math.sin(pitch)+.38*(1-Math.cos(pitch))
   const shift=.79*(1-Math.cos(pitch))-.38*Math.sin(pitch)
   model.position.x+=shift*Math.sin(p.yaw);model.position.z+=shift*Math.cos(p.yaw)
  }
  interior(hood&&p.type===0,p,t,models[index].userData.paint?.color)
  // Police lights flash while the siren is on.
  for(const [i,b] of (model.userData.beacons||[]).entries()){
   const lit=p.siren&&(t*5+i)%2<1
   b.flare.material.opacity=lit?.85:0
   b.light.material.color.copy(b.color).multiplyScalar(p.siren&&!lit?.3:1)
  }
  for(const {light,kind} of model.userData.lampState)light.visible=kind==='brake'?!!p.brake:p.speed<-.25
  lamps.forEach(l=>l.material.opacity=p.brake?1:.47)
  jets.forEach(j=>{
   j.material.opacity=p.boost?1:.14+.53*p.throttle
   j.scale.set(p.boost?6:3,p.boost?4:2.5,1)
  })
  shadow.visible=p.type!==3&&(!fly||p.y<23)
  shadow.position.copy(model.position);shadow.position.y=fly?.18:.173+heightAt(p.x,p.z)
  shadow.rotation.set(p.pitch,p.yaw,p.bank,'YXZ')
  shadow.scale.setScalar(fly?liner?ride.view*.15:3.8:bike?.53:1)
  if(!p.trip)population(p,quality===2)
  clutter.draw(p)
  directions(p,!hide)
  if(!intro&&!drag){orbit=damp(orbit,0,4,dt);lift=damp(lift,0,4,dt)}
  // Follow the vehicle's turn early, then track its actual line through a slide.
  const lead=fly?0:clamp(p.rate*.045,-.054,.054)
  yaw+=angle(p.yaw+lead-(fly?0:p.slip*.65)-yaw)*(1-Math.exp(-(fly?5:13)*dt))
  // From the driver's seat, look a little into the corner.
  let a=(hood?p.yaw+(fly?0:clamp(p.rate*.11,-.12,.12)):yaw)+orbit,wide=cam===1
  let back=hood?0:liner?ride.chase*(wide?115:79):heli?(wide?36:23):fly?(wide?45:28):bike?(wide?8:5.58):wide?10.5:intro?6.78:7.35
  camAx=damp(camAx,fly?0:p.ax,2.6,dt)
  let pitch=fly?p.flightPath*(hood?1:.89):p.pitch*.72+clamp(camAx*.0036,-.042,.032)
  let height=hood?(fly?1.5:bike?1.45:eyes[p.car]):liner?ride.chase*(wide?27:18):heli?(wide?10:6.4):fly?(wide?11:6.7):wide?4.45:intro?2.05:2.47
  if(!fly&&!bike&&!hood&&p.car===10)height+=.45
  if(!fly&&!bike&&!hood&&p.type===0){const k=reach[p.car]||1,[far,up]=over[p.car]||[1,1];back*=k*far;height*=k*up}
  // A 52 m flying wing needs the camera much further back than a fighter.
  if(fly&&!hood&&ride.kind==='bomber'){back*=2.3;height*=2}
  if(bike){height+=p.wheelie*(hood?.78:.47);pitch+=p.wheelie*(hood?.27:.057)}
  if(!fly&&!hood&&!intro&&settings.shake)back+=clamp(camAx*.067,-.55,.47)+Math.min(.74,sp*.017)
  let elev=lift-pitch
  camera.position.set(p.x+Math.sin(a)*back*Math.cos(elev),p.y+height+back*Math.sin(elev)+p.roadLift*(hood?1:.15),p.z+Math.cos(a)*back*Math.cos(elev))
  if(hood&&!fly&&!bike){camera.position.x-=Math.cos(a)*.31;camera.position.z+=Math.sin(a)*.31}
  camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.59)
  camera.rotation.set(pitch-lift-(hood?.036:fly?.148:wide?.233:intro?.101:.143),a,fly?p.bank*(hood?.92:.36):p.lean*(bike?(hood?.72:.18):.2),'YXZ')
  // Weight: road buzz that grows with speed, and a jolt on hard contact.
  if(!fly&&!home&&settings.shake){
   const now=performance.now()/1000,v=Math.abs(p.speed)
   if(p.hit!==lastHit){jolt=Math.min(.022,(p.impact||5)*.0016);lastHit=p.hit}
   jolt=Math.max(0,jolt-dt*.05)
   const buzz=Math.min(1,v/60)*(hood?.0035:.0024)+jolt
   camera.rotation.x+=Math.sin(now*43)*buzz+Math.sin(now*17.3)*buzz*.6
   camera.rotation.z+=Math.sin(now*31.7)*buzz*.7
  }
  if(heli&&!hood&&!home)camera.rotation.x-=.11
  if(p.frame&&fly){
   if(flightFrame!==p.frame){chase.copy(p.frame);rollOffset=0}
   // Hold the horizon during a free roll so the whole rotation is visible.
   if(!hood&&!p.crashed&&Math.abs(p.rollRate)>.14&&Math.abs(p.flightPath)<1.15)
    rollOffset=angle(rollOffset+p.rollRate*dt)
   else rollOffset=damp(rollOffset,0,3.8,dt)
   chase.slerp(p.frame,1-Math.exp(-dt*(hood?58:14)))
   camera.quaternion.copy(chase).multiply(trim.setFromEuler(angles.set(-lift,orbit,0)))
   // Let the jet bank against the horizon without a camera flip at vertical.
   if(!hood)camera.rotateZ(-rollOffset-.42*Math.sin(p.bank-rollOffset)*Math.cos(p.flightPath))
   camera.position.set(0,height,back).applyQuaternion(camera.quaternion).add(model.position)
   camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.59)
   if(hood&&p.bodyFrame)camera.quaternion.copy(p.bodyFrame).multiply(trim.setFromEuler(angles.set(-lift,orbit,0)))
   camera.rotateX(hood?-.03:-.148)
   if(!hood&&settings.shake){
    const buffeting=Math.min(.004,Math.max(0,Math.abs(p.loadG)-3)*.0011+(p.noseAngle||0)*.004)
    camera.rotateX(buffeting*Math.sin(t*55))
    camera.rotateY(buffeting*.63*Math.sin(t*34))
   }
  }
  flightFrame=p.frame
  const afloat=p.type===3,ship=afloat&&boatOf(p)
  scope.hidden=!(afloat&&!home&&hood&&ship.dives)
  if(afloat&&!home){
   if(hood){
    // From the bridge, or through the periscope, which stays above the water.
    // Big ships stay drawn so the deck is in view below the bridge windows;
    // side moves the eye to starboard, beside a carrier's island.
    const [up,aft,side=0]=ship.eye,s=Math.sin(p.yaw),c=Math.cos(p.yaw),deck=ship.len>100&&!ship.dives
    model.visible=deck
    camera.position.set(p.x+s*aft+c*side,ship.dives?Math.max(p.y+up,SEA+1.7):p.y+up,p.z+c*aft-s*side)
    camera.rotation.set(-lift-(deck?.1:0),p.yaw+orbit,ship.dives?0:p.bank*.6,'YXZ')
   }else{
    const az=yaw+orbit,back=(ship.follow||ship.view)*(wide?1.55:1)
    camera.position.set(p.x+Math.sin(az)*back,Math.max(p.y+ship.chase*(wide?1.45:1)+back*Math.sin(lift),p.dive>6?p.y+4:SEA+1.2),p.z+Math.cos(az)*back)
    camera.lookAt(p.x,p.y+ship.len*.03,p.z)
   }
  }
  if(home){
   const long=p.type===0?(reach[p.car]||1)**1.25:1
   const distance=afloat?ship.view*.82:fly?ride.view:bike?4.18:6.93*long
   const az=p.yaw+(fly?-2.21:-.61)
   const radius=distance*Math.max(1,1.7/camera.aspect)
   const height=afloat?radius*.3:fly?radius*.46:bike?1.24:1.48*long
   camera.position.set(p.x+Math.sin(az)*radius,p.y+height,p.z+Math.cos(az)*radius)
   camera.lookAt(p.x,p.y+(afloat?ship.len*.04:fly?0:bike?.88:.72*long),p.z)
   camera.setViewOffset(innerWidth,innerHeight,-innerWidth*(fly?.14:.13),innerHeight*(fly?.09:.13),innerWidth,innerHeight)
  }
  if(fly&&!home&&cam===3&&p.frame){
   if(passTime<0||t-passTime>4.6){
    passTime=t;passPoint.set(42,12,-Math.max(90,p.speed*2.3)).applyQuaternion(p.frame).add(model.position)
    passPoint.y=Math.max(28,passPoint.y)
   }
   camera.position.copy(passPoint);camera.up.set(0,1,0);camera.lookAt(model.position)
  }
  if(!home&&visit.view(camera,t))camera.clearViewOffset()
  camera.near=fly?1.25:afloat?.4:.12
  camera.fov=damp(camera.fov,(hood&&!fly?69:intro?52:56)+Math.min(hood?7:16,sp*(fly?.105:.355))+(p.boost?7:0)+settings.fov,4,dt);camera.updateProjectionMatrix()
  if(!home&&fly&&cam===3&&p.frame){
   camera.fov=clamp(2*Math.atan(22/Math.max(1,camera.position.distanceTo(model.position)))*180/Math.PI,8,56)
   camera.updateProjectionMatrix()
  }
  if(home){camera.fov=fly?43:44;camera.updateProjectionMatrix()}
  const air=weathers[weather.kind]
  scene.fog.density=fly?.00055*air.aloft:afloat||p.trip?.00075*air.thicken:(quality===2?.0026:.00172)*air.thicken
  const under=camera.position.y<SEA-.2
  if(under){
   if(!scene.userData.dry)scene.userData.dry=scene.fog.color.clone()
   scene.fog.color.set(0x0b4a5c);scene.fog.density=.012
  }else if(scene.userData.dry){scene.fog.color.copy(scene.userData.dry);scene.userData.dry=null}
  if(!home)sfx.run(p,traffic,t,dt,cam,surroundings(t))
  if(desktop&&sfx.peak>0)canvas.dataset.audio='active'
  if(!home){avoidWalls(camera,p,dt);particles(dt,p);tracks(p,t,model.userData.wheels)}
  if(!home){challenge.update(dt);tape.record(t,dt,index);if(fly){battle.update(dt,camera);sorties.update(dt)}}
  const detailed=settings.shadows&&quality!==2&&!fly
  if(shading!==detailed||Math.hypot(sx-p.x,sz-p.z)>34){
   shading=detailed;sx=p.x;sz=p.z
   sun.position.set(sx,0,sz).addScaledVector(light.dir,245);sun.target.position.set(sx,0,sz)
   sun.castShadow=detailed
   renderer.shadowMap.needsUpdate=detailed
  }
  landscape(camera,quality===2?(fly||afloat||p.trip?1300:580):fly||afloat||p.trip?1930:970)
  rain(camera,dt,weather.rain>0,light.night)
  coast(t,light.night,weather.rain>0)
  sea.time=t;reflect(model);sky(camera,t,light);renderer.render(scene,camera)
 }
 // Where the chosen quarter puts you down: [name, x, z, heading].
 const spawnQuarter=()=>data.quarters.find(q=>q[0]===settings.quarter)||data.quarters[0]
 function showHome(){
  if(!home){savedCar=p.car;savedPlane=p.plane}
  sorties.stop();$('pilotRank').textContent=sorties.title
  challenge.stop();battle.clear();tape.reset();home=paused=true;cam=0;hide=false;keys.clear();drag=null;clearRoute();sfx.pause(true)
  $('home').hidden=false;$('menu').hidden=$('pauseMenu').hidden=$('hud').hidden=$('toast').hidden=true
  reset(roadMode==='last'?['Last spot',...settings.last]:spawnQuarter().slice(1));select(p.type)
  $('roadModes').querySelector('[data-road=last]').hidden=!settings.last
  intro=true;orbit=0
  const i=vehicleIndex(p)
  $('rrType').textContent=lineup[i][1]+'  ·  '+(playable.indexOf(i)+1)+' / '+playable.length
  $('rrName').textContent=lineup[i][0]
  $('rrVersion').textContent='V'+GAME_VERSION
  $('startModes').hidden=p.type!==2
  const naval=false
  for(const b of $('startModes').querySelectorAll('[data-navy]')){
   b.hidden=!naval
   if(!naval&&b.dataset.mode===startMode){startMode='air';for(const m of $('startModes').children)m.classList.toggle('picked',m.dataset.mode==='air')}
  }
  $('roadModes').hidden=p.type>=2
  $('rrInfo').textContent=lineup[i][2]
  $('rrStats').replaceChildren(...lineup[i].slice(3).map(t=>Object.assign(document.createElement('span'),{textContent:t})))
  $('rrKeys').innerHTML=p.type===2&&isHeli(p)?'<kbd>W</kbd><kbd>S</kbd> forward / back &nbsp; <kbd>A</kbd><kbd>D</kbd> turn &nbsp; <kbd>Space</kbd> up &nbsp; <kbd>Shift</kbd> down'
   :p.type===2?'<kbd>← →</kbd> rudder &nbsp; <kbd>'+(p.aircraftPitch?'↓':'↑')+'</kbd> pull &nbsp; '+(isFighter(p)?'<kbd>A D</kbd> roll &nbsp; <kbd>Ctrl</kbd> limiter<br><kbd>Z</kbd> airbrake &nbsp; ':'')+'<kbd>X</kbd> level &nbsp; <kbd>W S</kbd> power'
   :p.type===3?'<kbd>W</kbd><kbd>S</kbd> power &nbsp; <kbd>A</kbd><kbd>D</kbd> helm &nbsp; <kbd>Shift</kbd> full power &nbsp; <kbd>C</kbd> camera'
   :'<kbd>W</kbd> gas &nbsp; <kbd>A</kbd><kbd>D</kbd> steer &nbsp; <kbd>Space</kbd> drift &nbsp; <kbd>Shift</kbd> nitro &nbsp; <kbd>R</kbd> reset'
  $('rrKeys').innerHTML=labels($('rrKeys').innerHTML)
  playLabel()
  document.activeElement?.blur()
  cityStep(p,0);render(0,0)
 }
 // Say what Play will do, under the button.
 function playLabel(){
  const picked=$(p.type===2?'startModes':'roadModes').querySelector('.picked')
  $('playInfo').textContent=lineup[vehicleIndex(p)][0]+'  ·  '+(p.type===3?'On the water':picked.textContent)
 }
 function cycle(step){
  const i=playable[(playable.indexOf(vehicleIndex(p))+step+playable.length)%playable.length]
  select(...choice(i))
  showHome()
 }
 function play(){
  if(!home)return
  if(p.type!==2)p.plane=savedPlane
  if(p.type!==0)p.car=savedCar
  home=false;camera.clearViewOffset();camera.fov=56;camera.updateProjectionMatrix()
  $('home').hidden=true
  document.activeElement?.blur()
  sfx.unlock();keys.clear()
  if(!settings.volume)setTimeout(()=>toast('Sound is off  ·  press N to turn it on'),900)
  if(p.type===2&&startMode!=='air')flyFrom(startMode)
  else {
   // Ground start: where you stopped, the quarter, the Drift Park or anywhere.
   if(p.type===3)reset()
   else if(p.type!==2){
    p.trip=null
    if(roadMode==='last')reset(['Last spot',...settings.last])
    else if(roadMode==='corniche')reset(spawnQuarter().slice(1))
    else{
     const place=roadMode==='park'?places.at(-1):places[1+Math.floor(Math.random()*(places.length-2))]
     reset(place);toast(place[0])
    }
   }
   select(p.type);pause(false)
  }
  hints(p.type===2,p)
  firstRun()
 }
 let listening=null
 const toggles=[['wingMist','wingMist'],['fullInstruments','fullInstruments'],['mouseFly','mouseFly'],['shadows','shadows'],['reflections','reflections'],['transition','transition'],['meter','meter'],['prefMinimap','minimap'],['prefHud','bigHud'],['prefShake','shake']]
 function settingsLabels(){
  value('difficulty',['Rookie','Pilot','Ace'][settings.level])
  musicLabels()
  value('traffic',['Light','Normal','Off'][settings.traffic])
  value('layout',settings.layout)
  $('flightKeys').textContent=labels('W S  Throttle    /    A D  Roll    /    ← →  Rudder    /    ↑ ↓  Pitch')
  $('displaySample').textContent=(settings.units==='mph'?'247 MPH':'398 KM/H')+'   /   512 M'+(settings.fullInstruments?'    ·    M 0.33    ·    2.4 G    ·    THR 72%':'')
  $('displaySample').style.fontSize=settings.bigHud?'1.25em':''
  for(const b of $('bindings').children)b.textContent=b.title+'   ·   '+(b.dataset.bind===listening?'Press a letter':labels(b.dataset.bind))
  p.real=settings.driving!=='easy'
  value('driving',p.real?'Realistic':'Easy')
  value('prefUnits',settings.units==='mph'?'MPH':'KM/H')
  for(const [id,key] of toggles)value(id,settings[key]?'On':'Off')
  pitchLabel()
  value('clicks',settings.clicks?'On':'Off')
  $('prefFov').value=settings.fov
  // The chase camera's angle at rest; the setting is an offset from 56°.
  $('fovValue').textContent=56+settings.fov+'°'
 }
 function musicLabels(){
  const ext=settings.externalMusic
  const title=ext?'External player':stations[settings.radio]
  value('radio',title)
  $('musicState').textContent=title
  $('sourceName').textContent=title
  $('playerTransport').hidden=!desktop||!ext
  $('musicHelp').textContent=ext?'Game music is muted. Choose music in your player and return with Alt + Tab. Windows media keys control the active player.':'Choose a station or open your own music player. Engine and city sounds stay on.'
  for(const b of $('sources').children)b.classList.toggle('chosen',b.dataset.source===String(ext?-1:settings.radio))
 }
 function setMusic(index){
  settings.externalMusic=index===-1
  if(index>=0)settings.radio=index
  save();sfx.mix({});musicLabels()
 }
 function mediaCommand(command){if(desktop)desktop.postMessage('music:'+command)}
 let resumeAfterMusic=false
 function openMusic(){
  keys.clear()
  resumeAfterMusic=!home&&!$('config').open&&$('pauseMenu').hidden
  if(!paused)pause(true)
  musicLabels();$('musicBox').showModal()
 }
 for(const [i,name] of [...stations.entries(),[-1,'External player']]){
  const b=document.createElement('button')
  b.dataset.source=i;b.textContent=name;b.onclick=()=>setMusic(i);$('sources').append(b)
 }
 $('spotify').onclick=()=>{
  setMusic(-1)
  if(desktop)mediaCommand('open')
  else window.open('https://open.spotify.com/','_blank','noopener')
 }
 for(const b of $('playerTransport').children)b.onclick=()=>mediaCommand(b.dataset.media)
 if(desktop)desktop.addEventListener('message',e=>{
  if(e.data==='music:error')$('musicHelp').textContent='Open your player manually, start a track and return with Alt + Tab.'
  if(e.data==='test:music:toggle')$('playerTransport').dataset.test='passed'
 })
 for(const id of ['musicHud','radio','homeMusic','pauseMusic'])$(id).onclick=openMusic
 $('musicBox').onclose=()=>{keys.clear();if(resumeAfterMusic)pause(false)}
 musicLabels()
 $('traffic').onclick=()=>{settings.traffic=(settings.traffic+1)%3;save();settingsLabels()}
 const sections=[...$('config').querySelectorAll('section')]
 for(const section of sections){
  const b=document.createElement('button')
  b.textContent=section.querySelector('h3').textContent
  $('prefTabs').append(b)
  b.onclick=()=>{
   sections.forEach(s=>s.hidden=s!==section)
   section.parentElement.scrollTop=0
   for(const other of $('prefTabs').children)other.classList.toggle('picked',b===other)
  }
 }
 $('prefTabs').firstChild.click()
 $('nightNow').onclick=()=>{
  if(home)$('driftNow').click()
  else{clearRoute();select(0,6);reset(places.at(-1));cam=0;yaw=p.yaw}
  setTime(1);challenge.begin(vehicleIndex(p))
 }
 $('driftNow').onclick=()=>{select(0,6);$('roadModes').querySelector('[data-road=park]').click();play()}
 $('duelNow').onclick=()=>{
  select(2,p.type===2?p.plane:0);startMode='air';play();battle.start()
 }
 $('difficulty').onclick=()=>{settings.level=(settings.level+1)%3;save();settingsLabels()}
 $('flyNow').onclick=()=>{select(2);startMode='air';play()}
 for(const [letter,name] of Object.entries({W:'Gas / throttle up',S:'Brake / throttle down',A:'Steer / roll left',D:'Steer / roll right',C:'Camera',U:'Replay',E:'Horn / missile',Z:'Airbrake',H:'Instruments',X:'Level wings',V:'Landing gear',R:'Reset'})){
  const b=document.createElement('button')
  b.title=name;b.dataset.bind=letter
  b.onclick=()=>{listening=letter;settingsLabels()}
  $('bindings').append(b)
 }
 $('defaults').onclick=()=>{settings.bindings={};listening=null;save();settingsLabels()}
 $('layout').onclick=()=>{
  settings.layout=settings.layout==='AZERTY'?'QWERTY':'AZERTY'
  save();settingsLabels();keys.clear()
  if(home)showHome()
  else {hints(p.type===2,p);keyList($('pauseKeys'),controlSets(p.aircraftPitch,p.type===2&&craft(p).kind==='bomber')[rideKind()][1])}
 }
 $('prefs').onclick=()=>{settingsLabels();$('config').showModal()}
 for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
 $('howto').onclick=()=>{howToPlay($('helpBody'),p.aircraftPitch);$('help').showModal()}
 $('lightKey').onclick=()=>{setTime(period+1);showHome()}
 $('weatherKey').onclick=()=>{nextWeather();showHome()}
 $('menuSettings').onclick=()=>{settingsLabels();$('config').showModal()}
 $('driving').onclick=()=>{settings.driving=p.real?'easy':'real';save();settingsLabels()}
 $('prefUnits').onclick=()=>{settings.units=settings.units==='mph'?'kmh':'mph';save();settingsLabels()}
 for(const [id,key] of toggles)$(id).onclick=()=>{settings[key]=!settings[key];save();settingsLabels()}
 $('clicks').onclick=()=>{settings.clicks=!settings.clicks;save();sfx.mix({clicks:settings.clicks});settingsLabels()}
 $('prefFov').oninput=e=>{settings.fov=+e.target.value;save();settingsLabels()}
 $('config').onclose=()=>{
  listening=null
  if(home)showHome()
  else{hud(p);hints(p.type===2,p);keyList($('pauseKeys'),controlSets(p.aircraftPitch,p.type===2&&craft(p).kind==='bomber')[rideKind()][1])}
  size()
 }
 $('screenKey').onclick=full
 $('goHome').onclick=showHome
 $('prevCar').onclick=()=>cycle(-1);$('nextCar').onclick=()=>cycle(1)
 $('play').onclick=play;$('browse').onclick=openGarage
 // Quarter picker: one open map, so choosing a quarter just takes you there.
 const quarterNotes={yacoub:'Atlantic Corniche and beaches',medina:'Old city lanes by the river mouth',agdal_riad:'Wide avenues, cafés and offices',souissi:'Leafy villas and embassies',takadoum:'Busy neighbourhood streets'}
 function labelQuarter(){
  const [id,title]=spawnQuarter()
  $('district').querySelector('span').textContent=title+'  ▾'
  $('roadModes').querySelector('[data-road=corniche]').textContent=id==='yacoub'?'Corniche':'City'
  for(const b of $('quarterList').children){
   const here=b.dataset.id===id
   b.classList.toggle('chosen',here)
   b.querySelector('span').textContent=quarterNotes[b.dataset.id]+(here?'  ·  Selected':'')
  }
 }
 for(const [id,title] of data.quarters){
  const b=document.createElement('button')
  b.textContent=title;b.dataset.id=id;b.append(document.createElement('span'));$('quarterList').append(b)
  b.onclick=()=>{
   settings.quarter=id;save();labelQuarter();$('quarters').close()
   // Choosing a quarter means starting there, not where you last stopped.
   roadMode='corniche'
   for(const m of $('roadModes').children)m.classList.toggle('picked',m.dataset.road==='corniche')
   showHome()
  }
 }
 $('mapTitle').textContent=$('pauseWhere').textContent='Rabat'
 document.querySelector('#hud .brand small').textContent='Rabat'
 labelQuarter()
 $('district').onclick=()=>$('quarters').showModal()
 let roadMode=settings.last?'last':'corniche'
 for(const b of $('roadModes').children)b.classList.toggle('picked',b.dataset.road===roadMode)
 for(const btn of $('roadModes').children)btn.onclick=()=>{
  roadMode=btn.dataset.road
  for(const b of $('roadModes').children)b.classList.toggle('picked',b===btn)
  playLabel();btn.blur()
 }
 for(const btn of $('startModes').children)btn.onclick=()=>{
  startMode=btn.dataset.mode
  for(const b of $('startModes').children)b.classList.toggle('picked',b===btn)
  playLabel();btn.blur()
 }
 stage='first frame'
 drawMap();size();hints(false,p)
 // Remember where the car is, to carry on from there next time.
 const remember=()=>{
  if(home||p.type>=2||p.air||p.trip)return
  settings.last=[Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(p.yaw*1000)/1000];save()
 }
 setInterval(remember,3000);window.addEventListener('beforeunload',remember)
 // Populate the street before displaying the first frame, even with zero elapsed time.
 let last=performance.now(),carry=1/120,ticks=0,elapsed=0,t=0,lastUI=-1
 const between=smoother(p,traffic)
 function frame(now){
  const raw=(now-last)/1000,dt=clamp(raw,0,.2);last=now
  if(!paused){
   const pad=controller.current
   readController(pad)
   p.mouseFly=settings.mouseFly&&p.type===2&&drag?{turn:clamp((innerWidth*.5-drag[0])/180,-1,1),pitch:clamp((drag[1]-innerHeight*.5)/150,-1,1)}:null
   if(pad&&p.type!==2&&(Math.abs(pad.axes[0])>.1||pad.buttons[7]?.pressed||pad.buttons[6]?.pressed))intro=false
   carry+=dt
   while(carry>=1/120){between.remember();step(1/120);clutter.step(p,1/120);carry-=1/120}
   feel(dt)
   if(!home)visit.step()
   // Resizing clears the framebuffer. Always resize before drawing the next frame.
   if(raw<.5)elapsed+=raw,ticks++
   if(elapsed>=2){
     fps=ticks/elapsed;ticks=elapsed=0
     $('fps').textContent=Math.round(fps)+' FPS   /   '+canvas.width+' × '+canvas.height
     if(quality===1){
      let next=clamp(scale+(fps<52?-.08:fps>58?.04:0),.6,1)
      if(next!==scale){scale=next;size()}
     }
   }
   t+=dt;between.draw(carry*120,()=>render(dt,t))
   if(t-lastUI>.05){
    hud(p)
    const minimal=p.type===2&&!settings.fullInstruments&&!keys.has('KeyH')
    $('hud').classList.toggle('minimal',minimal)
    $('airReadout').hidden=!minimal
    if(minimal){
     $('airReadout').textContent=$('num').textContent+' '+$('unit').textContent+'    /    '+Math.round(p.y)+' M'
     $('airAlert').textContent=p.crashed?'RESET  ·  R':p.warning||(p.stall?'STALL':Math.abs(p.loadG)>7.5?'HIGH G':p.override?'LIMITER OFF':'')
    }
    lastUI=t;$('fps').hidden=!settings.meter
    if(desktop){canvas.dataset.traffic=traffic.length;canvas.dataset.people=people.length;canvas.dataset.time=t;canvas.dataset.altitude=Math.round(p.y);canvas.dataset.climb=Math.round(p.climb);canvas.dataset.roll=p.bank}
   }

  }
  if(tape.active)tape.frame(dt)
  if(paused&&!$('garage').hidden)garage.draw(dt)
  if(photo.active){photo.step(dt,controller.current);photoTime+=dt*.25;drawPhoto(dt)}
  controller.poll(dt)
  requestAnimationFrame(frame)
 }
 const controller=pads()
 pitchLabel();settingsLabels()
 showHome();frame(performance.now())
 // Fade the loading screen into the title screen.
 $('loading').classList.add('done')
 setTimeout(()=>{$('loading').hidden=true;$('loading').classList.remove('done')},480)
}
try{run()}catch(e){
 console.error('Rabat Rush startup failed at '+stage,e)
 $('home').hidden=$('hud').hidden=true
 $('loading').hidden=false
 $('loading').replaceChildren($('error'))
 $('error').hidden=false
 $('reason').textContent=stage==='graphics'?'3D graphics are unavailable here':'Rabat Rush could not load the '+stage
 $('advice').textContent=desktop?'Close Rabat Rush and try again, or open the project folder and launch Rabat Rush.html in Microsoft Edge.':'Open Rabat Rush.exe in your Drift folder to play the Windows laptop version. It runs separately from this browser.'
 $('detail').textContent=e.message
 $('retry').textContent=desktop?'Exit game':'Try again'
 $('retry').onclick=()=>desktop?desktop.postMessage('exit'):location.reload()
}
