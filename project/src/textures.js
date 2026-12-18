import {paint} from './art.js'
import {rand,pick} from './island.js'
import {columns} from './architecture.js'
// A four-storey repeating facade, with baked recesses, grilles and balcony shadows.
function mosaic(c,y,size,width){
 for(let x=0,i=0;x<width;x+=size,i++){
  c.fillStyle=i%2?'#17695f':'#214468';c.fillRect(x,y,size,size)
  c.save();c.translate(x+size/2,y+size/2);c.fillStyle='#f9edcb'
  const r=size*.29
  c.fillRect(-r,-r,r*2,r*2);c.rotate(Math.PI/4);c.fillRect(-r,-r,r*2,r*2)
  c.fillStyle='#c38738';c.fillRect(-r*.6,-r*.6,r*1.2,r*1.2);c.restore()
 }
}
export function facade(style,lights=false){
 return paint(1024,1024,(c,w,h)=>{
  const n=columns[style]
  let stone=style===2?'#e9ba88':'#f8f1df',frame=style===1?'#295f75':style===3?'#3b5b50':'#625549'
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  // A lit room seen through the glass: brighter under the ceiling lamp, with
  // curtains or blinds that differ from window to window. The colour and
  // which windows are on at all is chosen per building in the wall shader.
  function room(x,y,w,h,k){
   const g=c.createLinearGradient(0,y,0,y+h)
   g.addColorStop(0,'#fff6e6');g.addColorStop(.55,'#e9d8bf');g.addColorStop(1,'#a8977f')
   rect(x,y,w,h,g)
   if(k%3===0)for(const e of [0,1])rect(e?x+w*.72:x,y,w*.28,h,'#5e4a36b0')
   else if(k%3===1)for(let b=y;b<y+h*.6;b+=9)rect(x,b,w,3,'#00000059')
  }
  // Plaster grain and the rain streaks every real wall collects.
  const grain=base=>{
   rect(0,0,w,h,base)
   for(let i=0;i<90000;i++)rect(rand(0,w),rand(0,h),rand(1,2.3),rand(1,3.4),i%2?'#402b1412':'#ffffff29')
   for(let i=0;i<70;i++){
    const x=rand(0,w),y=Math.floor(rand(0,4))*256+rand(190,215),g=c.createLinearGradient(0,y,0,y+rand(30,80))
    g.addColorStop(0,'#5a48362e');g.addColorStop(1,'#5a483600')
    rect(x,y,rand(3,11),80,g)
   }
  }
  // Modern apartments: wide sliding windows, roller shutters, AC units.
  if(style===4){
   if(!lights){grain('#ece7dc');for(let f=0;f<4;f++){rect(0,f*256,w,20,'#cbc4b6');rect(0,f*256+20,w,5,'#3b2a1a30')}}
   else rect(0,0,w,h,'black')
   for(let row=0;row<4;row++)for(let j=0;j<n;j++){
    const x=j*256+38,y=row*256+66
    if(lights){room(x,y,180,132,j+row);rect(x+87,y,6,132,'black');continue}
    rect(x-8,y-10,196,152,'#8f969c')
    const g=c.createLinearGradient(x,y,x+180,y+132)
    g.addColorStop(0,'#142634');g.addColorStop(.5,'#5d7f93');g.addColorStop(1,'#1b2d3b')
    rect(x,y,180,132,g);rect(x+87,y,6,132,'#c7ccd0');rect(x+12,y+8,22,110,'#ffffff1e')
    const drop=rand(0,1)<.6?rand(18,96):0
    rect(x,y,180,drop,'#d8d2c2');for(let k=0;k<drop;k+=7)rect(x,y+k,180,2,'#8f897a')
    rect(x-12,y+142,204,10,'#ffffff');rect(x-12,y+152,204,8,'#3b2a1a3a')
    if(rand(0,1)<.28){const u=x+rand(10,110);rect(u,y+164,70,40,'#e8e8e4');rect(u+8,y+170,30,28,'#9aa0a4');rect(u+44,y+172,20,3,'#9aa0a4');rect(u,y+204,70,6,'#0000002e')}
   }
   return
  }
  // Medina houses: whitewash, small barred windows and painted shutters.
  if(style===5){
   if(!lights){
    grain('#f8f5ee')
    for(let i=0;i<60;i++)rect(rand(0,w),rand(0,h),rand(30,130),rand(14,70),i%2?'#d8cdb814':'#ffffff30')
   }else rect(0,0,w,h,'black')
   for(let row=0;row<4;row++)for(let j=0;j<n;j++){
    const x=(j+.5)*w/n-34,y=row*256+88
    if(lights){if((row*5+j*3)%7!==6)room(x+6,y+6,56,86,j+row*2);continue}
    if((row*5+j*3)%7===6)continue
    rect(x-7,y-7,82,116,'#c9bda4');rect(x,y,68,102,'#1d2a33')
    if((row+j)%2){
     for(let k=8;k<68;k+=13)rect(x+k,y,3,102,'#15181a');for(let k=14;k<102;k+=26)rect(x,y+k,68,3,'#15181a')
    }else{
     const paint=['#2f6fae','#2c7a63','#8a5a34'][(row+j*2)%3]
     rect(x,y,32,102,paint);rect(x+36,y,32,102,paint)
     for(let k=8;k<102;k+=9){rect(x+3,y+k,26,3,'#00000038');rect(x+39,y+k,26,3,'#00000038')}
    }
    rect(x-12,y+110,92,9,'#ffffff');rect(x-12,y+119,92,8,'#3b2a1a38')
   }
   return
  }
  if(lights){
   rect(0,0,w,h,'black')
   const wide=style===0?115:89,high=style===3?156:135
   for(let row=0;row<4;row++)for(let j=0;j<n;j++){
    const x=(j+.5)*w/n,top=row*256+56
    room(x-wide/2,top,wide,high,j+row*3)
    rect(x-2,top-6,5,high+6,'black');rect(x-wide/2,top+36,wide,4,'black')
    if(style===0||style===3||j===2)for(let k=-wide/2;k<wide/2;k+=10)rect(x+k,row*256+149,2.3,52,'#000000c0')
   }
   return
  }
  rect(0,0,w,h,stone)
  for(let i=0;i<145000;i++)rect(rand(0,w),rand(0,h),rand(1,2.3),rand(1,3.4),i%2?'#402b1412':'#ffffff29')
  const d=w/n
  for(let floor=0;floor<4;floor++){
   let y=floor*256
   rect(0,y,w,14,'#593d2720');rect(0,y,w,4,'#52321540')
   if(style===1||style===3)mosaic(c,y+222,16,1024)
   for(let j=0;j<n;j++){
    let x=j*d+d*.5,wide=style===0?115:89,lit=rand()<.09
    let l=x-wide*.5,high=style===3?156:135,top=y+56
    c.save()
    if(style===2||style===1){
      c.beginPath();c.arc(x,top+35,wide*.6,Math.PI,Math.PI*2)
      c.lineTo(x+wide*.6,top+high);c.lineTo(x-wide*.6,top+high);c.closePath()
      c.lineWidth=9;c.strokeStyle=frame;c.stroke()
      c.beginPath();c.arc(x,top+32,wide/2+9,Math.PI,Math.PI*2);c.lineTo(x+wide/2+9,top+high+6);c.lineTo(l-9,top+high+6)
      c.closePath();c.fillStyle='#fff9ed';c.fill();c.clip()
    }
    rect(l-6,top-9,wide+12,high+14,'#6a5746')
    let g=c.createLinearGradient(0,top,0,top+high)
    g.addColorStop(0,lit?'#ffecab':'#162933');g.addColorStop(.57,lit?'#f6bf6e':'#557180');g.addColorStop(1,'#253340')
    rect(l,top-5,wide,high+5,g)
    rect(l+4,top+5,wide*rand(.13,.54),high-6,'#f0e5d342')
    rect(l,top,wide,18,'#0e192b64')
    rect(x-2,top-6,5,high+6,stone);rect(l,top+36,wide,4,stone)
    if(rand()<.41){
      let drop=rand(2,high*.53)
      rect(l,top-6,wide,drop,'#e6ddc8')
      for(let i=0;i<drop;i+=5)rect(l,top-6+i,wide,1.5,'#9a9382')
    }
    c.restore()
    if(style===1||style===3){
     for(let s of [-1,1]){
      let u=x+s*(wide/2+22)-12
      rect(u,top-6,24,high+8,frame)
      for(let k=0;k<high;k+=6)rect(u+3,top+k,18,2,'#0a14224a')
     }
    }
    const balcony=style===0||style===3||j===2
    const b=balcony?d*.87:wide+25,k=x-b/2
    if(balcony){
      rect(k+6,y+205,b,29,'#50383232')
      for(let i=0;i<b;i+=10)rect(k+i,y+149,2.3,52,frame)
      rect(k,y+149,b,4,'#3b3937');rect(k,y+160,b,2,'#3b3937')
      if(rand()<.52){
        rect(k+15,y+181,30,19,'#996446')
        for(let i=0;i<18;i++)rect(k+rand(8,45),y+rand(159,182),rand(4,11),rand(4,13),pick(['#46613d','#324327','#62814a']))
      }
    }
    rect(k,y+206,b,12,'#34271f42');rect(k,y+198,b,11,'#fffae8')
   }
  }
 })
}
// Ground floors without shops: carved doors, garages and barred windows.
export function entrances(){
 return paint(2048,256,(c,w,h)=>{
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const arch=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,Math.PI,Math.PI*2);c.lineTo(x+w,y+h);c.closePath();c.fill()}
  rect(0,0,w,h,'#f6f1e6')
  for(let i=0;i<26000;i++)rect(rand(0,w),rand(0,h),2,2,i%2?'#402b1414':'#ffffff30')
  rect(0,226,w,30,'#b9a78c');rect(0,0,w,9,'#c4b59a')
  for(let i=0;i<8;i++){
   const x=i*256,kind=[0,2,1,0,2,1,0,2][i]
   if(kind===0){
    // Wooden door in a tiled arch.
    arch(x+58,26,140,230,'#1f6a5c');arch(x+70,40,116,216,'#efe4c6');arch(x+84,58,88,198,i%3?'#6d4226':'#1f4f86')
    rect(x+126,104,4,152,'#2a170d')
    for(let y=120;y<240;y+=22)for(const u of [96,108,142,154])rect(x+u,y,5,5,'#d9b25a')
    rect(x+114,178,8,8,'#e7c36a')
   }else if(kind===1){
    const paint=['#7c8288','#3f6b57','#8a4f3a'][i%3]
    rect(x+26,44,204,212,'#8f877a');rect(x+34,52,188,204,paint)
    for(let y=60;y<256;y+=13)rect(x+34,y,188,3,'#00000045')
   }else{
    for(const u of [34,146]){
     rect(x+u-6,58,88,122,'#a2967f');rect(x+u,64,76,110,'#22303a')
     for(let k=8;k<76;k+=14)rect(x+u+k,64,3,110,'#101315')
     rect(x+u,116,76,4,'#101315');rect(x+u-10,180,96,9,'#ffffff')
    }
   }
  }
 })
}
export function storefront(){
 return paint(2048,256,(c,w,h)=>{
   const labels=['CAFÉ  ATLAS','صيدلية','BOULANGERIE','مقهى الرباط','LIBRAIRIE','أقمشة','PÂTISSERIE','مطعم']
   for(let i=0;i<8;i++){
    c.save();c.translate(i*256,0)
    c.fillStyle='#dfd6c4';c.fillRect(0,0,256,256)
    const hue=['#244c43','#17725b','#873728','#2f5170','#813d2f','#704562','#995525','#194c58'][i]
    c.fillStyle=hue;c.fillRect(9,27,238,55)
    c.textAlign='center';c.fillStyle='#fff1cb';c.font=i%2?'bold 25px Tahoma':'bold 21px Arial';c.fillText(labels[i],128,52,214)
    c.font='bold 16px Tahoma'
    c.fillText(['مقهى الأطلس','PHARMACIE','مخبزة','CAFÉ RABAT','مكتبة','TISSUS','حلويات','RESTAURANT'][i],128,73,214)
    if(i===1){c.fillStyle='#aeffad';c.fillRect(18,46,22,7);c.fillRect(26,38,7,23)}
    let g=c.createLinearGradient(0,77,0,256)
    g.addColorStop(0,'#18242c');g.addColorStop(.44,'#475359');g.addColorStop(1,'#242726')
    c.fillStyle=g;c.fillRect(14,83,228,173)
    if(i%3===1){
     c.fillStyle='#ebd5a5';c.fillRect(9,84,238,5)
     c.fillStyle=hue;c.fillRect(9,89,238,15)
    }else for(let k=0;k<14;k++){c.fillStyle=k%2?hue:'#efdeb9';c.fillRect(9+17*k,82,17,23)}
    c.fillStyle='#fff8df'
    for(const x of [17,239]){c.beginPath();c.arc(x,34,2.1,0,Math.PI*2);c.fill()}
    c.fillStyle='#16141896';c.fillRect(14,105,228,24)
    mosaic(c,4,16,256)
    const cafe=i===0||i===3||i===7
    if(cafe){
     // Two arched glazed doors with brass frames and a marble kick plate.
     for(const x of [24,133]){
      c.beginPath();c.arc(x+49,166,49,Math.PI,2*Math.PI)
      c.lineTo(x+98,249);c.lineTo(x,249);c.closePath()
      c.fillStyle='#172328';c.fill()
      c.strokeStyle='#b78c53';c.lineWidth=5;c.stroke()
      c.fillStyle='#493323';c.fillRect(x,209,98,40)
      c.fillStyle='#b78c53';c.fillRect(x+47,118,4,132);c.fillRect(x,163,98,4)
      c.fillStyle='#ffffff20';c.fillRect(x+6,168,36,38)
     }
     c.fillStyle='#b49b76';c.fillRect(11,249,234,7)
    }else for(let row=0;row<3;row++){
     c.fillStyle='#907456';c.fillRect(18,164+row*28,216,4)
     for(let j=0;j<17;j++){
      c.fillStyle=['#b47c48','#ceaa72','#36595b','#c87849','#ded6a7'][(row*4+j+3*i)%5]
      const h=5+(j*31+i*13)%16;c.fillRect(22+j*12,164+row*28-h,9,h)
     }
    }
    for(let j=0;j<4;j++){
     const x=40+j*58
     let warm=c.createRadialGradient(x,132,0,x,132,46)
     warm.addColorStop(0,'#ffcd7aaa');warm.addColorStop(1,'#ffaa3300')
     c.fillStyle=warm;c.fillRect(x-46,107,92,90)
     c.fillStyle='#fff2ba';c.fillRect(x-8,126,16,4)
    }
    if(!cafe){
     c.fillStyle='#182d39a9';c.fillRect(72,117,53,139)
     c.fillStyle='#fde0a5';c.fillRect(113,173,3,27)
     for(let j=0;j<5;j++){c.fillStyle='#222526';c.fillRect(14+j*56,105,5,151)}
    }
    if(i===1){
     c.fillStyle='#ebfff0';c.fillRect(148,140,64,64)
     c.fillStyle='#0d915b';c.fillRect(170,145,20,54);c.fillRect(153,162,54,20)
    }
    c.restore()
   }
 })
}
// Interpolate a wrapping grid at several scales. Broad differences in the
// aggregate stay visible even when the fine grain is lost to mipmapping.
function weathering(w,h){
 const field=new Float32Array(w*h)
 for(const [step,amount] of [[128,10],[32,7],[8,6],[2,9]]){
  const cols=w/step,rows=h/step
  const noise=Float32Array.from({length:cols*rows},()=>rand(-amount,amount))
  for(let y=0;y<h;y++){
   const j=Math.floor(y/step),next=(j+1)%rows,t=y%step/step
   const sample=x=>noise[j*cols+x]*(1-t)+noise[next*cols+x]*t
   let a=sample(0)
   for(let x=0;x<cols;x++){
    const b=sample((x+1)%cols),slope=(b-a)/step,i=y*w+x*step
    for(let k=0;k<step;k++)field[i+k]+=a+k*slope
    a=b
   }
  }
 }
 return field
}
export const roadRepeat=30
export function streetSurface(kind){
 return paint(768,1536,(c,w,h)=>{
  const im=c.createImageData(w,h),pixels=im.data,field=weathering(w,h)
  const lanes=[2,2,4][kind],metres=[6.8,10.5,13.6][kind],scale=w/metres
  const wear=new Float32Array(w),dust=new Float32Array(w)
  const lines=new Uint8Array(w)
  for(let x=0;x<w;x++){
   const edge=Math.min(x,w-x)/scale,lane=Math.abs(x/w*lanes%1-.5)*metres/lanes
   const track=(lane-.79)/.32
   wear[x]=rand(-2,2)-14*Math.exp(-track*track)
   dust[x]=Math.max(0,1-edge/.48)
   if(!kind)continue
   if(Math.abs(edge-.28)<.065||kind===2&&Math.abs(x-w/2)<.075*scale)lines[x]=1
   else if(metres/lanes*.5-lane<.068&&edge>1)lines[x]=2
  }
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   const fleck=rand(-1,1),grit=field[i]+fleck*24,shoulder=dust[x]
   let v=82-kind*3+wear[x]+grit+shoulder*(21+grit*.5)
   // Chipped paint with asphalt showing through, three dashes per repeat.
   const stripe=lines[x]
   if(stripe&&(stripe===1||y%(h/3)<h*.12)){
    const coverage=Math.max(0,Math.min(.95,.82+grit*.011))
    v+=(228-v)*coverage
   }
   const k=i*4
   pixels[k]=v+shoulder*9;pixels[k+1]=v+1;pixels[k+2]=v+3-shoulder*12-(stripe&&v>145?18:0);pixels[k+3]=255
  }
  c.putImageData(im,0,0)
  // Saw cuts and tar around small utility repairs, away from lane markings.
  for(let j=0;j<3;j++){
   const x=(j%lanes+.5)*w/lanes+rand(-.38,.38)*scale,y=(j+rand(.16,.65))*h/3
   const a=rand(.36,.91)*scale,b=rand(.75,2.9)*h/roadRepeat
   c.beginPath();c.moveTo(x-a,y);c.lineTo(x+a,y+3);c.lineTo(x+a-3,y+b);c.lineTo(x-a+2,y+b+1);c.closePath()
   c.fillStyle=j===1?'#bca88a25':'#10151d52';c.fill()
   c.strokeStyle='#18171488';c.lineWidth=2;c.stroke()
  }
  c.lineJoin='round'
  for(let j=0;j<32;j++){
   let x=rand(30,w-30),y=rand(80,h-170),drift=rand(-8,8)
   c.beginPath();c.moveTo(x,y)
   for(let k=0;k<15;k++){
    x+=drift+rand(-6,6);y+=rand(1,10);c.lineTo(x,y)
    if(k===7){c.lineTo(x-drift*2-7,y+8);c.lineTo(x-drift*4-10,y+24);c.moveTo(x,y)}
   }
   c.strokeStyle='#291e1838';c.lineWidth=4;c.stroke()
   c.strokeStyle='#17181999';c.lineWidth=rand(.8,2.3);c.stroke()
  }
 })
}
export function paving(){
 return paint(512,512,(c,w,h)=>{
  const im=c.createImageData(w,h),field=weathering(w,h)
  // Staggered concrete pavers with a double terracotta border at the kerb.
  const tones=Array.from({length:128},()=>rand(-12,12))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,col=x>>5,row=y+32*(col%2),red=col===2||col===4
   const joint=x%32<2||row%64<2,lip=x%32===2||row%64===2
   const v=field[i]+tones[col*8+(row>>6)%8]+rand(-9,9)+(joint?-51:lip?22:0)
   im.data[i*4]=(red?172:202)+v;im.data[i*4+1]=(red?98:189)+v
   im.data[i*4+2]=(red?74:167)+v;im.data[i*4+3]=255
  }
  c.putImageData(im,0,0)
 })
}
export function masonry(){
 return paint(512,512,(c,w,h)=>{
  c.fillStyle='#bb7751';c.fillRect(0,0,w,h)
  for(let j=0;j<16;j++)for(let k=0;k<9;k++){
    c.fillStyle='rgba(255,217,160,'+rand(.13,.32)+')'
    c.fillRect(k*64-(j%2)*32,j*32,63,31)
  }
  for(let i=0;i<55000;i++){c.fillStyle=i%2?'#6e30142c':'#ffe2ac42';c.fillRect(rand(0,w),rand(0,h),2,2)}
 })
}
