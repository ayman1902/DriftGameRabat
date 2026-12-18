import * as T from 'three'
import {paint} from './art.js'

// Each station describes a transverse section of the body. Share normals
// along a panel, with sharp seams at the ends of the loft.
export function skin(part,mat,rows,cap=false){
 const n=rows[0].length,verts=[],index=[]
 for(const [j,row] of rows.entries()){
  for(const [i,point] of row.entries()){
   verts.push(...point)
   if(j&&i){
    const k=j*n+i
    index.push(k-n-1,k-1,k,k-n-1,k,k-n)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setIndex(index);g.computeVertexNormals();part(mat,g)
 if(!cap)return
 for(const row of [rows[0],rows.at(-1)]){
  const pts=[],z=row[0][2]
  for(let k=0;k<row.length;k++)pts.push(0,.47,z,...row[k],...row[(k+1)%row.length])
  const end=new T.BufferGeometry()
  end.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  end.computeVertexNormals();part(mat,end)
 }
}
export function line(part,m,pts,r=.01){
 const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
 part(m,new T.TubeGeometry(path,pts.length*3,r,7,false))
}
export function badge(root,label,y,z,w,h){
 const map=paint(512,64,(c,a,b)=>{
  c.fillStyle='#e6ecf3';c.textAlign='center';c.font='bold italic 50px Arial'
  c.fillText(label,a/2,51,494)
 })
 const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 sign.position.set(0,y,z);root.add(sign)
}
const profiles=[
 // nose, windshield base, roof start, roof end, rear window base, tail
 [-2.34,-1.16,-.27,.45,1.59,2.29,1.29,.995],
 [-2.21,-1.02,-.31,.64,1.36,2.23,1.385,.952],
 [-2.47,-.83,-.15,.66,1.73,2.41,1.399,1.025],
 // Chergui D1: long nose, low roof, short overhangs, very wide.
 [-2.27,-.93,-.14,.6,1.42,2.19,1.245,1.04],
 [-2.34,-1.09,-.34,.78,1.58,2.34,1.46,.951],
 [-2.48,-1.2,-.4,1.62,2.15,2.48,1.49,.992],
 [-2.53,-.96,-.16,.91,1.81,2.52,1.43,1.04],
 [-2.23,-1.04,-.34,.83,1.57,2.2,1.36,.948]
]
export function body(kit,materials,id,lamps){
 const {part,box,ball,cyl,wheel,root}=kit
 const {gloss,chrome,ice,carbon,tail,sprite,plate}=materials
 const [front,base,roofStart,roofEnd,back,end,height,width]=profiles[id]
 const sport=id===0,drift=id===1||id===7,v8=id===2||id===6,d1=id===3
 const body=gloss([0xd71923,0x1257ba,0xff8014,0x5a22c9,0x186249,0x596677,0xa22521,0xe9e6dd][id],sport?.20:.16)
 const rim=d1?gloss(0xd4a843,.5):gloss(0xb0b5c6,.5)
 root.userData.paint=body;root.userData.rim=rim
 body.flatShading=false;body.shininess=125;body.specular.set(0xffebdc)
 const window=gloss(0x061424,.42)
 window.flatShading=false;window.shininess=110
 root.userData.tint=window
 if(id>=4){
  for(const side of [-1,1]){
   if(id!==6){
    box(body,side*width*.807,1.16,.19,.072,.46,.085,0,0,side*.21)
    box(chrome,side*width,.79,.88,.035,.038,.184)
   }
   if(id===5)box(chrome,side*.61,height+.022,.65,.04,.04,1.78)
   if(id===4||id===7){
    box(carbon,side*.24,.55,front-.056,.424,.29,.046)
    for(let j=0;j<6;j++)box(chrome,side*(.065+j*.068),.55,front-.084,.012,.26,.014)
   }
   if(id===6)box(carbon,side*.29,.872,-1.47,.25,.075,.51,-.07)
  }
 }
 function lamp(x,y,z,w,h,kind){
  const light=new T.Mesh(new T.BoxGeometry(w,h,.014),new T.MeshBasicMaterial({color:kind==='reverse'?0xf9fdff:0xff1834}))
  light.position.set(x,y,z);light.visible=false
  root.add(light);root.userData.lampState.push({light,kind})
 }
 const radius=drift?.357:d1?.368:.38
 const axle=drift?1.345:v8?1.52:d1?1.4:1.46
 const bell=(x,w)=>Math.exp(-((x/w)**2))
 const profile=z=>{
  const a=Math.abs(z)-axle,flare=bell(a,.49)
  const nose=bell(z-front,.58),tail=bell(z-end,.28)
  const w=width+(d1?.14:.061)*flare-.121*nose-.079*tail
  const belt=(sport?.826:drift?.875:d1?.8:.938)+.067*flare-(sport?.217:.112)*nose+.023*z
  const inner=radius+.051
  const sill=Math.abs(a)<inner?radius+Math.sqrt(Math.max(0,inner*inner-a*a)):.15
  return {w,belt,sill}
 }
 lamp(0,profile(end).belt+.032,end+.035,.61,.025,'brake')
 const rows=[]
 for(let j=0;j<=142;j++){
  const z=front+(end-front)*j/142,{w,belt,sill}=profile(z)
  const hip=Math.max(belt,sill+.049)
  const side=[[.933,sill],[.978,sill+.02],[.996,sill+.13*(hip-sill)],[1,sill+.57*(hip-sill)],
    [1.008,sill+.78*(hip-sill)],[.997,sill+.89*(hip-sill)],[.96,hip-.018],[.921,hip],[.84,hip+.012],[.76,belt],[.58,belt-.008],[.32,belt+.004]]
  rows.push([...side.map(([x,y])=>[-x*w,y,z]),[0,belt+.012,z],...side.reverse().map(([x,y])=>[x*w,y,z])])
 }
 skin(part,body,rows,true)
 box(carbon,0,.17,0,1.67,.1,end-front-.13)
 const sections=[[base,.835,profile(base).belt+.03],[base+.125,.828,.955],[roofStart,.735,height-.065],[roofStart+.16,.71,height],
  [roofEnd-.13,.712,height],[roofEnd,.74,height-.038],[back-.14,.814,profile(back).belt+.12],[back,.83,profile(back).belt+.012]]
 const canopy=sections.map(([z,w,y])=>{
  const low=profile(z).belt-.055
  const edge=[[.87,low],[.858,low+(y-low)*.29],[w+.036,y-.094],[w,y-.04],[w*.92,y-.014],[w*.69,y+.004]]
  return [...edge.map(([x,h])=>[-x*width,h,z]),[0,y+.024,z],...edge.reverse().map(([x,h])=>[x*width,h,z])]
 })
 skin(part,window,canopy)
 const roof=canopy.slice(2,6).map(row=>row.slice(3,-3).map(([x,y,z])=>[x,y+.012,z]))
 skin(part,v8||d1?carbon:body,roof)
 for(const s of [-1,1]){
  const trim=sections.map(([z,w,y])=>[s*w*width,y-.032,z])
  line(part,body,trim,sport?.036:.046)
  line(part,body,trim.slice(5),drift?.066:.087)
  line(part,carbon,[[s*.734*width,height-.09,roofEnd-.09],[s*.872*width,profile(roofEnd).belt+.012,roofEnd+.045]],.037)
  const mx=s*width
  box(carbon,mx*.92,.93,base+.27,.21,.038,.092)
  ball(body,mx*1.06,.968,base+.28,.141,.061,.094)
  box(chrome,mx*1.075,.969,base+.353,.155,.074,.012)
  box(carbon,mx,.17,0,.104,.075,2.11)
  // Split shoulder crease, black window surround and inset mirror indicator.
  const belt=[]
  for(let j=0;j<=18;j++){
   const z=front+.25+(end-front-.5)*j/18
   belt.push([s*profile(z).w*1.002,profile(z).belt-.096,z])
  }
  line(part,body,belt,.014)
  line(part,chrome,sections.slice(1,-1).map(([z])=>[s*.868*width,profile(z).belt+.012,z]),.009)
  box(ice,mx*1.087,.965,base+.198,.136,.016,.025)
  const pz=roofEnd+.12
  box(chrome,s*profile(pz).w*1.008,profile(pz).belt-.154,pz,.024,.026,.157)
  line(part,carbon,[pz+.14,pz+.112,pz+.053,pz-.029].map((z,j)=>[s*profile(z).w*1.007,profile(z).belt-.06-j*.174,z]),.006)
  for(const z of [-axle,axle]){
   wheel(s*(width-.07+(z>0?.025:0)+(d1?.07:0)),radius,z,radius,d1?.33:.295,s,false,rim)
   cyl(carbon,s*(width-.1),radius,z,radius+.032,.248,0,0,Math.PI/2)
   const points=[]
   for(let k=0;k<=20;k++){
    const a=k*Math.PI/20,z1=z+(radius+.054)*Math.cos(a)
    points.push([s*profile(z1).w*.992,radius+(radius+.054)*Math.sin(a),z1])
   }
   line(part,drift||d1?carbon:body,points,drift?.027:d1?.042:.016)
  }
  // Projector recess and stepped running light.
  box(carbon,s*.618,sport?.542:.669,front-.008,.535,.135,.035)
  for(const u of [.502,.675]){
   cyl(chrome,s*u,sport?.55:.674,front-.037,.055,.038,Math.PI/2)
   cyl(ice,s*u,sport?.55:.674,front-.06,.037,.014,Math.PI/2)
  }
  for(let j=0;j<4;j++)box(chrome,s*.62,.32+j*.04,front-.052,.368,.008,.026)
  box(carbon,s*.617,.413,front+.009,.439,.196,.099)
  box(ice,s*.609,sport?.532:.674,front-.017,.449,.046,.044)
  box(ice,s*.791,sport?.508:.625,front-.017,.033,.085,.044)
  lamp(s*.465,.539,end+.038,.154,.032,'reverse')
  box(carbon,s*.465,.539,end+.023,.177,.058,.023)
  const inset=s*(width-.043)
  // Deep rocker sculpting and front brake cooling ducts.
  line(part,body,[[inset,.247,-.97],[inset+.022*s,.231,-.43],[inset+.026*s,.241,.49],[inset+.055*s,.413,.93]],.028)
  for(let i=0;i<3;i++)box(carbon,s*(width+.006),.38+i*.046,-.835,.024,.018,.245,-.22)
  const exhaustX=drift?.663:.738
  if(!drift||s<0)for(const off of drift?[0]:[-.083,.083]){
   const r=drift?.108:.074,x=s*exhaustX+off
   ;(root.userData.pipes??=[]).push([x,.292,end+.17])
   cyl(chrome,x,.292,end+.067,r,.151,Math.PI/2)
   cyl(carbon,x,.292,end+.147,r*.8,.014,Math.PI/2)
  }
  if(sport){
   line(part,tail,[[0,.742,end+.061],[s*.45,.742,end+.061],[s*.803,.742,end+.061],[s*.847,.702,end+.062],[s*.81,.653,end+.062],[s*.495,.656,end+.062]],.017)
   for(let j=0;j<8;j++)box(tail,s*(.519+j*.038),.684,end+.062,.019,.023,.01,0,0,-s*.38)
  }else if(drift){
   for(const x of [.505,.758]){
    cyl(carbon,s*x,.713,end+.04,.128,.064,Math.PI/2)
    part(tail,new T.TorusGeometry(.089,.025,10,40),s*x,.713,end+.079)
    cyl(tail,s*x,.713,end+.075,.049,.011,Math.PI/2)
   }
  }else if(d1){
   line(part,tail,[[s*.2,.69,end+.065],[s*.62,.69,end+.065],[s*.9,.755,end+.06]],.026)
  }else for(let j=0;j<3;j++){
   const x=s*(.515+j*.143)
   box(tail,x,.733,end+.066,.082,.197,.033,0,0,-s*.25)
   box(ice,x,.735,end+.085,.012,.126,.004,0,0,-s*.25)
  }
  box(carbon,s*.616,.266,end+.05,.55,.045,.15)
  for(let j=1;j<=4;j++)box(carbon,s*j*.105,.236,end+.06,.024,.19,.35,-.11)
  box(tail,s*.24,.729,end+.078,.445,.018,.022)
  lamps.push(sprite(root,s*.684,.71,end+.148,1.07,.422,0xff1831))
  for(let i=0;i<5;i++)box(carbon,s*.696,.479-i*.027,end+.019,.33,.014,.045)
  box(tail,s*.76,.514,end+.038,.205,.021,.014)
  if(drift){
   box(carbon,s*.645,1.026,end-.16,.046,.334,.182,.27)
   box(body,s*1.042,1.199,end-.107,.026,.149,.353,-.19)
  }
  if(d1){
   // Tall GT wing, front canards and door numbers on a stripe.
   box(carbon,s*.52,1.1,end-.19,.045,.44,.13,.22)
   box(body,s*1.02,1.33,end-.12,.03,.21,.4)
   box(carbon,s*.93,.36,front+.14,.27,.022,.22,0,0,s*.22)
   line(part,ice,[-.9,-.45,0,.45,.82].map(z=>[s*profile(z).w*1.012,.52+z*.05,z]),.03)
   line(part,tail,[-.75,-.3,.15,.6,.95].map(z=>[s*profile(z).w*1.012,.43+z*.05,z]),.018)
  }
 }
 box(carbon,0,.731,end+.011,(width-.085)*2,.254,.076)
 box(carbon,0,.233,end-.018,1.867,.169,.177)
 for(let i=-3;i<=3;i++)box(carbon,i*.136,.188,end+.066,.025,.145,.155)
 box(carbon,0,.446,end+.018,.58,.208,.047)
 const sign=new T.Mesh(new T.PlaneGeometry(.466,.171),plate)
 sign.position.set(0,.446,end+.044);root.add(sign)
 badge(root,['V E L O C E','A Z U R','A T L A S','C H E R G U I','K A S B A H','A G D A L','D U N E','R I F'][id],sport?.683:.73,end+.077,.526,.066)
 box(carbon,0,.301,front+.014,.859,.214,.098)
 for(let i=0;i<5;i++)box(chrome,0,.229+i*.033,front-.043,.682,.007,.009)
 box(carbon,0,.154,front+.034,1.867,.068,.213)
 for(let j=0;j<9;j++){
  const t=(j+1)/10,y=height-.05+(profile(back).belt-height+.10)*t
  const z=roofEnd+.02+(back-roofEnd)*t
  box(carbon,0,y,z,1.18,.005,.008)
 }
 if(drift)box(carbon,0,1.186,end-.101,2.105,.044,.278,-.104)
 else if(d1){
  box(carbon,0,1.33,end-.12,2.04,.035,.34,-.12)
  box(carbon,0,.12,front+.02,2.02,.035,.34)
 }else{
  box(carbon,0,profile(end).belt+.047,end-.034,1.804,.05,.149,-.129)
  if(sport)for(let i=0;i<4;i++)box(carbon,0,1.216-.064*i,.812+.15*i,1.241,.021,.082,.21)
  if(v8)for(const s of [-1,1]){
   for(let i=0;i<7;i++)box(carbon,s*.394,1.016-i*.006,-1.26-i*.056,.23,.032,.033,.07)
   box(carbon,s*.21,.486,end+.002,.22,.284,.015)
  }
 }
}
