// The driver's own look and setup for each road vehicle, kept between sessions.
import {settings,save} from './settings.js'
import {isRoadSlot,isBikeSlot} from './vehicles.js'
export const paints=[['Factory',null],['Atlas red',0xc1121f],['Saffron',0xf5a300],['Mint',0x0f9d6e],['Majorelle blue',0x2b3fd6],
 ['Violet',0x6c2bd9],['Rose',0xe0457b],['Sand',0xc9a774],['Pearl',0xeeeae0],['Night',0x12141d]]
export const rims=[['Factory',null],['Black',0x14151b],['Silver',0xd5dae4],['Gold',0xd4a843],['Bronze',0x93603a],['Red',0xc1121f],['White',0xf6f6f2]]
export const setups=[['grip','Grip'],['stock','Balanced'],['drift','Drift']]
export const tuneOf=i=>settings.tune[i]||{}
export function tune(i,change){
 settings.tune[i]={...tuneOf(i),...change};save()
}
// Repaint a model. Its materials remember the factory colours.
export function dress(model,i){
 const u=model.userData
 if(!isRoadSlot(i)||!u.paint)return
 u.factory??={paint:u.paint.color.getHex(),rim:u.rim.color.getHex()}
 const look=tuneOf(i)
 u.paint.color.setHex(look.paint??u.factory.paint)
 // The bike shares its chrome with every other vehicle.
 if(!isBikeSlot(i))u.rim.color.setHex(look.rim??u.factory.rim)
}
