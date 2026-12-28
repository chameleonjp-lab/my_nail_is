import {studioAxis,studioLight} from './reflection.js'
import * as T from 'three';
// Orthographic rasterizer for browsers without WebGL2. Consumes the same glTF skin, pose, lacquer textures and tool geometry.
export function makeRenderer(){
 const c=document.createElement('canvas');
 const gl=c.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
 if(gl)return new T.WebGLRenderer({canvas:c,context:gl,alpha:true,antialias:true});
 return softwareRenderer()
}
const rank=o=>o.material.transparent||o.material.userData.lens?1+o.renderOrder:0
export function softwareRenderer(capture=false){
 let el=document.createElement('canvas'),ctx=el.getContext('2d'),W,H,frame,depth;
 let key="",staticPixels,staticZ;const textures=new WeakMap(),mapped=new WeakMap();
 // Snapshot only the area behind a nail. Sampling the destination directly
 // would pull the previous triangle's tint into the next one.
 let behind=new Uint8ClampedArray(),left,top,right,bottom,stride
 function snapshot(x0,y0,x1,y1,range){
   const pad=Math.ceil(range)+1
   left=Math.max(0,Math.floor(x0)-pad);top=Math.max(0,Math.floor(y0)-pad)
   right=Math.min(W-1,Math.ceil(x1)+pad);bottom=Math.min(H-1,Math.ceil(y1)+pad)
   if(right<left||bottom<top)return
   stride=(right-left+1)*4
   const length=stride*(bottom-top+1)
   if(behind.length<length)behind=new Uint8ClampedArray(length)
   for(let y=top,j=0;y<=bottom;y++,j+=stride){
     const start=(y*W+left)*4
     behind.set(frame.data.subarray(start,start+stride),j)
   }
 }
 // Bilinear refraction, leaving alpha intact. Never import colour from
 // objects in front of the nail or from empty parts of a transparent plate.
 function refract(buf,off,x,y,z){
   if(!buf[off+3]||x<left||x>right||y<top||y>bottom)return
   const x0=Math.floor(x),y0=Math.floor(y),dx=x-x0,dy=y-y0
   const r=buf[off],g=buf[off+1],b=buf[off+2]
   let rr=r,gg=g,bb=b
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
     const weight=(i?dx:1-dx)*(j?dy:1-dy)
     if(!weight||depth[(y0+j)*W+x0+i]>=z)continue
     const p=(y0+j-top)*stride+(x0+i-left)*4
     const w=weight*behind[p+3]/255
     rr+=(behind[p]-r)*w;gg+=(behind[p+1]-g)*w;bb+=(behind[p+2]-b)*w
   }
   buf[off]=rr;buf[off+1]=gg;buf[off+2]=bb
 }
 function texel(m){
    if(!m)return null;
    let c=textures.get(m);
    if(c&&c.version===m.version)return c;
    let img=m.image;if(!img||!img.width)return null;
    if(!c){let a=document.createElement('canvas');a.width=img.width;a.height=img.height;
      c={w:a.width,h:a.height,context:a.getContext('2d',{willReadFrequently:true})};textures.set(m,c)
      const clear=()=>{a.width=0;c.px=null;textures.delete(m);m.removeEventListener('dispose',clear)}
      if(!capture)m.addEventListener('dispose',clear)}
    c.context.clearRect(0,0,c.w,c.h);c.context.drawImage(img,0,0);c.px=c.context.getImageData(0,0,c.w,c.h).data;c.version=m.version;return c;
 }
 const pos=new T.Vector3(),norm=new T.Vector3(),nmat=new T.Matrix3(),bm=new T.Matrix4();
 function draw(mesh,scale,camera){
    let geom=mesh.geometry,at=geom.attributes,N=at.position.count,faces=geom.index?.array;
    let skin=mesh.isSkinnedMesh,mat=mesh.material,wire=mesh.children.some(a=>a.userData.w&&a.visible);
    let rgb=mat.color.clone().convertLinearToSRGB(),vertices=mapped.get(geom),gloss=mat.roughness<.48,thin=mat.transparent,film=mesh.userData.film==='clear';
    // The WebGL material uses physical transmission. Reuse the refracted
    // gel pass for a rounded drop when no graphics context is available.
    const lens=mat.userData.lens
    if(lens)thin=true
    const lacquer=lens?mat.specularIntensity||.001:mat.userData.lacquer,[cs,sn]=studioAxis.value
    const field=mat.userData.studio?.image,contact=mat.userData.contact,shine=mat.userData.facet??1;
    const mask=contact&&mat.map.image,tex=mask?{w:mask.width,h:mask.height,px:mask.data}:texel(mat.map)
    const gel=lens?{ior:mat.ior,thickness:mat.thickness*mesh.matrixWorld.getMaxScaleOnAxis()}:thin&&lacquer&&mat.userData.gel
    const depthMap=gel&&at.gelDepth,eta=gel?.ior>1?1/gel.ior:1
    const relief=lacquer&&mat.normalMap?.image,detail=!!relief?.data
    const unlit=mat.isMeshBasicMaterial&&!contact
    let minX=W,minY=H,maxX=-1,maxY=-1,travel=0
    if(!vertices){vertices=new Float32Array(N*9);mapped.set(geom,vertices)}
    if(skin)mesh.skeleton.update();
    nmat.getNormalMatrix(mesh.matrixWorld);
    for(let i=0,j=0;i<N;i++,j+=9){
      pos.fromBufferAttribute(at.position,i);norm.fromBufferAttribute(at.normal,i);
      if(skin){
        mesh.applyBoneTransform(i,pos);
        bm.fromArray(mesh.skeleton.boneMatrices,at.skinIndex.getX(i)*16);
        norm.transformDirection(bm);
      }
      pos.applyMatrix4(mesh.matrixWorld);norm.applyNormalMatrix(nmat);
      vertices[j]=W*.5+(pos.x-camera.position.x)*scale;vertices[j+1]=H*.5-(pos.y-camera.position.y)*scale;vertices[j+2]=pos.z;
      if(field){
        vertices[j+3]=cs*norm.x+sn*norm.y;vertices[j+4]=cs*norm.y-sn*norm.x;vertices[j+8]=norm.z
        continue
      }
      if(contact){
        vertices[j+5]=at.uv.getX(i)*(tex.w-1);vertices[j+6]=at.uv.getY(i)*(tex.h-1)
        continue
      }
      let light=.735+.29*Math.max(-.26,-.47*norm.x+.5*norm.y+.72*norm.z)+.07*Math.max(0,norm.x)+.032*norm.z;
      vertices[j+3]=light;
      vertices[j+4]=Math.pow(Math.max(0,-.31*norm.x+.18*norm.y+.933*norm.z),gloss?68:23)*(gloss?82:9)+Math.pow(Math.max(0,.37*norm.x-.26*norm.y+.89*norm.z),110)*(gloss?49:3)
      if(mat.userData.facet!=null){
        const edge=1-Math.abs(norm.z)
        vertices[j+4]=(vertices[j+4]*1.7+edge*edge*104)*mat.userData.facet
      }
      if(lacquer){
          vertices[j+4]=(lacquer<.1?.065:.31)*vertices[j+4]+lacquer*studioLight(norm.x,norm.y,norm.z,mat.roughness)
          // Textured lacquer has no vertex blue channel. Keep the normal's
          // projected components here and reconstruct z on coated pixels.
          vertices[j+7]=norm.x;vertices[j+8]=norm.y
          if(eta<1){
            minX=Math.min(minX,vertices[j]);minY=Math.min(minY,vertices[j+1])
            maxX=Math.max(maxX,vertices[j]);maxY=Math.max(maxY,vertices[j+1])
            travel=Math.max(travel,(depthMap?depthMap.getX(i):gel.thickness)*scale)
          }
      }else if(tex && !skin && gloss && mat.clearcoat){
          const strip=Math.exp(-((norm.x+.255)**2/.00165+(norm.y-.12)**2/.072))
          vertices[j+4]+=strip*93*Math.max(0,norm.z)
      }
      if(unlit){vertices[j+3]=1;vertices[j+4]=0}
      if(tex){
          vertices[j+5]=at.uv.getX(i)*(tex.w-1);
          const v=at.uv.getY(i)
          vertices[j+6]=(unlit&&mat.map.flipY?1-v:v)*(tex.h-1);
          if(skin)vertices[j+3]*=Math.sqrt(at.color.getY(i))
      }else{
          vertices[j+5]=255*rgb.r*(at.color?Math.sqrt(at.color.getX(i)):1);
          vertices[j+6]=255*rgb.g*(at.color?Math.sqrt(at.color.getY(i)):1);
          if(!lens)vertices[j+7]=255*rgb.b*(at.color?Math.sqrt(at.color.getZ(i)):1)
      }
    }
    const A=vertices,buf=frame.data;
    if(travel)snapshot(minX,minY,maxX,maxY,travel)
    for(let j=0,end=faces?.length||N;j<end;j+=3){
      let a=(faces?faces[j]:j)*9,b=(faces?faces[j+1]:j+1)*9,d=(faces?faces[j+2]:j+2)*9;
      let ax=A[a],ay=A[a+1],bx=A[b],by=A[b+1],cx=A[d],cy=A[d+1];
      let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(det>=-1e-7)continue;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),
      y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
      if(x0>x1||y0>y1)continue;
      // A transparent contact mask does not write depth. Assign a shared
      // edge to just one triangle so a pixel on it only receives shade once.
      const unique=contact||thin&&lacquer,skipS=unique&&(by>cy||by===cy&&bx<cx),
       skipT=unique&&(cy>ay||cy===ay&&cx<ax),skipU=unique&&(ay>by||ay===by&&ax<bx);
      let ds=0,dt=0,du=0;
      if(wire){ds=-det/Math.hypot(bx-cx,by-cy);dt=-det/Math.hypot(cx-ax,cy-ay);du=-det/Math.hypot(ax-bx,ay-by)}
      const ha=depthMap?depthMap.getX(a/9)*scale:travel,hb=depthMap?depthMap.getX(b/9)*scale:travel,hc=depthMap?depthMap.getX(d/9)*scale:travel
      // Derive a tangent basis once per triangle so the relief turns with
      // each nail, including mirrored UVs on the underside.
      let tx=0,ty=0,tz=0,vx=0,vy=0,vz=0,amount=0
      if(detail){
        const ub=A[b+5]-A[a+5],uc=A[d+5]-A[a+5],vb=A[b+6]-A[a+6],vc=A[d+6]-A[a+6]
        const uvDet=ub*vc-uc*vb
        if(Math.abs(uvDet)>1e-8){
          const bz=(A[b+2]-A[a+2])*scale,cz=(A[d+2]-A[a+2])*scale
          tx=(bx-ax)*vc-(cx-ax)*vb;ty=(ay-by)*vc-(ay-cy)*vb;tz=bz*vc-cz*vb
          vx=(cx-ax)*ub-(bx-ax)*uc;vy=(ay-cy)*ub-(ay-by)*uc;vz=cz*ub-bz*uc
          const st=Math.sign(uvDet)*mat.normalScale.x/(127*Math.hypot(tx,ty,tz))
          const sv=Math.sign(uvDet)*mat.normalScale.y/(127*Math.hypot(vx,vy,vz))
          tx*=st;ty*=st;tz*=st;vx*=sv;vy*=sv;vz*=sv
          amount=Math.min(1,Math.sqrt(Math.abs(det/uvDet)*tex.w*tex.h/(relief.width*relief.height)))
        }
      }
      for(let y=y0;y<=y1;y++){
       const rowS=(cx-bx)*(y+.5-cy),rowT=(ax-cx)*(y+.5-cy)
       for(let x=x0,ii=y*W+x;x<=x1;x++,ii++){
         let s=((by-cy)*(x+.5-cx)+rowS)/det,t=((cy-ay)*(x+.5-cx)+rowT)/det,u=1-s-t;
         if(unique){
          if(s<(skipS?1e-9:-1e-9)||t<(skipT?1e-9:-1e-9)||u<(skipU?1e-9:-1e-9))continue;
         }else if(s<-.000001||t<-.000001||u<-.000001)continue;
         let z=s*A[a+2]+t*A[b+2]+u*A[d+2];if(z<=depth[ii])continue;
         let l=s*A[a+3]+t*A[b+3]+u*A[d+3],spec=s*A[a+4]+t*A[b+4]+u*A[d+4],
          r=s*A[a+5]+t*A[b+5]+u*A[d+5],g=s*A[a+6]+t*A[b+6]+u*A[d+6],blue,see=mat.opacity;
         let nx,ny,nz
         if(lacquer&&(thin||amount)){
           nx=s*A[a+7]+t*A[b+7]+u*A[d+7];ny=s*A[a+8]+t*A[b+8]+u*A[d+8]
           nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny))
           if(amount){
             const rx=Math.max(0,Math.min(relief.width-1,r*relief.width/(tex.w-1)-.5))
             const ry=Math.max(0,Math.min(relief.height-1,g*relief.height/(tex.h-1)-.5))
             const ix=rx|0,iy=ry|0,fx=rx-ix,fy=ry-iy,data=relief.data
             const i=(ix+iy*relief.width)*4,j=i+(ix<relief.width-1?4:0)
             const down=iy<relief.height-1?4*relief.width:0,k=i+down,p=j+down
             const h=(((1-fy)*((1-fx)*data[i]+fx*data[j])+fy*((1-fx)*data[k]+fx*data[p]))-128)*amount
             const v=(((1-fy)*((1-fx)*data[i+1]+fx*data[j+1])+fy*((1-fx)*data[k+1]+fx*data[p+1]))-128)*amount
             if(mat.userData.yarnShadows){
               const occlusion=(1-fy)*((1-fx)*data[i+3]+fx*data[j+3])+fy*((1-fx)*data[k+3]+fx*data[p+3])
               l*=1-(255-occlusion)*amount*mat.normalScale.x/91.8
             }
             if(h||v){
               const mx=nx+h*tx+v*vx,my=ny+h*ty+v*vy,mz=nz+h*tz+v*vz
               const inv=1/Math.sqrt(mx*mx+my*my+mz*mz)
               const dx=mx*inv-nx,dy=my*inv-ny
               l+=.29*(-.47*(cs*dx+sn*dy)+.5*(cs*dy-sn*dx)+.72*(mz*inv-nz))
               const old=studioLight(nx,ny,nz,mat.roughness)
               nx=mx*inv;ny=my*inv;nz=Math.max(0,mz*inv)
               spec=Math.max(0,spec+lacquer*(studioLight(nx,ny,nz,mat.roughness)-old))
             }
           }
         }
         if(field){
          const nz=s*A[a+8]+t*A[b+8]+u*A[d+8],q=(field.width-1)/2,scale=q/(Math.sqrt(l*l+spec*spec+nz*nz)||1)
          const k=(Math.round(q+l*scale)+field.width*Math.round(q+spec*scale))*4
          r=rgb.r*field.data[k]*255/120;g=rgb.g*field.data[k+1]*255/120;blue=rgb.b*field.data[k+2]*255/120
          l=1;spec=field.data[k+3]*shine
         }else if(contact){
          const ix=Math.min(tex.w-1,Math.max(0,Math.round(r))),iy=Math.min(tex.h-1,Math.max(0,Math.round(g)))
          see*=tex.px[(ix+iy*tex.w)*4+3]/255
          if(!see)continue
          r=255*rgb.r;g=255*rgb.g;blue=255*rgb.b;l=1;spec=0
         }else if(tex){let k=((r+.5|0)+(g+.5|0)*tex.w)*4;r=tex.px[k];g=tex.px[k+1];blue=tex.px[k+2];if(thin)see=tex.px[k+3]/255}
         else if(lens){blue=255*rgb.b;see*=1-mat.transmission}
         else blue=s*A[a+7]+t*A[b+7]+u*A[d+7];
         if(mat.userData.opticalCPU)[r,g,blue]=mat.userData.opticalCPU((s*A[a+5]+t*A[b+5]+u*A[d+5])*511/(tex.w-1),(s*A[a+6]+t*A[b+6]+u*A[d+6])*895/(tex.h-1),r,g,blue,mesh.matrixWorld.elements)
         if(thin&&mat.userData.localAlpha)see=mat.userData.localAlpha((s*A[a+5]+t*A[b+5]+u*A[d+5])*511/(tex.w-1),(s*A[a+6]+t*A[b+6]+u*A[d+6])*895/(tex.h-1),see)
         if(!thin)depth[ii]=z;
         let line=wire?Math.max(0,.86-Math.min(s*ds,t*dt,u*du))*.84:0;
         let off=ii*4;
         // Films add their light to what is already there, and sheer colour lets it through.
         if(thin&&lacquer){
          if(travel&&see<1){
            // Snell's law for a camera ray crossing the local thickness.
            const cosine=Math.sqrt(1-eta*eta*(1-nz*nz))
            const shift=(s*ha+t*hb+u*hc)*(cosine-eta*nz)/Math.max(.5,cosine)
            refract(buf,off,x-shift*nx,y+shift*ny,z)
          }
          const fresnel=.022+.46*(1-nz)**5
          const reflected=(1-see)*Math.min(.95,fresnel+.81*spec/(90+spec))
          const background=(1-see-reflected)*buf[off+3]/255,alpha=see+reflected+background
          buf[off]=(buf[off]*background+(r*l+spec)*see+235*reflected)/alpha
          buf[off+1]=(buf[off+1]*background+(g*l+spec)*see+245*reflected)/alpha
          buf[off+2]=(buf[off+2]*background+(blue*l+spec)*see+251*reflected)/alpha
          buf[off+3]=255*alpha
          continue
         }
         if(thin){
          const had=buf[off+3]/255,all=see+(1-see)*had,over=film?1:(1-see)*had/(all||1),on=film?.6:see/(all||1)
          buf[off]=buf[off]*over+r*l*on+spec*.8;buf[off+1]=buf[off+1]*over+g*l*on+spec*.8;buf[off+2]=buf[off+2]*over+blue*l*on+spec*.8
          buf[off+3]=255*Math.max(film?had:all,Math.min(1,spec/170))
          continue
         }
         buf[off]=(r*l+spec)*(1-line)+60*line;buf[off+1]=(g*l+spec)*(1-line)+22*line;buf[off+2]=(blue*l+spec)*(1-line)+44*line;buf[off+3]=255;
       }
      }
    }
 }
 return {domElement:el,setPixelRatio(){},setSize(w,h){let ratio=capture?1:Math.min(1.6,1050/Math.max(w,h));w=Math.round(w*ratio);h=Math.round(h*ratio);if(w===W&&h===H)return;W=el.width=w;H=el.height=h;frame=ctx.createImageData(W,H);depth=new Float32Array(W*H)},
 render(scene,camera){
    if(!frame)return;scene.updateMatrixWorld(true);const scale=H*camera.zoom/(camera.top-camera.bottom);
    const base=[],dynamic=[];
    scene.traverseVisible(o=>{
      if(o.isMesh&&!o.userData.w&&o.layers.test(camera.layers))(o.userData.moving||o.parent?.userData.moving?dynamic:base).push(o)
    })
    let newkey=dynamic.length?[W,H,scale,camera.position.x,camera.position.y,...studioAxis.value,...base.map(o=>{
      const m=o.material
      return [o.id,o.geometry.id,...o.matrixWorld.elements,o.children.some(n=>n.userData.w&&n.visible),
       m.id,m.map?.id,m.map?.version,m.normalMap?.id,m.normalMap?.version,m.normalScale?.x,m.normalScale?.y,
       m.userData.gel?.ior,m.userData.gel?.thickness,o.geometry.attributes.gelDepth?.version,
       o.geometry.attributes.position.version,o.geometry.attributes.normal.version].join(',')
    })].join(':'):'';
    if(key&&key===newkey){frame.data.set(staticPixels);depth.set(staticZ)}
    else{
      depth.fill(-10);frame.data.fill(0);for(let o of base.sort((a,b)=>rank(a)-rank(b)))draw(o,scale,camera);
      if(newkey){staticPixels=frame.data.slice();staticZ=depth.slice()}else{staticPixels=null;staticZ=null}
      key=newkey
    }
    for(let o of dynamic.sort((a,b)=>rank(a)-rank(b)))draw(o,scale,camera);ctx.putImageData(frame,0,0)
  }
 }
}
