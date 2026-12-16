// Player preferences, kept between sessions.
const defaults={units:'kmh',minimap:true,bigHud:false,fov:0,shake:true,quality:null,volume:26,pullDown:true,type:0,car:0,plane:0,boat:0,tune:{},engineVol:100,worldVol:100,musicVol:70,clicks:true,weather:'clear',driving:'real',quarter:'yacoub',last:null,guided:false}
let saved={}
try{saved=JSON.parse(globalThis.localStorage?.getItem('rabatSettings'))||{}}catch(e){}
export const settings={...defaults,...saved}
export function save(){
 try{globalThis.localStorage?.setItem('rabatSettings',JSON.stringify(settings))}catch(e){}
}
export const speedOf=v=>Math.round(Math.abs(v)*(settings.units==='mph'?2.237:3.6))
