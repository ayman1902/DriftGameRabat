// One table drives the garage, the flight models, the camera, the gear and the
// effects. The first four aircraft keep their ids (p.plane) from earlier
// versions.
const road=[
 ['Veloce GT','Italian berlinetta','A planted, quick-shifting coupe. Tap the handbrake as you turn to kick the rear out.', '627 Nm','7 gears','1,480 kg'],
 ['Azur RS','Drift coupe','Short wheelbase and a loose rear axle. Tap the handbrake in a turn, then feed in power to hold the slide.', '480 Nm','6 gears','1,270 kg'],
 ['Atlas V8','Muscle car','Strong low-end torque with a slower transfer of weight. Brake early and carry the throttle through the exit.', '712 Nm','6 gears','1,770 kg'],
 ['Kasbah M3','Sports sedan','A short, sharp sport sedan with a twin grille and six close ratios.','Sport','RWD','Sedan'],
 ['Agdal RS','Performance wagon','Long roof, four doors, planted corner exits. Built for fast boulevards.','Twin turbo','Grip','Wagon'],
 ['Dune 440','Heavy muscle','Wide stance and a deep V8. Lift off mid-corner and stab the throttle for oversteer.','V8','RWD','Muscle'],
 ['Chergui D1','Competition drift car','Wide arches, a big wing and extra steering lock. It wants to go sideways.', '600 Nm','7 gears','1,240 kg'],
 ['Koi RS','Sport bike','Light, quick to lean and fast out of tight corners. Use the brakes before turning in.', '110 Nm','6 gears','274 kg']
]
// Added in v2, after the boats in the garage so the older positions never move.
const moreRoad=[
 ['Formula Atlas','Single-seater racer','An open-wheel race car with huge downforce. It brakes and corners like nothing else, but it hates kerbs and grass.','1,000 hp','8 gears','798 kg'],
 ['Sahara Hyper','Hypercar','Mid-engined, four-wheel drive and brutally fast. Smooth inputs keep it pointing straight.','1,100 Nm','7 gears','1,520 kg'],
 ['Rif 36','Drift sedan','A stripped compact with a raised wing, short ratios and generous steering lock.','Turbo','Drift','Sedan'],
 ['Souss Baja','Pickup truck','A high-clearance double-cab pickup. Soft and roomy, it leans in corners and slides on loose ground.','450 Nm','6 gears','2,050 kg'],
 ['Atlas Van','Delivery van','Tall and boxy. Brake well before the corner and it gets the job done.','400 Nm','6 gears','2,300 kg'],
 ['Rabat City Bus','City bus','Twelve metres long. Swing wide at junctions: the rear wheels cut inside the corner.','1,200 Nm','6 gears','11,500 kg'],
 ['Titan Hauler','Lorry with trailer','A heavy truck with a box trailer. Slow to start and slow to stop, so plan ahead.','2,400 Nm','12 gears','18,000 kg']
]
const fighterGear=[[-1.55,1.63,.42],[1.55,1.63,.42],[0,-4.7,.32]]
// roll: A/D full rolls, turn: arrow roll rate, thrust m/s2, agility: how fast
// the wing answers, g: load limit, loading: wing loading, fade: top-speed band.
const fighter=(name,tags,category,note,stats,perf,extra={})=>({name,kind:extra.kind||'fighter',tags,category,note,stats,
 perf:{roll:3.2,turn:2,thrust:18,agility:13,g:8,loading:1450,fade:[110,254],...perf},
 view:19,tip:[6,.16,2.5],gear:fighterGear,...extra})
const concordeAir={loading:3810,slope:3.48,peak:1.34,cd:.036,k:.148,thrust:5.55,bank:.94,roll:2.35,maxG:2.35,minG:-.69,pitch:.29,rate:.122,trim:.52,glide:.15,spool:.94}
const wideAir={loading:3530,slope:4.6,peak:1.62,cd:.026,k:.102,thrust:4.7,bank:.66,roll:1.83,maxG:1.98,minG:.05,pitch:.22,rate:.094,trim:.47,glide:.116,spool:.72}
const airliner=(name,tags,category,note,stats,perf,runway,view,chase,tip,gear)=>({name,kind:'airliner',tags,category,note,stats,perf,runway,view,chase,tip,gear})
const heli=(name,tags,category,note,stats,perf)=>({name,kind:'heli',tags,category,note,stats,
 perf:{height:2.1,vmax:72,climb:13,yaw:1.3,tilt:.34,...perf},view:21,tip:[0,0,0],gear:null})

export const aircraft=[
 fighter('F-22 Raptor',['usa'],'USA · Stealth fighter','Fast rolls and tight banked turns. Watch the airspeed when you pull up hard.',['2 engines','13 m span','Agile'],
  {roll:2.88,turn:2.9,thrust:21,agility:18,g:10,loading:1210},{tip:[6.48,.16,2.7]}),
 airliner('Concorde',['liner'],'Delta airliner','Four engines and a long, sweeping delta wing. Build up power before climbing and leave room for wide turns.',['4 engines','25.5 m span','Heavy'],
  concordeAir,{height:5.2,rotate:91,final:98,accel:5.6,max:116,brake:6.6,alpha:.188,power:.52},72,1,[12.74,-.1,12.2],[[-3,6,.71],[3,6,.71],[0,-17,.54]]),
 fighter('F-35 Lightning',['usa'],'USA · Airshow jet','A single-engine exhibition jet with crisp roll response. Use the roll controls, or combine bank and pitch for a climbing turn.',['1 engine','11 m span','Agile'],
  {roll:3.68,turn:2.25,thrust:17,agility:14},{tip:[5.48,.16,2]}),
 airliner('Maghreb 800',['liner'],'Widebody airliner','A four-engine double-decker. Give the engines time to spool up and keep your inputs gentle on final approach.',['4 engines','75 m span','Heavy'],
  wideAir,{height:6.6,rotate:76,final:84,accel:4.3,max:104,brake:5.5,alpha:.18,power:.5},101,1.37,[37,2,11],[[-6,5,.84],[6,5,.84],[-2,7,.84],[2,7,.84],[0,-24,.75]]),
 fighter('F-16 Falcon',['usa'],'USA · Light fighter','Small, light and eager to roll. The bubble canopy and chin intake make it easy to spot.',['1 engine','10 m span','9 G'],
  {roll:3.9,turn:2.3,thrust:17.5,agility:15.5,g:9},{tip:[5,.2,1.5]}),
 fighter('A-10 Warthog',['usa'],'Attack aircraft','Straight wings and a heavy cannon. The slowest combat jet in the hangar.',['Twin fan','Cannon','Armoured'],
  {roll:2.2,turn:1.65,thrust:15,agility:10,g:6,loading:1200},{tip:[8.7,.15,1.2],view:24}),
 fighter('F/A-18 Super Hornet',['usa','boeing'],'Boeing · Carrier fighter','Forgiving at low speed, with long leading edge extensions. A good first fighter for landing practice.',['2 engines','13.6 m span','Stable'],
  {roll:3.4,turn:2.05,thrust:17.2,agility:13.5,g:7.8,loading:1300},{tip:[6.8,.2,2]}),
 fighter('B-1 Lancer',['usa'],'Swept-wing bomber','Four engines and a broad swept wing. Plan wide turns.',['4 engines','Swept wing','Heavy'],
  {roll:1.6,turn:1.1,thrust:18,agility:7,g:4.3,loading:1800},{kind:'bomber',view:49,tip:[13,.2,10],runway:{height:2.7,rotate:74,final:80,accel:8,max:106,brake:6.4}}),
 fighter('Su-35 Flanker',['russia'],'Russia · Heavy fighter','Long drooped nose and enormous thrust. It loves loops.',['2 engines','14.7 m span','Agile'],
  {roll:4.35,turn:3.15,thrust:20,agility:19,g:10.5,loading:1150,fade:[120,278]},{tip:[7.3,.2,3]}),
 fighter('Atlas UCAV',['morocco'],'Uncrewed aircraft','A light, tailless demonstrator with a quick roll response.',['Drone','Remote','Agile'],
  {roll:3.3,turn:2.3,thrust:16,agility:14,g:7,loading:1210},{view:16,tip:[6,.1,2]}),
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
 heli('Mi-24 Hind',['russia','heli'],'Russia · Heavy helicopter','Big, fast and heavy, with a five-blade rotor. Start slowing down early.',['2 engines','17 m rotor','Fast'],{vmax:90,yaw:1,climb:11,tilt:.3}),
 // Added in v2.
 fighter('Rafale',['france'],'France · Omnirole fighter','A canard delta that turns hard at low speed and stays stable when you push it.',['2 engines','10.9 m span','9 G'],
  {roll:3.6,turn:2.2,thrust:18.6,agility:15,g:9,loading:1300},{tip:[5.45,.2,1.6]}),
 fighter('Eurofighter Typhoon',['europe'],'Europe · Canard delta','Light, very powerful and quick to climb. The canards keep the nose sharp.',['2 engines','11 m span','Fast'],
  {roll:3.7,turn:2.25,thrust:19.8,agility:15.4,g:9,loading:1250,fade:[125,290]},{tip:[5.5,.2,1.8]}),
 fighter('B-2 Spirit',['usa'],'USA · Stealth bomber','A 52 metre flying wing. Heavy and slow to roll, so line up long before the runway.',['4 engines','52 m span','Heavy'],
  {roll:1.15,turn:.85,thrust:12,agility:5.5,g:3.2,loading:2100,fade:[95,235]},
  {kind:'bomber',tip:[26,.2,9],view:60,runway:{height:2.6,rotate:74,final:80,accel:7,max:106,brake:6.4},gear:[[-6,2,.9],[6,2,.9],[0,-7,.9]]}),
 airliner('Atlas Trainer',['liner','prop'],'Light propeller plane','A two-seat trainer. Slow, gentle and happy to land almost anywhere flat.',['1 engine','11 m span','Gentle'],
  {loading:620,slope:5.2,peak:1.55,cd:.032,k:.06,thrust:3.6,bank:1,roll:2.7,maxG:3.8,minG:-1.5,pitch:.32,rate:.16,trim:.45,glide:.12,spool:2.2},
  {height:1.55,rotate:30,final:35,accel:3.6,max:48,brake:4.2,alpha:.16,power:.42},17,.42,[5.5,.4,1],[[-1.3,-.6,.42],[1.3,-.6,.42],[0,-2.6,.35]]),
 heli('Rescue Hawk',['heli'],'Search and rescue','A red and white rescue helicopter with a winch. Calm and steady in the hover.',['2 engines','16 m rotor','Steady'],{vmax:70,yaw:1.35,climb:12.5})
]
// len and half-beam in metres, accel m/s2 of thrust, vmax m/s, turn rad/s at
// full rudder, answer: how quickly the hull follows the rudder (1/s),
// planing: the hull climbs onto the water after a drag hump, grip: how hard
// the hull resists sliding sideways, heel: lean into (+) or out of (-) a turn.
// view and chase are the camera's distance and height (follow, if set, is the
// chase distance; view stays the garage's), eye the bridge [up, aft, starboard].
// ship names a carrier in carrier.js that this entry sails.
export const boats=[
 {name:'Atlas Wave',model:'jetski',tab:'boat',category:'Jet ski',note:'Light and wild. Open it up and it jumps off the waves; lean on the jet to spin it round.',stats:['112 km/h','3.4 m','Very agile'],
  jet:true,planing:true,len:3.4,beam:.6,accel:8.5,vmax:31,turn:1.7,answer:5,grip:.55,heel:.8,home:[1190,-1060],view:9.5,chase:3.2,eye:[1.75,.5]},
 {name:'Bouregreg 42',model:'yacht',tab:'boat',category:'Sports cruiser',note:'A 13 m day cruiser. It climbs onto the plane at about 30 km/h, then flies.',stats:['80 km/h','13 m','Nimble'],
  planing:true,len:13,beam:2.2,accel:4.2,vmax:22,turn:.55,answer:1.6,grip:.8,heel:.35,home:[1190,-1060],view:27,chase:9,eye:[4.6,.6]},
 {name:'Majesty 60',model:'superyacht',tab:'boat',category:'Superyacht',note:'Sixty metres, glass and a helipad. A heavy displacement hull: give her room to turn and to stop.',stats:['40 km/h','60 m','Smooth'],
  len:60,beam:5.4,accel:.9,vmax:11,turn:.13,answer:.45,grip:1,heel:-.08,home:[-1500,-2500],view:105,chase:33,eye:[14.5,-6]},
 {name:'Frigate 701',model:'frigate',tab:'navy',category:'Navy frigate',note:'A 142 m warship for the open Atlantic. It takes a while to turn and a long way to stop.',stats:['54 km/h','142 m','Heavy'],
  len:142,beam:9.9,accel:.62,vmax:15,turn:.075,answer:.28,grip:1.1,heel:-.12,home:[-2100,-3100],view:225,chase:68,eye:[17,-22]},
 {name:'Submarine Hout',model:'submarine',tab:'navy',category:'Navy submarine',note:'Hold Space to dive and X to come up. Press C twice for the periscope.',stats:['37 km/h','68 m','Dives'],
  dives:true,len:68,beam:4.3,accel:.5,vmax:10.3,turn:.1,answer:.35,grip:1.2,heel:-.04,home:[-1900,-2800],view:118,chase:34,eye:[13.5,-6]},
 // Added in v2.
 {name:'Offshore 44',model:'powerboat',tab:'boat',category:'Offshore powerboat',note:'A racing deep-V hull with twin engines. Over 150 km/h on a flat sea; it flies off every crest.',stats:['155 km/h','13.4 m','Very fast'],
  planing:true,len:13.4,beam:1.4,accel:7,vmax:43,turn:.62,answer:2.2,grip:.6,heel:.55,home:[1190,-1060],view:26,chase:7.5,eye:[2.3,3.4]},
 {name:'Destroyer 802',model:'destroyer',tab:'navy',category:'Navy destroyer',note:'A 155 m guided-missile destroyer. Faster than the frigate, just as slow to turn.',stats:['57 km/h','155 m','Heavy'],
  len:155,beam:10,accel:.6,vmax:16,turn:.07,answer:.26,grip:1.1,heel:-.12,home:[-2600,-3700],view:240,chase:72,eye:[19,-22]},
 {name:'Supercarrier',model:'carrier',ship:'carrier',tab:'navy',category:'Aircraft carrier',note:'333 m, four catapults and the wires. Sail it anywhere, then pick a fighter and take off from its deck.',stats:['57 km/h','333 m','Huge'],
  len:333,beam:20.5,accel:.42,vmax:16,turn:.04,answer:.14,grip:1.25,heel:-.1,view:470,follow:300,chase:80,eye:[39,16,30]},
 {name:'Ski-jump carrier',model:'skijump',ship:'skijump',tab:'navy',category:'Ski-jump carrier',note:'284 m with a ramp at the bow. Fighters launch under their own power, no catapult.',stats:['54 km/h','284 m','Huge'],
  len:284,beam:18,accel:.44,vmax:15,turn:.045,answer:.15,grip:1.25,heel:-.1,view:420,follow:262,chase:72,eye:[38,6,26]},
 {name:'Helicopter carrier',model:'lhd',ship:'lhd',tab:'navy',category:'Helicopter carrier',note:'A 199 m flat-top with six landing spots. Bring a helicopter home to it.',stats:['35 km/h','199 m','Heavy'],
  len:199,beam:14,accel:.5,vmax:9.8,turn:.06,answer:.2,grip:1.2,heel:-.1,view:300,follow:190,chase:54,eye:[31.5,-24,12]}
]
// The garage order. Each slot is [type, variant]: type 0 car (p.car), 1 bike,
// 2 aircraft (p.plane), 3 boat (p.boat). The v1 order comes first and never
// moves (saved games and the smoke test count on it); v2 vehicles follow.
const FIRST_CARS=7,FIRST_AIR=18,FIRST_BOATS=5
const cars=[...road.slice(0,FIRST_CARS),...moreRoad]
export const slots=[
 ...cars.slice(0,FIRST_CARS).map((_,i)=>[0,i]),[1],
 ...aircraft.slice(0,FIRST_AIR).map((_,i)=>[2,i]),
 ...boats.slice(0,FIRST_BOATS).map((_,i)=>[3,i]),
 ...moreRoad.map((_,i)=>[0,FIRST_CARS+i]),
 ...aircraft.slice(FIRST_AIR).map((_,i)=>[2,FIRST_AIR+i]),
 ...boats.slice(FIRST_BOATS).map((_,i)=>[3,FIRST_BOATS+i])
]
const info=([type,v])=>type===0?cars[v]:type===1?road[FIRST_CARS]:type===2?[aircraft[v].name,aircraft[v].category,aircraft[v].note,...aircraft[v].stats]:[boats[v].name,boats[v].category,boats[v].note,...boats[v].stats]
export const lineup=slots.map(info)
export const carCount=cars.length
export const tabs=[['road','Cars'],['fighter','Flight']]
// Keep legacy slot identifiers stable for the simulation, tuning and tools.
export const playable=slots.flatMap(([type,id],i)=>
 (type===0&&[0,1,2,3,4,5,6,8,9,10].includes(id))||
 (type===2&&[0,2,4,5,7,8,9,20].includes(id))?[i]:[])
const tabOf={fighter:'fighter',bomber:'fighter',airliner:'liner',heli:'heli'}
const where=new Map(slots.map((s,i)=>[s.join(':'),i]))
export const isRoadSlot=i=>slots[i][0]<2
export const isBikeSlot=i=>slots[i][0]===1
export const isCarSlot=i=>slots[i][0]===0
export const tagsOf=i=>{const [t,v]=slots[i];return t<2?['road']:t===2?[tabOf[aircraft[v].kind]]:[boats[v].tab]}
export const vehicleIndex=p=>where.get(p.type===3?'3:'+p.boat:p.type===2?'2:'+p.plane:p.type===1?'1':'0:'+(p.car||0))??0
// The reverse of vehicleIndex: [type] or [type, variant].
export const choice=i=>slots[i]
// Index in the garage of an aircraft or a boat.
export const planeSlot=i=>where.get('2:'+i)
export const boatSlot=i=>where.get('3:'+i)
export const craft=p=>aircraft[p.plane]||aircraft[0]
export const sportJet=p=>craft(p).kind==='fighter'||craft(p).kind==='bomber'
export const isFighter=p=>craft(p).kind==='fighter'
export const isHeli=p=>craft(p).kind==='heli'
