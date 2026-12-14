import {paint} from './art.js'
import {rand,pick} from './island.js'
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
  let stone=style===2?'#e9ba88':'#f8f1df',frame=style===1?'#295f75':style===3?'#3b5b50':'#625549'
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  if(lights){
   rect(0,0,w,h,'black')
   const n=style===3?6:5
   for(let row=0;row<4;row++)for(let j=0;j<n;j++){
    if((row*7+j*13+style*2)%11>4)continue
    const x=(j+.5)*w/n,y=row*256+82
    for(let side of [-1,1])rect(x+side*18-14,y,28,91,row%2?'#ffbe72':'#ffe2a5')
    rect(x-33,y+9,66,4,'black')
    for(let k=-28;k<=28;k+=9)rect(x+k,y+68,2,23,'#341e19')
   }
   return
  }
  rect(0,0,w,h,stone)
  for(let i=0;i<145000;i++)rect(rand(0,w),rand(0,h),rand(1,2.3),rand(1,3.4),i%2?'#402b1412':'#ffffff29')
  const n=style===3?6:5,d=w/n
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
export function storefront(){
 return paint(2048,256,(c,w,h)=>{
   const labels=['CAFÉ  ATLAS','صيدلية','BOULANGERIE','مقهى الرباط','LIBRAIRIE','أقمشة','PÂTISSERIE','مطعم']
   for(let i=0;i<8;i++){
    c.save();c.translate(i*256,0)
    c.fillStyle='#dfd6c4';c.fillRect(0,0,256,256)
    const hue=['#244c43','#277465','#84382d','#2f5170'][i%4]
    c.fillStyle=hue;c.fillRect(9,27,238,55)
    c.textAlign='center';c.fillStyle='#fff1cb';c.font=i%2?'bold 34px Tahoma':'bold 24px Arial';c.fillText(labels[i],128,64,221)
    let g=c.createLinearGradient(0,77,0,256)
    g.addColorStop(0,'#18242c');g.addColorStop(.44,'#475359');g.addColorStop(1,'#242726')
    c.fillStyle=g;c.fillRect(14,83,228,173)
    for(let k=0;k<14;k++){c.fillStyle=k%2?hue:'#efdeb9';c.fillRect(9+17*k,82,17,23)}
    c.fillStyle='#16141896';c.fillRect(14,105,228,24)
    mosaic(c,4,16,256)
    for(let row=0;row<3;row++){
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
    c.fillStyle='#182d39a9';c.fillRect(72,117,53,139)
    c.fillStyle='#fde0a5';c.fillRect(113,173,3,27)
    for(let j=0;j<5;j++){c.fillStyle='#222526';c.fillRect(14+j*56,105,5,151)}
    c.restore()
   }
 })
}
export function streetSurface(kind){
 return paint(768,1024,(c,w,h)=>{
  const im=c.createImageData(w,h)
  const lanes=kind===2?4:kind===1?2:1
  for(let x=0;x<w;x++){
   let t=x/w,rut=Math.pow(Math.sin(t*lanes*Math.PI*2),6)
   let grain=rand(-2,2)-rut*10+Math.max(0,.067-Math.min(t,1-t))*230+2*Math.sin(18*t)
   for(let y=0;y<h;y++){
    const i=4*(y*w+x),v=75+grain+rand(-23,22)+Math.sin(y*.041+x*.05)*2+Math.sin(x*.067-y*.01)*1.5
    im.data[i]=v;im.data[i+1]=v+1;im.data[i+2]=v+3;im.data[i+3]=255
   }
  }
  c.putImageData(im,0,0)
  for(let i=0;i<30;i++){
   c.beginPath();let x=rand(0,w),y=rand(0,h);c.moveTo(x,y)
   for(let j=0;j<8;j++)c.lineTo(x+=rand(-7,13),y+=rand(1,13))
   c.strokeStyle='#1c1a172f';c.lineWidth=rand(.6,2);c.stroke()
  }
  if(kind>0){
   c.fillStyle='#e3decbbb'
   for(let x of [12,w-19])c.fillRect(x,0,7,h)
   for(let j=1;j<lanes;j++)c.fillRect(w*j/lanes-4,0,8,kind===2&&j===2?h:h*.41)
     for(let j=0;j<5300;j++){
      c.fillStyle=j%2?'#2c272932':'#756d6b59';c.fillRect(rand(0,w),rand(0,h),rand(.5,4),rand(.5,4))
     }
  }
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
