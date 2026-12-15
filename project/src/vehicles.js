// One table drives the garage, the flight models, the camera, the gear and the
// effects. The first four aircraft keep their ids (p.plane) from earlier
// versions.
const road=[
 ['Veloce GT','Sport coupe','A planted, quick-shifting coupe. Tap the handbrake as you turn to kick the rear out.', '627 Nm','7 gears','1,480 kg'],
 ['Azur RS','Drift coupe','Short wheelbase and a loose rear axle. Steer into a bend with power on to start a slide.', '480 Nm','6 gears','1,270 kg'],
 ['Atlas V8','Muscle car','Strong low-end torque with a slower transfer of weight. Brake early and carry the throttle through the exit.', '712 Nm','6 gears','1,770 kg'],
 ['Petit Taxi','Rabat city taxi','The little blue taxi from every Rabat street. Light, soft and nippy in traffic.', '200 Nm','5 gears','1,050 kg'],
 ['Police Patrol','Police sedan','Firm, quick and steady at speed. Press E for the siren.', '540 Nm','6 gears','1,560 kg'],
 ['Toubkal 4x4','Off-road 4x4','Tall and heavy, and it keeps pulling on sand and grass where the others bog down.', '650 Nm','6 gears','2,150 kg'],
 ['Chergui D1','Competition drift car','Wide arches, a big wing and extra steering lock. It wants to go sideways.', '600 Nm','7 gears','1,240 kg'],
 ['Koi RS','Sport bike','Light, quick to lean and fast out of tight corners. Use the brakes before turning in.', '110 Nm','6 gears','274 kg']
]
const fighterGear=[[-1.55,1.63,.42],[1.55,1.63,.42],[0,-4.7,.32]]
// roll: A/D full rolls, turn: arrow roll rate, thrust m/s2, agility: how fast
// the wing answers, g: load limit, loading: wing loading, fade: top-speed band.
const fighter=(name,tags,category,note,stats,perf,extra={})=>({name,kind:'fighter',tags,category,note,stats,
 perf:{roll:3.2,turn:2,thrust:18,agility:13,g:8,loading:1450,fade:[110,254],...perf},
 view:19,tip:[6,.16,2.5],gear:fighterGear,...extra})
const concordeAir={loading:3810,slope:3.48,peak:1.34,cd:.036,k:.148,thrust:5.55,bank:.94,roll:2.35,maxG:2.35,minG:-.69,pitch:.29,rate:.122,trim:.52,glide:.15,spool:.94}
const wideAir={loading:3530,slope:4.6,peak:1.62,cd:.026,k:.102,thrust:4.7,bank:.66,roll:1.83,maxG:1.98,minG:.05,pitch:.22,rate:.094,trim:.47,glide:.116,spool:.72}
const airliner=(name,tags,category,note,stats,perf,runway,view,chase,tip,gear)=>({name,kind:'airliner',tags,category,note,stats,perf,runway,view,chase,tip,gear})
const heli=(name,tags,category,note,stats,perf)=>({name,kind:'heli',tags,category,note,stats,
 perf:{height:2.1,vmax:72,climb:13,yaw:1.3,tilt:.34,...perf},view:21,tip:[0,0,0],gear:null})

export const aircraft=[
 fighter('Raptor 22',['usa'],'USA · Stealth fighter','Fast rolls and tight banked turns. Watch the airspeed when you pull up hard.',['2 engines','13 m span','Agile'],
  {roll:3.08,turn:1.95,thrust:18.5,agility:11.5},{tip:[6.48,.16,2.7]}),
 airliner('Concorde',['liner'],'Delta airliner','Four engines and a long, sweeping delta wing. Build up power before climbing and leave room for wide turns.',['4 engines','25.5 m span','Heavy'],
  concordeAir,{height:5.2,rotate:91,final:98,accel:5.6,max:116,brake:6.6,alpha:.188,power:.52},72,1,[12.74,-.1,12.2],[[-3,6,.71],[3,6,.71],[0,-17,.54]]),
 fighter('F-35 Sport',['usa'],'USA · Airshow jet','A single-engine exhibition jet with crisp roll response. Hold A or D to roll, or combine bank and pitch for a climbing turn.',['1 engine','11 m span','Agile'],
  {roll:3.68,turn:2.25,thrust:17,agility:14},{tip:[5.48,.16,2]}),
 airliner('Maghreb 800',['liner'],'Widebody airliner','A four-engine double-decker. Give the engines time to spool up and keep your inputs gentle on final approach.',['4 engines','75 m span','Heavy'],
  wideAir,{height:6.6,rotate:76,final:84,accel:4.3,max:104,brake:5.5,alpha:.18,power:.5},101,1.37,[37,2,11],[[-6,5,.84],[6,5,.84],[-2,7,.84],[2,7,.84],[0,-24,.75]]),
 fighter('F-16 Falcon',['usa'],'USA · Light fighter','Small, light and eager to roll. The bubble canopy and chin intake make it easy to spot.',['1 engine','10 m span','9 G'],
  {roll:3.9,turn:2.3,thrust:17.5,agility:15.5,g:9},{tip:[5,.2,1.5]}),
 fighter('F-15 Eagle',['usa','boeing'],'Boeing · Air superiority','Huge wings and two big engines. It climbs like a rocket and keeps its energy in long turns.',['2 engines','13 m span','Fast'],
  {roll:3,turn:1.9,thrust:19.8,agility:12,g:8.4,loading:1330,fade:[125,290]},{tip:[6.5,.3,2.8]}),
 fighter('F/A-18 Super Hornet',['usa','boeing'],'Boeing · Carrier fighter','Forgiving at low speed, with long leading edge extensions. A good first fighter for landing practice.',['2 engines','13.6 m span','Stable'],
  {roll:3.4,turn:2.05,thrust:17.2,agility:13.5,g:7.8,loading:1300},{tip:[6.8,.2,2]}),
 fighter('F-14 Tomcat',['usa'],'USA · Interceptor','Wide, heavy and very fast, with engines set far apart. Lead your turns.',['2 engines','19 m span','Fast'],
  {roll:2.6,turn:1.75,thrust:18.6,agility:11,g:7.4,loading:1420,fade:[130,295]},{tip:[9.6,.2,3.8]}),
 fighter('Su-27 Flanker',['russia'],'Russia · Heavy fighter','Long drooped nose and enormous thrust. It loves loops.',['2 engines','14.7 m span','Agile'],
  {roll:3.1,turn:2.05,thrust:19.4,agility:14,g:8.6,loading:1340,fade:[120,278]},{tip:[7.3,.2,3]}),
 fighter('Su-57 Felon',['russia'],'Russia · Stealth fighter','Flat, wide stealth shape with small canted tails. The quickest jet in a straight line.',['2 engines','14 m span','Very fast'],
  {roll:3.5,turn:2.2,thrust:20.5,agility:15,g:8.8,loading:1360,fade:[130,300]},{tip:[7,.2,3]}),
 fighter('MiG-29 Fulcrum',['russia'],'Russia · Dogfighter','Compact twin-engine fighter that changes direction in an instant.',['2 engines','11.4 m span','Agile'],
  {roll:3.6,turn:2.2,thrust:18.8,agility:14.8,g:8.8},{tip:[5.7,.2,2.2]}),
 fighter('Mitsubishi F-2',['japan'],'Japan · Strike fighter','A bigger-winged cousin of the Falcon, built for flying low over the sea.',['1 engine','11 m span','Agile'],
  {roll:3.7,turn:2.25,thrust:17.4,agility:15,g:8.6,loading:1300},{tip:[5.6,.2,1.6]}),
 airliner('Boeing 737',['boeing','liner'],'Boeing · Short haul','The nimblest airliner here. Twin engined and happy on the Rabat runway.',['2 engines','36 m span','Medium'],
  {loading:3200,slope:5,peak:1.66,cd:.027,k:.11,thrust:5.3,bank:.74,roll:2.1,maxG:2.2,minG:0,pitch:.24,rate:.112,trim:.48,glide:.12,spool:.95},
  {height:4,rotate:68,final:76,accel:5,max:98,brake:6,alpha:.165,power:.48},55,.66,[18,1.2,6],[[-3,2.5,.62],[3,2.5,.62],[0,-13,.5]]),
 airliner('Boeing 747',['boeing','liner'],'Boeing · Jumbo jet','The queen of the skies, with the famous hump behind the cockpit.',['4 engines','64 m span','Heavy'],
  {...wideAir,thrust:4.9,loading:3600},{height:6.4,rotate:79,final:86,accel:4.2,max:106,brake:5.4,alpha:.18,power:.5},98,1.32,[32,1.6,13],[[-5,4,.84],[5,4,.84],[-2,6,.84],[2,6,.84],[0,-24,.75]]),
 airliner('Boeing 787',['boeing','liner'],'Boeing · Dreamliner','Long wings with raked tips. Smooth and efficient on approach.',['2 engines','60 m span','Heavy'],
  {loading:3300,slope:4.9,peak:1.65,cd:.024,k:.09,thrust:4.9,bank:.68,roll:1.9,maxG:2,minG:.05,pitch:.22,rate:.098,trim:.46,glide:.116,spool:.78},
  {height:5.8,rotate:74,final:81,accel:4.6,max:102,brake:5.6,alpha:.172,power:.48},90,1.2,[30,2.6,11],[[-4.5,3,.8],[4.5,3,.8],[0,-20,.7]]),
 heli('AH-64 Apache',['usa','boeing','heli'],'Boeing · Attack helicopter','Narrow, quick and stable in the hover. Set it down on any flat rooftop.',['2 engines','14.6 m rotor','Agile'],{vmax:80,yaw:1.5,climb:14}),
 heli('UH-60 Black Hawk',['usa','heli'],'USA · Utility helicopter','Roomy and smooth. The easiest helicopter to land.',['2 engines','16 m rotor','Smooth'],{vmax:74,yaw:1.25,climb:12}),
 heli('Mi-24 Hind',['russia','heli'],'Russia · Heavy helicopter','Big, fast and heavy, with a five-blade rotor. Start slowing down early.',['2 engines','17 m rotor','Fast'],{vmax:90,yaw:1,climb:11,tilt:.3})
]
export const lineup=[...road,...aircraft.map(a=>[a.name,a.category,a.note,...a.stats])]
export const tabs=[['all','All'],['road','Cars & bike'],['usa','American'],['russia','Russian'],['boeing','Boeing'],['japan','Japanese'],['heli','Helicopters'],['liner','Airliners']]
// Garage order: the cars, then the bike, then every aircraft.
export const CARS=road.length-1,ROAD=road.length
export const tagsOf=i=>i<ROAD?['road']:aircraft[i-ROAD].tags
export const vehicleIndex=p=>p.type===2?ROAD+p.plane:p.type===1?CARS:p.car
// The reverse of vehicleIndex: [type] or [type, variant].
export const choice=i=>i<CARS?[0,i]:i===CARS?[1]:[2,i-ROAD]
export const craft=p=>aircraft[p.plane]||aircraft[0]
export const sportJet=p=>craft(p).kind==='fighter'
export const isHeli=p=>craft(p).kind==='heli'
