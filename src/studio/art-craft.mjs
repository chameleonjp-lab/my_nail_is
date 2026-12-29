import {pigments} from './registry.mjs'
/* Sculpted materials and decorative motifs. Local coordinates: 500 by 880. */
const patterns = pigments;
const {sin,cos,hypot,PI,floor,pow,abs,min,max}=Math, TAU=PI*2;
const clamp=x=>max(0,min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)||0);
const rgba=(h,a)=>'rgba('+rgb(h).join(',')+','+clamp(a)+')';
const tone=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(mix(v,rgb(b)[i],clamp(t))).toString(16).padStart(2,'0')).join('');
function draw(c,p,id){
  c.save();
  try{
  const ink=p.ink, accent=p.accent, D=max(.45,min(2,p.detail||1));
  let seed=(p.seed>>>0)||13461;
  const R=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const roll=()=>R()*2-1, pick=a=>a[floor(R()*a.length)];
  const stops=(g,s)=>{s.forEach((v,i)=>typeof v==='string'?g.addColorStop(i/(s.length-1),v):g.addColorStop(...v));return g};
  const lin=(x,y,X,Y,...s)=>stops(c.createLinearGradient(x,y,X,Y),s);
  const rad=(x,y,r,...s)=>stops(c.createRadialGradient(x,y,0,x,y,r),s);
  const stroke=(q,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(typeof q==='string'?new Path2D(q):q)};
  const fill=(q,col)=>{c.fillStyle=col;c.fill(typeof q==='string'?new Path2D(q):q)};
  const dot=(x,y,r,col,ry=r,a=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,a,0,TAU);c.fill()};
  const shine=(x,y,r,col='#fffcf5')=>{dot(x,y,r,rad(x,y,r,col,rgba(col,.11),rgba(col,0)));dot(x,y,r*.6,col,r*.055);dot(x,y,r*.055,col,r*.62)};
  function fleck(x,y,r,col){
    const q=new Path2D();
    for(let n=0;n<6;n++){let k=r*(.35+R());q.lineTo(x+k*cos(n*1.047),y+k*sin(n*1.047))}
    q.closePath();fill(q,col)
  }
  c.lineCap='round';c.lineJoin='round';
  // Warped mineral veins and amber inclusions are generated in the material's own plane.
  function stone(){
    const isA=id==='amber', W=328,H=577;
    let canvas=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(W,H);
    canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d'), im=ctx.createImageData(W,H), data=im.data;
    const noise=new Float32Array(256*256);for(let i=0;i<noise.length;i++)noise[i]=roll();
    function n(x,y){
      let X=floor(x),Y=floor(y),a=x-X,b=y-Y;
      a=a*a*(3-2*a);b=b*b*(3-2*b);
      const i=(Y&255)<<8,j=((Y+1)&255)<<8,k=X&255,l=(X+1)&255;
      return mix(mix(noise[i+k],noise[i+l],a),mix(noise[j+k],noise[j+l],a),b)
    }
    const cols=(isA?['#180908','#331007','#4f1b09',tone(ink,'#531400',.56),ink,tone(ink,'#ffce62',.57),'#ffe2a8']:['#011714','#003329','#044639',tone(ink,'#003529',.72),tone(ink,'#003529',.44),ink,tone(ink,'#eafffc',.4)]).map(rgb);
    for(let j=0,u=0;j<H;j++)for(let i=0;i<W;i++){
      const x=i/W,y=j/H,m=n(x*3*D,y*3*D),a=x+.18*m,b=y+.09*n(2*x+3,3*y);
      const f=n(a*4,b*5)*.52+n(a*8,b*10)*.27+n(a*21,b*21)*.11+n(x*45,y*48)*.045;
      let v;
      if(isA){
        v=.54+.66*f+.17*m+.17*sin(x*6+y*12)+.12*cos(12*x-y*6)-.25*Math.exp(-((x-.28)**2*58+(y-.49)**2*19));
        v+=.06*sin(f*16)+.04*n(x*14,y*3);
      }else{
        const band= x+.64*y+.1*sin(5*x+4*y)+.06*sin(10*y-3*x)+.059*m+.015*f;
        let phase=band*87*D+1.9*sin(band*28*D);
        const glint=.56*Math.exp(-((band-.87)**2)*165)+.26*Math.exp(-((band-.5)**2)*88);
        v=.24+.08*sin(phase)+.05*cos(phase*1.82)+.15*pow(.5+.5*cos(phase*2.31),6)+.08*f+.08*sin(band*20)+glint;
      }
      const t=clamp(v+roll()*.014)*5.999,z=floor(t),L=cols[z],G=cols[z+1];
      for(let k=0;k<3;k++)data[u++]=mix(L[k],G[k],t-z);data[u++]=255
    }
    ctx.putImageData(im,0,0);c.drawImage(canvas,0,0,500,880);canvas.width=canvas.height=1;
  }
  if(id==='amber'){
    const F=t=>[65+448*t+10*sin(16*t)+4*sin(47*t),855-571*t-22*sin(9*t)-12*sin(t*26)];
    const q=new Path2D();q.moveTo(-20,-20);q.lineTo(-20,888);
    for(let i=0;i<=200;i++)q.lineTo(...F(i/200));q.lineTo(556,-20);q.closePath();
    c.save();c.clip(q);stone();
    for(let j=0;j<155*D;j++){let x=R()*510,y=R()*840;fleck(x,y,R()**4*7,'#ffd07859')}
    c.restore();
  }
  if(id==='malachite'){
    stone();
  }
  if(id==='mercury'){
    for(let j=0;j<1450*D;j++)dot(500*R(),880*R(),.15+1.8*R()**5,'#fff9ff73');
  }
  if(id==='baroque'){
    dot(232,340,307,rad(212,315,337,rgba(ink,.88),rgba(ink,.19),rgba(ink,0)),532,-.16);
    c.save();c.translate(220,310);c.rotate(-.14);c.scale(.225,1);
    dot(0,0,500,rad(0,0,490,tone(ink,'#fff0c9',.1),rgba(ink,.47),rgba(ink,0)));
    const sparks=['#fff5e3b3','#ff8569dd',ink,rgba(ink,.75),'#ff9d93bd'];
    for(let i=0;i<3100*D;i++){
      const y=roll()*485,x=roll()**3*375;
      dot(x,y,.8+R()**2*6,pick(sparks),.3+R()**2*1.33)
    }
    c.restore();
    const all=['#fff2bd','#ff8569',ink,ink,ink,tone(ink,'#ffffff',.57)];
    for(let i=0;i<6300*D;i++){
      const y=R()*880,x=233+(y-315)*.16+roll()*240;
      const a=clamp(.85-abs(x-220-(y-315)*.16)*.005);
      if(a>0)dot(x,y,.34+1.55*R()**3,rgba(pick(all),a*R()))
    }
  }
  }finally{c.restore()}
}
for(const id of ['amber','malachite','mercury','baroque']){
  patterns[id]=(ctx,p)=>draw(ctx,p,id)
}
