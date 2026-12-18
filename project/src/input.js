import {settings,save} from './settings.js'
const swaps={W:'Z',Z:'W',A:'Q',Q:'A'}
export function labels(text){
 return text.replace(/\b[A-Z]\b/g,k=>{
  const l=settings.bindings?.[k]||k
  return settings.layout==='AZERTY'?(swaps[l]||l):l
 })
}
// KeyboardEvent.code is positional. Resolve real letters from the active OS layout.
// Controller events only carry a code and already use logical bindings.
export function binding(event){
 const key=event.key?.toUpperCase()
 if(/^[A-Z]$/.test(key))return 'Key'+alphabet.find(k=>labels(k)===key)
 if(event.key===',')return 'Comma'
 if(event.key==='.'||event.key===';')return 'Period'
 if(event.code==='KeyM'&&key===',')return 'Comma'
 return event.code
}

const alphabet=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
export function rebind(command,letter){
 const prior=alphabet.find(k=>labels(k)===letter)
 if(!prior||prior===command)return
 const table=settings.bindings??={}
 const old=table[command]||command
 table[command]=table[prior]||prior
 table[prior]=old
 save()
}
