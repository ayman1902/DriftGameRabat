// Player preferences, kept between sessions.
const defaults={fullInstruments:false,wingMist:true,externalMusic:false,resolution:85,mouseFly:false,bindings:{},layout:'AZERTY',transition:true,meter:false,traffic:1,shadows:true,reflections:false,radio:0,level:1,units:'kmh',minimap:true,bigHud:false,fov:0,shake:true,quality:null,volume:26,pullDown:true,type:0,car:0,plane:0,boat:0,tune:{},engineVol:100,worldVol:100,musicVol:70,clicks:true,weather:'clear',driving:'real',quarter:'yacoub',last:null,guided:false}
let saved={}
try{saved=JSON.parse(globalThis.localStorage?.getItem('rabatSettingsV3'))||{}}catch(e){}
export const settings={...defaults,...saved}
export function save(){
 try{globalThis.localStorage?.setItem('rabatSettingsV3',JSON.stringify(settings))}catch(e){}
}
export const speedOf=v=>Math.round(Math.abs(v)*(settings.units==='mph'?2.237:3.6))
