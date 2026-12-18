import {craft,vehicleIndex} from './vehicles.js'
import {createMusic} from './music.js'
// Local Web Audio synthesis. No files or network requests during play.
// Three buses (engine, world, menu) run into one limiter. The driver's seat
// muffles the first two, and buildings close by send them into an echo.

const flat=[0,.77,.21,.22,1,.21,.36,.08,.17,.08,.15,.09,.19,.08,.11,.05,.06]
// One engine voice per road vehicle: pitch multiplier, harmonics, uneven
// firing (lope), intake level, turbo, exhaust pops and horn notes.
const engines=[
 {pitch:1,wave:flat,lope:0,intake:.41,turbo:0,pops:1,horn:[415,520]},             // Veloce: crisp six
 {pitch:1.45,wave:[0,.9,1,.32,.45,.18,.12,.1,.08,.05,.04],lope:0,intake:.5,turbo:0,pops:.8,horn:[440,555]}, // Azur: revvy four
 {pitch:.79,wave:[0,1,.55,.9,.7,.3,.5,.2,.25,.12,.1,.06],lope:.5,intake:.32,turbo:0,pops:1.2,horn:[330,415]}, // Atlas: lumpy V8
 {pitch:1.62,wave:[0,1,.28,.1,.14,.05,.04],lope:.08,intake:.2,turbo:0,pops:0,horn:[560,700]},  // Petit taxi: thin little four
 {pitch:1.08,wave:[0,.8,.45,.62,.5,.22,.3,.1,.14,.06],lope:.12,intake:.36,turbo:0,pops:.4,horn:[415,520]}, // Police: big six
 {pitch:.64,wave:[0,1,.82,.35,.5,.3,.2,.14,.1],lope:.3,intake:.24,turbo:.35,pops:0,horn:[294,370]}, // 4x4: diesel clatter
 {pitch:1.3,wave:[0,.55,.35,.3,.95,.3,.6,.24,.4,.15,.22,.1],lope:.18,intake:.62,turbo:1,pops:1.5,horn:[466,587]}, // Chergui: tuned turbo
 {pitch:1.76,wave:flat,lope:0,intake:.41,turbo:0,pops:.9,horn:[880,988]}          // Koi RS
]
for(const [slot,source,pitch] of [[3,0,1.24],[4,2,1.06],[5,2,.78],[32,0,1.57],[33,6,1.16],[34,2,.83]]){
 engines[slot]={...engines[source],pitch}
}
const rand=(a,b)=>a+Math.random()*(b-a)

import {radioPlayer} from './radio.js'
import {settings} from './settings.js'
export function audioSystem(){
 let radioBus,radio
 let ac,master,limiter,noise,engineBus,worldBus,uiBus,cabin,send,meter,samples,musicBus,music,musicTimer
 let level=.26,muted=false,held=true,peak=0,mix={engine:1,world:1,clicks:true,music:.7}
 let v={},burble,throb,raspRate,raspDepth,chop,depth,beat
 let lastHit=0,voiced=-1,lastLoad=0,lastGear=1,spooled=0,lastKnock=0,lastThud=0,wasGrounded=true,next={bird:2,gull:5,thunder:12,bell:0,crackle:0}
 const set=(param,value,time=.052)=>param.setTargetAtTime(value,ac.currentTime,time)
 const node=(create,props)=>{
  const n=create()
  for(const [k,x] of Object.entries(props||{}))if(n[k]?.setValueAtTime)n[k].value=x;else n[k]=x
  return n
 }
 const gain=(x,to)=>{const g=node(()=>ac.createGain(),{gain:x});if(to)g.connect(to);return g}
 const filterNode=(type,frequency,q=1)=>node(()=>ac.createBiquadFilter(),{type,frequency,Q:q})
 const periodic=parts=>ac.createPeriodicWave(new Float32Array(parts.length),new Float32Array(parts))
 // A continuous source with its own filter and level.
 function voice(type,filter,frequency,q,bus,panned){
  let source
  if(type==='noise'){
   source=ac.createBufferSource();source.buffer=noise;source.loop=true
  }else{
   source=ac.createOscillator()
   if(typeof type==='string')source.type=type
   else source.setPeriodicWave(periodic(type))
  }
  const tone=filterNode(filter,frequency,q),volume=gain(0),pan=panned?ac.createStereoPanner():null
  source.connect(tone).connect(volume)
  if(pan)volume.connect(pan).connect(bus)
  else volume.connect(bus)
  source.start(0,type==='noise'?Math.random()*2:undefined)
  return {volume,source,pan,tune(hz,amp,cutoff,rate=.05){
   if(source.frequency)set(source.frequency,hz,rate)
   set(volume.gain,amp,rate)
   if(cutoff)set(tone.frequency,cutoff,rate)
  }}
 }
 // One-shot filtered noise: thumps, pops, thunder, screeches.
 function hit(bus,{type='lowpass',f=300,q=1,amp=.5,attack=.004,decay=.1,delay=0}){
  const at=ac.currentTime+delay,source=ac.createBufferSource(),tone=filterNode(type,f,q),g=gain(0,bus)
  source.buffer=noise
  g.gain.setValueAtTime(0,at)
  g.gain.linearRampToValueAtTime(amp,at+attack)
  g.gain.exponentialRampToValueAtTime(.001,at+attack+decay)
  source.connect(tone).connect(g)
  source.start(at,Math.random()*2,attack+decay+.05)
 }
 // One-shot pitched note: horns, bells, birds, menu clicks.
 function note(bus,{type='sine',f=440,to,amp=.1,attack=.006,decay=.12,delay=0,cutoff}){
  const at=ac.currentTime+delay,o=ac.createOscillator(),g=gain(0,bus)
  o.type=type;o.frequency.setValueAtTime(f,at)
  if(to)o.frequency.exponentialRampToValueAtTime(to,at+attack+decay)
  g.gain.setValueAtTime(0,at)
  g.gain.linearRampToValueAtTime(amp,at+attack)
  g.gain.setValueAtTime(amp,at+attack+decay*.55)
  g.gain.exponentialRampToValueAtTime(.001,at+attack+decay)
  if(cutoff)o.connect(filterNode('lowpass',cutoff)).connect(g)
  else o.connect(g)
  o.start(at);o.stop(at+attack+decay+.05)
 }
 function buses(){
  const on=held?0:1
  set(engineBus.gain,on*mix.engine,.06);set(worldBus.gain,on*mix.world,.06)
  set(uiBus.gain,mix.clicks?1:0,.02)
  // Music plays in the menus and fades away when the ride starts.
  set(radioBus.gain,settings.externalMusic?0:on*mix.music*.74,.06)
  set(musicBus.gain,held&&!settings.externalMusic?mix.music*.5:0,held?.6:.9)
 }
 function build(){
  ac=new AudioContext()
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  master=gain(level)
  limiter=node(()=>ac.createDynamicsCompressor(),{threshold:-13,knee:16,ratio:5})
  meter=node(()=>ac.createAnalyser(),{fftSize:512});samples=new Float32Array(512)
  limiter.connect(master).connect(meter).connect(ac.destination)
  cabin=filterNode('lowpass',16000,.5);cabin.connect(limiter)
  engineBus=gain(0,cabin);worldBus=gain(0,cabin);uiBus=gain(1,limiter)
  musicBus=gain(0,limiter);music=createMusic(ac,musicBus,noise)
  radioBus=gain(0,limiter);radio=radioPlayer(ac,radioBus,note,hit)
  clearInterval(musicTimer)
  // Only write notes while the music can be heard.
  musicTimer=setInterval(()=>{if(!settings.externalMusic&&mix.music>0&&!muted&&ac.state==='running'){if(held)music.tick();else radio(settings.radio)}},110)
  musicTimer.unref?.()
  // Echo off nearby walls: a short decaying burst as the impulse.
  const impulse=ac.createBuffer(2,ac.sampleRate*1.3,ac.sampleRate)
  for(let c=0;c<2;c++){
   const d=impulse.getChannelData(c)
   for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3
  }
  const room=ac.createConvolver();room.buffer=impulse
  send=gain(0,room);room.connect(limiter)
  engineBus.connect(send);worldBus.connect(send)

  // Engine: a driven main tone, a half-order body tone, intake and rasp.
  const drive=gain(1),shaper=ac.createWaveShaper(),curve=new Float32Array(257)
  for(let i=0;i<257;i++)curve[i]=Math.tanh((i/128-1)*2.1)/Math.tanh(2.1)
  shaper.curve=curve
  v.motor=voice(flat,'lowpass',740,1,drive)
  drive.connect(shaper).connect(engineBus)
  v.drive=drive
  v.sub=voice('sine','lowpass',400,1,engineBus)
  v.intake=voice([0,.65,.28,.95,.27,.13,.22,.07,.11,.08,.04,.09],'lowpass',900,1,engineBus)
  v.rasp=voice('noise','bandpass',900,1.1,engineBus)
  raspRate=ac.createOscillator();raspRate.type='sawtooth';raspDepth=gain(0)
  raspRate.connect(raspDepth).connect(v.rasp.volume.gain);raspRate.start()
  burble=ac.createOscillator();throb=gain(0)
  burble.connect(throb).connect(v.motor.volume.gain);burble.start()
  v.turbo=voice('sine','bandpass',3000,1.4,engineBus)
  v.boost=voice('noise','bandpass',850,.89,engineBus)
  v.whine=voice('sine','lowpass',3300,1,engineBus)
  v.jet=voice('noise','lowpass',840,.87,engineBus)
  v.roar=voice('noise','lowpass',170,1.2,engineBus)
  // Rotor thump: low noise pulsed by a slow oscillator.
  const thump=ac.createBufferSource(),low=filterNode('lowpass',260),lfo=ac.createOscillator(),amount=gain(0)
  thump.buffer=noise;thump.loop=true
  chop=gain(0,engineBus);lfo.frequency.value=11.5
  lfo.connect(amount).connect(chop.gain);thump.connect(low).connect(chop)
  thump.start();lfo.start();depth=amount.gain;beat=lfo.frequency

  v.buffet=voice('noise','bandpass',185,.78,worldBus)
  v.wind=voice('noise','lowpass',500,.62,worldBus)
  v.road=voice('noise','bandpass',218,.69,worldBus)
  v.skid=voice('noise','bandpass',1380,13,worldBus)
  v.skid2=voice('noise','bandpass',840,9,worldBus)
  v.surf=voice('noise','bandpass',1100,.76,worldBus)
  v.city=voice('noise','lowpass',230,.5,worldBus)
  v.rain=voice('noise','bandpass',2600,.35,worldBus)
  v.roof=voice('noise','lowpass',620,.7,worldBus)
  v.cricket=voice('sine','lowpass',7000,1,worldBus,true)
  v.tram=voice('noise','lowpass',190,1.3,worldBus,true)
  v.alert=voice('sine','lowpass',2300,1,limiter)
  v.siren=voice('square','lowpass',1900,1,worldBus)
  v.cars=[0,1,2].map(()=>voice([0,1,.6,.3,.35,.15,.1],'lowpass',520,.8,worldBus,true))
  voiced=-1;buses()
 }
 // The browser or Windows can stop a context behind our back: ask for it back.
 function wake(){
  if(!ac||muted||!level||globalThis.document?.hidden)return
  if(ac.state!=='running')Promise.resolve(ac.resume()).catch(()=>{})
 }
 function unlock(){
  if(!window.AudioContext||muted||!level)return
  if(ac)return wake()
  build()
 }
 // A change of headphones or speakers can leave a context running but silent.
 // Starting a fresh one puts the sound back on the new device.
 let stalled=0,clockWas=-1
 function rebuild(){
  if(!ac)return
  Promise.resolve(ac.close?.()).catch(()=>{})
  ac=null;stalled=0;clockWas=-1;voiced=-1;peak=0
  if(!muted&&level)build()
 }
 function road(p,t,dt){
  const which=vehicleIndex(p),car=engines[which]||engines[p.type===3&&p.boat===0?7:2],bike=p.type===1
  const speed=Math.abs(p.speed),load=Math.max(0,p.throttle),s=Math.min(1,speed/58),red=p.redline||7000,revs=p.rpm/red
  if(which!==voiced){voiced=which;v.motor.source.setPeriodicWave(periodic(car.wave))}
  const f=p.rpm/60*(1+.003*Math.sin(t*24)+.006*Math.sin(t*12.1))*car.pitch
  const amp=(.17+.11*s+.34*load)*(p.shift>0?.52:1)
  set(v.drive.gain,.85+load*.9)
  v.motor.tune(f,amp*.82,480+2100*load+revs*900)
  v.sub.tune(f*.5,amp*.5,420)
  v.intake.tune(f*2.012,amp*car.intake*(.35+.65*load),300+p.rpm*.18)
  set(raspRate.frequency,Math.max(12,f))
  set(v.rasp.volume.gain,amp*.13*(.3+load));set(raspDepth.gain,amp*.11*(.3+load))
  v.rasp.tune(0,amp*.13*(.3+load),650+revs*1500)
  set(burble.frequency,Math.max(4,f*.25))
  set(throb.gain,amp*car.lope*(1-.6*load))
  // Turbo: a whistle that spools with revs and throttle, then dumps on lift.
  spooled+=(car.turbo*load*Math.min(1,revs*1.3)-spooled)*Math.min(1,dt*3)
  v.turbo.tune(1800+spooled*3200,spooled*.05,1500+spooled*3400,.09)
  if(lastLoad>.6&&load<.3){
   if(car.turbo&&spooled>.2){
    hit(engineBus,{type:'bandpass',f:2600,q:.9,amp:spooled*car.turbo*.8,decay:.32})
    spooled*=.2
   }
   // Unburnt fuel crackles in the exhaust when you lift at high revs.
   if(car.pops&&revs>.5)for(let i=0,n=2+Math.floor(rand(0,4)*car.pops);i<n;i++)
    hit(engineBus,{type:'lowpass',f:rand(700,2200),amp:rand(.25,.7)*car.pops,decay:rand(.025,.07),delay:.05+i*rand(.05,.11)})
  }
  if(p.gear!==lastGear&&speed>4)hit(engineBus,{f:240,amp:.42,decay:.1})
  lastGear=p.gear;lastLoad=load
 }
 // env: rain 0..1, night, day (birds), echo 0..1, tram {d,side,v} or null.
 function run(p,traffic,t,dt,view,env={}){
  if(!ac||muted||level===0)return
  if(ac.state!=='running')return wake()
  // A clock that has stopped means the output device is gone.
  stalled=ac.currentTime===clockWas?stalled+dt:0
  clockWas=ac.currentTime
  if(stalled>1.5)return rebuild()
  if(!peak){
   meter.getFloatTimeDomainData(samples)
   if(samples.some(x=>Math.abs(x)>.001))peak=1
  }
  const fly=p.type===2,kind=craft(p).kind,heli=fly&&kind==='heli',liner=fly&&kind==='airliner'
  const speed=Math.abs(p.speed),load=Math.max(0,p.throttle),s=Math.min(1,speed/(fly?167:58))
  const inside=view===2,rain=env.rain||0,low=fly?Math.max(0,1-p.y/400):1
  set(cabin.frequency,inside?(fly?2600:3400):16000,.12)
  set(send.gain,fly?0:(env.echo||0)*(inside?.07:.17),.3)
  if(fly){
   for(const x of [v.motor,v.sub,v.intake,v.turbo])x.tune(120,0)
   set(raspDepth.gain,0);v.rasp.tune(0,0);set(throb.gain,0);voiced=-1
  }else road(p,t,dt)
  const alarm=fly&&!p.grounded&&!p.crashed&&!!p.warning,urgent=p.warning==='PULL UP'
  v.alert.tune(urgent?920:620,alarm&&(t%(urgent?.34:1.1)<.125)?.235:0,2100,.012)
  const spool=heli?p.rotor??1:0
  set(chop.gain,1.3*spool);set(depth,1.1*spool);if(heli)set(beat,4+7.5*spool)
  v.whine.tune(fly?(heli?620:liner?200:430)+speed/167*265+load*(heli?160:975):1100,fly?.046+.036*load:0)
  v.jet.tune(0,fly?heli?.2:.6+load*.8+Math.min(.5,p.brakeAir*.41):0,(liner?238:355)+load*882+s*354,.17)
  const burner=fly&&!heli&&p.boost?1:0
  v.roar.tune(0,(fly&&!heli?.32+load*load*.94:0)+burner*1.28,175+s*135,.14)
  if(burner&&t>next.crackle){next.crackle=t+rand(.03,.11);hit(engineBus,{type:'bandpass',f:rand(300,1400),amp:rand(.2,.6),decay:.05})}
  if(fly&&p.grounded&&!wasGrounded&&!heli)for(const delay of [0,.12])hit(worldBus,{type:'bandpass',f:1500,q:5,amp:1.1,decay:.22,delay})
  wasGrounded=!fly||p.grounded
  const mach=fly?speed/Math.max(295,340-p.y*.0036):0
  const airLoad=fly?Math.min(1,Math.max(0,(Math.abs(p.loadG||1)-2)/6)+(p.noseAngle||0)*.55):0
  const shock=fly?Math.max(0,1-Math.abs(mach-.99)/.095):0
  v.buffet.tune(0,(airLoad*.87+shock*.92)*(inside?.68:1),120+mach*190+airLoad*73,.08)
  v.wind.tune(0,(.04+(fly?Math.min(1.65,mach**1.2*1.85):s*s*.95))*(inside?.6:1),310+s*1120+mach*900)
  const slide=fly?0:p.scrub*(1-.55*rain),wobble=Math.sin(t*27)
  v.skid.tune(0,slide*1.3,1090+speed*6+wobble*123)
  v.skid2.tune(0,slide*.8,700+speed*3-wobble*70)
  v.road.tune(0,fly?0:s*(p.off?1.7:.48+rain*.9),p.off?170:470+rain*1500)
  v.boost.tune(0,!fly&&p.boost?1.1:0,680+s*1910,.026)
  v.surf.tune(0,p.waterfront&&low?(.11+.07*Math.sin(t*.68)+.04*Math.sin(t*1.7))*low:0,920+260*Math.sin(t*.61))
  v.city.tune(0,(env.night?.03:.07)*low*(1-rain*.5),230)
  v.rain.tune(0,rain*(fly?.12:.34),2600)
  v.roof.tune(0,rain*(inside?.55:0),620)
  if(rain>.6&&t>next.thunder){
   next.thunder=t+rand(20,45)
   hit(worldBus,{f:rand(90,170),amp:rand(1,2),attack:rand(.05,.5),decay:rand(2,3.6)})
  }
  // Crickets after dark, sparrows by day, gulls on the seafront.
  const calm=!fly&&rain<.3
  v.cricket.tune(4300,calm&&env.night&&(t*1.9)%1<.6&&(t*19)%1<.5?.016:0,7000,.006)
  if(v.cricket.pan)set(v.cricket.pan.pan,Math.sin(t*.13)*.8)
  if(calm&&env.day&&speed<22&&t>next.bird){
   next.bird=t+rand(1.5,6)
   const f=rand(2900,4200)
   for(let i=0,n=2+Math.floor(rand(0,4));i<n;i++)note(worldBus,{f:f*rand(.92,1.1),to:f*rand(1.1,1.4),amp:.035,decay:.06,delay:i*.11})
  }
  if(calm&&env.day&&p.waterfront&&t>next.gull){
   next.gull=t+rand(5,14)
   for(let i=0;i<2+Math.floor(rand(0,2));i++)note(worldBus,{type:'sawtooth',f:rand(1350,1600),to:rand(820,980),amp:.05,attack:.05,decay:.3,delay:i*.4,cutoff:2400})
  }
  if(p.hit!==lastHit){
   lastHit=p.hit
   const force=Math.min(2.6,p.impact*.12)
   hit(worldBus,{f:170,q:1.6,amp:force,decay:.16})
   hit(worldBus,{type:'bandpass',f:2100,q:.8,amp:force*.4,decay:.22,delay:.012})
  }
  // Knocked-over furniture rings differently depending on what it is.
  if((p.knock||0)!==lastKnock){
   lastKnock=p.knock||0
   const force=Math.min(1.6,(p.knockForce||0)*.09),tone={cone:650,bin:420,table:1300,crates:280,sign:1900}[p.knockKind]||600
   hit(worldBus,{type:'bandpass',f:tone,q:4,amp:force*1.5,decay:.2})
   hit(worldBus,{type:'bandpass',f:tone*2.3,q:6,amp:force*.7,decay:.12,delay:.07})
  }
  if((p.thud||0)!==lastThud){
   lastThud=p.thud||0
   hit(worldBus,{f:110,q:1.2,amp:Math.min(2,(p.thudForce||0)*.35),decay:.13})
  }
  v.siren.tune(t%1.1<.55?660:940,!fly&&p.siren?.075:0,2200,.02)
  // The three nearest cars, placed left or right with a little Doppler.
  const near=fly?[]:traffic.map(car=>[Math.hypot(car.x-p.x,car.z-p.z),car]).filter(a=>a[0]<38).sort((a,b)=>a[0]-b[0])
  v.cars.forEach((x,i)=>{
   if(!near[i]){x.tune(80,0);return}
   const [d,car]=near[i],dx=car.x-p.x,dz=car.z-p.z
   const closing=((Math.sin(car.yaw)*car.v-Math.sin(p.yaw)*p.speed)*dx+(Math.cos(car.yaw)*car.v-Math.cos(p.yaw)*p.speed)*dz)/(d+1)
   set(x.pan.pan,(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/(d+1))
   x.tune(62+car.v*5+i*7+closing*.45,.2*(1-d/38)**2,380+car.v*30)
  })
  const tram=fly?null:env.tram
  if(tram){
   set(v.tram.pan.pan,tram.side)
   v.tram.tune(0,(1-tram.d/55)**2*(.25+tram.v*.09),150+tram.v*18)
   if(tram.d<30&&tram.v>1&&t>next.bell){
    next.bell=t+7
    for(const delay of [0,.28])for(const [f,amp] of [[1180,.1],[1770,.055],[2960,.02]])note(worldBus,{f,amp,decay:.45,delay})
   }
  }else v.tram.tune(0,0)
 }
 function sync(){if(ac)set(master.gain,muted?0:level)}
 return {unlock,run,rebuild,wake,get peak(){return peak},get volume(){return muted?0:level},
  set(x){level=x;muted=false;unlock();sync()},
  toggle(){if(!level)level=.26;else muted=!muted;unlock();sync()},
  mix(next){Object.assign(mix,next);if(ac)buses()},
  // Menus silence the game but keep their own clicks.
  pause(x){held=x;if(!ac)return;wake();buses()},
  sleep(x){if(!ac)return;if(x)ac.suspend();else wake()},
  combat(sound){
   if(!ac||muted)return
   if(sound==='lock')note(engineBus,{f:1120,amp:.18,decay:.08})
   else if(sound==='shot')hit(engineBus,{f:750,amp:.48,decay:.075})
   else{hit(engineBus,{f:440,amp:.85,decay:.7});note(engineBus,{f:160,to:36,amp:.45,decay:.5})}
  },
  horn(p){
   unlock();if(!ac||muted)return
   for(const f of engines[vehicleIndex(p)]?.horn||[])note(engineBus,{type:'square',f,amp:.11,attack:.012,decay:.42,cutoff:2600})
  },
  ui(kind){
   if(!ac||muted||ac.state!=='running')return
   if(kind==='move')note(uiBus,{f:720,amp:.05,decay:.035})
   else if(kind==='back')note(uiBus,{f:520,to:340,amp:.13,decay:.09})
   else{note(uiBus,{f:520,to:780,amp:.13,decay:.075});note(uiBus,{f:1040,amp:.035,decay:.12,delay:.03})}
  }}
}
