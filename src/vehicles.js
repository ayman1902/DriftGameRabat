export const lineup=[
 ['Veloce GT','Sport coupe','A planted, quick-shifting coupe. Tap the handbrake as you turn to kick the rear out.', '627 Nm','7 gears','1,480 kg'],
 ['Azur RS','Drift coupe','Short wheelbase and a loose rear axle. Steer into a bend with power on to start a slide.', '480 Nm','6 gears','1,270 kg'],
 ['Atlas V8','Muscle car','Strong low-end torque with a slower transfer of weight. Brake early and carry the throttle through the exit.', '712 Nm','6 gears','1,770 kg'],
 ['Koi RS','Sport bike','Light, quick to lean and fast out of tight corners. Use the brakes before turning in.', '110 Nm','6 gears','274 kg'],
 ['Raptor 22','Sport jet','Fast rolls and tight banked turns. Watch the airspeed when you pull up hard.', '2 engines','13 m span','Agile'],
 ['Concorde','Delta airliner','Four engines and a long, sweeping delta wing. Build up power before climbing and leave room for wide turns.', '4 engines','25.5 m span','Heavy']
]
export const vehicleIndex=p=>p.type===2?4+p.plane:p.type===1?3:p.car
