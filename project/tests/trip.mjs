// The coast road joins all six towns and can be driven from end to end.
import assert from 'node:assert/strict'
import {route,places,length,pose,locate,begin,trafficStep} from '../src/trip.js'
assert.deepEqual(places.map(p=>p.name),['Rabat','Témara','Skhirat','Bouznika','Mohammedia','Casablanca'])
for(let i=1;i<places.length;i++)assert(places[i].d>places[i-1].d+500,places[i].name)
assert(length>15000&&length<40000,'length '+length)
let sharp=0
for(let i=1;i<route.length;i++)assert(Math.abs(Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1])-8)<.6,'spacing at '+i)
for(let d=20;d<length-20;d+=8){
 const a=pose(d),b=pose(d+8),turn=Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw)))
 sharp=Math.max(sharp,turn)
}
assert(sharp<.14,'A bend is too tight: '+sharp)
for(let d=30;d<length-30;d+=97)for(const off of [-9,0,6]){
 const q=pose(d,off),r=locate(q.x,q.z,d)
 assert(Math.abs(r.d-d)<6&&Math.abs(r.side-off)<.8,'locate '+d+' '+off+' gave '+r.d+' '+r.side)
}
const p={};begin(p)
for(let i=0;i<1200;i++)trafficStep(p,1/60)
assert(p.trip.cars.every(c=>Number.isFinite(c.x+c.z+c.yaw)))
console.log('Road trip OK',(length/1000).toFixed(1),'km, tightest bend radius',Math.round(8/sharp),'m')
