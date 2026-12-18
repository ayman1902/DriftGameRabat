import {Matrix4,Vector3} from 'three'

// An on-demand depth buffer for browsers without WebGL2. Use the actual
// garage meshes and camera so the same controls work on either renderer.
export function softwareGarage(canvas,body){
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('2D canvas unavailable')
 const projected=new Vector3(),transform=new Matrix4(),view=new Matrix4()
 const textures=new WeakMap()
 let pixels,depth
 function texture(map){
  const img=map?.image
  if(!img?.getContext)return null
  if(!textures.has(img))textures.set(img,img.getContext('2d').getImageData(0,0,img.width,img.height))
  return textures.get(img)
 }
 return (cam,w,h)=>{
  const scale=Math.min(devicePixelRatio,1.5,1200/w,800/h)
  w=Math.round(w*scale);h=Math.round(h*scale)
  if(!pixels||canvas.width!==w||canvas.height!==h){
   canvas.width=w;canvas.height=h
   pixels=ctx.createImageData(w,h);depth=new Float32Array(w*h)
  }
  const rgba=pixels.data
  rgba.fill(0);depth.fill(Infinity)
  cam.updateMatrixWorld();body.updateWorldMatrix(true,true)
  view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  body.traverseVisible(mesh=>{
   if(!mesh.isMesh||!mesh.material.color||mesh.material.opacity<.3)return
   const {geometry:g,material:m}=mesh,{position,uv,color}=g.attributes
   if(!position)return
   const tex=uv&&texture(m.map),base=m.color.clone().convertLinearToSRGB()
   const points=new Float32Array(position.count*3)
   transform.multiplyMatrices(view,mesh.matrixWorld)
   for(let i=0;i<position.count;i++){
    projected.fromBufferAttribute(position,i).applyMatrix4(transform)
    points[3*i]=(1+projected.x)*w*.5
    points[3*i+1]=(1-projected.y)*h*.5
    points[3*i+2]=projected.z
   }
   const idx=g.index?.array,count=idx?.length||position.count
   const a=new Vector3(),b=new Vector3(),c=new Vector3()
   for(let j=0;j<count;j+=3){
    const i0=idx?idx[j]:j,i1=idx?idx[j+1]:j+1,i2=idx?idx[j+2]:j+2
    const x=points[3*i0],y=points[3*i0+1],z=points[3*i0+2]
    const bx=points[3*i1],by=points[3*i1+1],cx=points[3*i2],cy=points[3*i2+1]
    const u=bx-x,v=by-y,s=cx-x,t=cy-y,det=u*t-s*v
    if(Math.abs(det)<.015)continue
    const left=Math.max(0,Math.floor(Math.min(x,bx,cx))),right=Math.min(w-1,Math.ceil(Math.max(x,bx,cx)))
    const top=Math.max(0,Math.floor(Math.min(y,by,cy))),bottom=Math.min(h-1,Math.ceil(Math.max(y,by,cy)))
    const dz1=points[3*i1+2]-z,dz2=points[3*i2+2]-z
    a.fromBufferAttribute(position,i0)
    b.fromBufferAttribute(position,i1).sub(a)
    c.fromBufferAttribute(position,i2).sub(a)
    const n=b.cross(c).transformDirection(mesh.matrixWorld)
    if(det>0)n.negate()
    const key=Math.max(0,n.x*.43+n.y*.81-n.z*.38)
    const rim=Math.max(0,-n.x*.57+n.y*.45+n.z*.68)
    const light=m.isMeshBasicMaterial?1:.53+.56*key+.43*rim+.12*n.y
    const shine=m.envMap?m.reflectivity*210*(Math.pow(rim,7)+Math.pow(key,9)+.45*Math.exp(-40*(n.y-.33)**2)):0
    const R=base.r*light*(color?Math.sqrt(color.getX(i0)):1)
    const G=base.g*light*(color?Math.sqrt(color.getY(i0)):1)
    const B=base.b*light*(color?Math.sqrt(color.getZ(i0)):1)
    for(let py=top;py<=bottom;py++)for(let px=left;px<=right;px++){
     const l=((px-x)*t-(py-y)*s)/det,k=((py-y)*u-(px-x)*v)/det
     if(l<0||k<0||l+k>1)continue
     const d=z+l*dz1+k*dz2,p=py*w+px
     if(d>=depth[p])continue
     let r=255,green=255,blue=255
     if(tex){
      const tx=uv.getX(i0)*(1-l-k)+uv.getX(i1)*l+uv.getX(i2)*k
      const ty=uv.getY(i0)*(1-l-k)+uv.getY(i1)*l+uv.getY(i2)*k
      const i=4*(Math.floor((tx-Math.floor(tx))*tex.width)+Math.floor((Math.ceil(ty)-ty)*tex.height)*tex.width)
      if(tex.data[i+3]<100)continue
      r=tex.data[i];green=tex.data[i+1];blue=tex.data[i+2]
     }
     depth[p]=d;rgba[p*4]=r*R+shine;rgba[p*4+1]=green*G+shine;rgba[p*4+2]=blue*B+shine;rgba[p*4+3]=255
    }
   }
  })
  ctx.putImageData(pixels,0,0)
  ctx.globalCompositeOperation='destination-over'
  ctx.save();ctx.translate(w*.5,h*.72);ctx.scale(w*.4,h*.13)
  const shade=ctx.createRadialGradient(0,0,0,0,0,1)
  shade.addColorStop(0,'#080912c9');shade.addColorStop(1,'#08091200')
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
  ctx.globalCompositeOperation='source-over'
 }
}
