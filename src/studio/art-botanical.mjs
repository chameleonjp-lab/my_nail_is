import {pigments} from './registry.mjs'
// Hand-painted ornaments. Local coordinates run down the nail in a 500 by 880 frame.
const patterns=pigments
 const pi=Math.PI, tau=pi*2,cos=Math.cos,sin=Math.sin
 function register(key,draw){
  patterns[key]=(c,p)=>{
   const {ink:I,accent:A,seed=3,detail=1}=p
   let state=(seed|0)^0x48a2c
   const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
   const count=n=>Math.ceil(n*Math.min(1.5,Math.max(.3,detail)))
   function mix(a,b,n){
    let x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16)
    return "#"+[16,8,0].map(t=>Math.round((x>>t&255)*(1-n)+(y>>t&255)*n).toString(16).padStart(2,'0')).join('')
   }
   function values(g,stops){stops.forEach((s,j)=>g.addColorStop(j/(stops.length-1),s));return g}
   const g=(x,y,u,v,...z)=>values(c.createLinearGradient(x,y,u,v),z)
   const glow=(x,y,s,...z)=>values(c.createRadialGradient(x,y,0,x,y,s),z)
   function paint(P,f,s,w=1){
    let b=typeof P==='string'?new Path2D(P):P
    if(f){c.fillStyle=f;c.fill(b)}
    if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(b)}
    return b
   }
   const line=(P,s,w=1)=>paint(P,null,s,w)
   function dot(x,y,a,f,b=a,t=0){
    c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,t,0,tau);c.fill()
   }
   function at(x,y,t,k,l,fn){c.save();c.translate(x,y);c.rotate(t);c.scale(k,l);fn();c.restore()}
   function clip(b,fn){c.save();c.clip(b);fn();c.restore()}
   function flecks(x,y,w,h,n,pal,size=1.5){
    for(let j=0;j<count(n);j++){
     let a=(.22+r()**3)*size,X=x+r()*w,Y=y+r()*h,color=pal[r()*pal.length|0],b=a*(.38+r()),t=tau*r()
     if(j%5===0)dot(X,Y,a,color,b,t)
     else{c.fillStyle=color;c.fillRect(X-a,Y-b,a*1.8,b*1.8)}
    }
   }
   function foil(){} // 3D inlay is generated separately, retain the pigment RNG sequence.
   c.save();c.lineJoin='round';c.lineCap='round'
   try{draw({c,p,I,A,r,count,mix,g,glow,paint,line,dot,at,clip,flecks,foil})}finally{c.restore()}
  }
 }
 register('wing',({c,I,A,r,g,glow,paint,line,dot,at,clip,flecks})=>{
   let membrane='M38 636Q22 451 148 197 Q246 35 332 148 Q441 289 408 427 Q135 482 38 636Z'
   paint(membrane,g(45,231,343,448,'#513671','#7160a7','#7265a2','#2a205c','#51398b'))
   paint('M42 627Q177 464 413 507 Q486 592 409 734 Q318 867 184 835 Q67 815 42 627',g(42,689,437,648,'#725884','#4751a5','#5a4292'))
   let cells=[
    'M36 607Q24 394 146 211 Q197 335 120 454Z',
    'M151 208Q164 161 238 130 Q181 211 177 289Z',
    'M173 339Q174 103 283 102 Q381 103 274 256Z',
    'M271 272L329 143Q412 182 367 212Z',
    'M40 604L175 345 Q411 155 396 288 Q388 323 321 364 L201 479 Q82 538 40 604Z',
    'M205 478Q422 267 411 406 Q404 443 205 478Z',
    'M243 475Q435 415 415 443Z',
    'M43 640Q117 496 373 483 Q309 559 240 586Z',
    'M281 574Q402 447 437 511 Q460 553 439 613Z',
    'M44 647L211 595L256 651Z',
    'M219 597Q294 566 430 618 Q464 661 405 723 L262 651Z',
    'M48 656Q276 642 399 728 Q337 842 288 788 Q188 704 48 656Z',
    'M60 669L189 716 Q368 818 244 842 Q181 869 143 791Z',
    'M49 664Q120 702 165 844 Q63 817 49 664Z'
   ]
   cells.forEach((d,j)=>{
    let upper=j<7, y=upper?380:710, b=paint(d,upper?
     g(68,240,387,482,'#554474',A,I,'#abaae4','#4cb5e6',A,'#624bc3','#614798'):
     g(40,734,461,566,'#876f82','#af9ccf',I,'#44bafa',A,'#4144b8','#848ad4'), '#090810',7)
    clip(b,()=>{
     c.fillStyle=glow(254,y,201,'#fff9d788','#ffffff00');c.fillRect(0,0,500,880)
     for(let k=0;k<78;k++){
      let a=.5+r()*.8,l=100+r()*700
      dot(42+cos(a)*l,644+sin(a)*l*(upper?-1:.47),.78,'#efeefa30',118,(upper?-a:a)+pi/2)
     }

     line(b,'#09081246',18)
     line(b,'#211826ca',7)
    })
   })
   clip(new Path2D(cells.join(' ')),()=>{
     flecks(20,88,437,765,4970,['#00fff490','#fbdffa9c','#ffffeabc',A+'d8','#3e4fc190','#ffffedc4'],3.4)
     flecks(20,88,437,765,2690,['#fff7f39a','#3418486e','#00326975'],1.9)
     for(let j=0;j<380;j++)dot(25+427*r(),85+772*r(),.43+r()*1.9,'#fffdf7cc')
   })
   for(let d of cells)line(d,'#151021df',6)
   for(let k=0;k<28;k++){
    let t=k/27,y=130+700*t,x=379+89*sin(t*3.1)-48*Math.pow(t,9)-59*Math.pow(1-t,8)
    dot(x,y,3+r()*7,'#fff9f2dc',5+r()*9,t*1.6-.82+r()*.38)
    if(k%2)dot(x+12,y-11,3+r()*3,'#fff9f2d8')
   }
   for(let k=0;k<7;k++)dot(79+k*17,295-k*25,3+r()*4,'#fadfe3eb',6+r()*10,.52)
   for(let k=0;k<21;k++)dot(179+r()*124,r()*75+45,2+r()*7,'#fafaffdb',4+r()*9,r()*pi)
   for(let k=0;k<6;k++)dot(216+r()*78,r()*32+17,2+r()*7,'#fafaffdb',4+r()*8,r()*pi)
   for(let k=0;k<6;k++)dot(232+k*19,859-k*k*.75,4+r()*5,'#fafaffdb',4+r()*7,r()*pi)
   line('M33 648Q74 523 422 455','#141222',10)
   line('M45 628Q143 503 401 462','#a4b1e9a4',2.4)
 })
 register('porcelain',({c,I,A,r,g,glow,mix,paint,line,dot,at,clip,flecks})=>{
   let pale=mix('#fffdf4',A,.26),blue=mix(I,A,.6)
   function branch(d,w=5){
    line(d,A+'48',w*2.6);line(d,I,w);line(d,A,w*.43)
   }
   branch('M3 298Q257 -172 488 271',8)
   branch('M2 355Q241 -137 493 313')
   branch('M22 713Q102 779 233 732M220 569Q35 421 188 320 Q235 259 327 226 Q386 198 380 146')
   branch('M177 331 Q218 223 168 151 M115 441 Q121 307 70 265 M206 300 Q307 270 318 316 M189 323 Q241 226 239 192 M311 731 Q364 792 390 888 M145 743 Q66 739 63 658',3.8)
   function leaf(x,y,t,s,w=1){
    at(x,y,t,s*w,s,()=>{
     let d='M0 0Q-57 -37 -10 -90L-10 -101 Q43 -70 19 -35 Q3 -8 0 0'
     let b=paint(d,g(-27,-34,25,-46,I,A,I,blue,I),I,2)
     clip(b,()=>{
       for(let j=0;j<12;j++)line('M0 0Q'+(r()*74-39)+' '+(-25-r()*50)+' -10 -96',j%2?'#fffffb29':I+'65',1+r()*1.6)
     })
     line('M0 1Q5 -48 -10 -97',pale+'9e',1.9)
     line('M1 0Q13 -52 -10 -97',I,1.4)
    })
   }
   ;[[181,197,-.74,.64],[201,222,.73,.67],[230,260,-.4,.84],[239,225,.39,.72],[283,246,2.13,.65],[318,230,1.68,.92],[344,218,2.54,.8],[348,209,-.14,.6],[373,190,.74,.56],[389,181,1.6,.6],[101,323,-.56,.65],[99,324,.66,.63],[190,316,1.63,1.15],[189,321,2.46,.9],[130,391,-.52,.78],[128,433,.55,.63],[142,505,-1.41,1.15],[139,499,-1.04,1.25],[146,510,-1.95,1.39],[134,499,-2.45,.84],[68,694,-.67,.7],[76,705,.5,.66],[98,745,-2.22,.75],[174,736,-1.3,.85],[239,668,-1.87,1.17],[239,666,-2.5,1.86],[241,664,-3,1.59],[363,811,-.42,.55],[367,813,.72,.52],[382,847,-1.24,.72],[386,842,1.35,.67]].forEach(v=>leaf(...v))
   function petal(x,y,t,w,h,bud=false){
    at(x,y,t,w,h,()=>{
     let d='M0 2 C-18 -18 -48 -22 -51 -60 C-54 -84 -29 -102 -17 -92 C-6 -108 14 -104 25 -95 C61 -95 66 -56 38 -34 Q13 -15 0 2Z'
     let b=paint(d,g(0,1,3,-102,I,blue,pale,bud?A:'#fdfcf3',pale,A),I,2.9)
     clip(b,()=>{
      for(let j=-12;j<13;j++){
       let v=5*j+r()*3
       line('M0 4 Q'+v+' -58 '+v*.59+' -102',j%2?I+'48':pale+'8f',1+r()*1.6)
       line('M'+v*.52+' -104l'+v*.18+' '+(4+r()*24),I+'66',1.2)
      }
     })
     line('M0 0Q-9 -39 -39 -76',I+'71',1.6)
    })
   }
   branch('M340 555 Q419 547 415 446 M184 243Q164 200 147 137M100 320Q88 299 85 281 M300 241L332 355 M279 249L275 171',3)
   leaf(399,485,.63,.98);leaf(401,489,1.22,.7);leaf(276,183,-.42,.71);leaf(311,270,1.42,.77);leaf(330,357,2.56,.7);leaf(149,159,.82,.53)
   at(415,447,.52,.92,.96,()=>{petal(0,0,-.47,.76,.8);petal(0,0,.1,.6,1.15);petal(0,0,.64,.69,.77);leaf(0,0,1.1,.78)})
   at(310,630,-.08,.88,.95,()=>{
    for(let j=0;j<6;j++)petal(0,0,1.44+j*.67,.88,1.25+r()*.38)
    for(let j=0;j<7;j++)petal(0,0,-1.35+j*.45,1.05,1.9+r()*.42)
    for(let j=0;j<5;j++)petal(0,-77,-.88+j*.41,.71,.99+r()*.52,true)
    dot(0,-132,59,I,45)
    for(let j=0;j<17;j++){
      let t=j*tau/17
      at(cos(t)*41,-141+sin(t)*28,t+pi*.45,.44,.42,()=>{
       let d='M-35 17C-51 -33 -25 -47 -5 -38 Q25 -64 45 4 Q0 -21 -35 17'
       paint(d,g(4,0,-17,-38,I,blue,A),I,2.6)
       line('M-34 10Q-25 -25 -3 -32',pale+'ac',2.1)
      })
    }
    for(let j=0;j<33;j++){let t=r()*tau,z=r()*36;dot(cos(t)*z,-141+sin(t)*z*.71,1+r()*2,j%4?A:pale,1+r()*5,t)}
    petal(-8,2,-.81,1.04,1.44);petal(1,3,.85,.95,1.55);petal(-9,2,-.33,.69,1.28);petal(8,3,.39,.79,1.36);petal(2,0,.08,.62,1.03)
   })
   flecks(20,100,450,742,2800,[I+'0e',A+'0b','#ffffed18'],2.8)
 })
 register('pressed',({c,I,A,r,g,glow,mix,paint,line,dot,at,clip,flecks,foil})=>{
   const dry=mix(A,'#c58d57',.43),gold='#d6a336'
   function sprig(d,w=4){line(d,'#512f1285',w+1.1);line(d,A,w);line(d,'#f7d17697',w*.27)}
   sprig('M175 855Q258 648 191 392',6)
   sprig('M133 813Q163 839 181 832 M178 839Q206 659 381 514 Q478 404 419 237 M355 543 Q423 304 352 146 M218 700Q310 516 306 429 M188 812Q142 777 123 658 M135 812Q98 696 85 560')
   sprig('M182 838Q233 737 376 683 M320 574Q422 552 481 438 M363 547Q432 492 476 515 M384 395Q389 250 315 202 M127 686L102 658M118 673L153 631 M120 690L133 706 M188 832Q157 837 124 783M318 577Q320 533 312 423',2.6)
   function leaf(x,y,t,k){
    at(x,y,t,k,k,()=>{
     let b=paint('M0 0 Q-15 -19 -12 -39L-9 -38 Q-17 -54 -4 -72L-1 -69 L3 -86Q12 -72 11 -59L15 -60Q20 -41 14 -36L17 -37Q12 -13 0 0',g(-10,-37,10,-35,A,dry,A),A,1.1)
     clip(b,()=>flecks(-19,-78,38,73,84,['#4d320f84','#ffedad8b'],1.3))
     line('M0 0L3 -82','#ffce7488',1.3)
    })
   }
   for(let [x,y,t,k] of [[280,609,-.7,.9],[289,597,-.31,.92],[302,578,.13,.96],[327,578,1.81,.92],[344,558,1.56,.88],[362,541,1.37,1.08],[359,531,-.19,.98],[369,509,.09,.91],[377,493,.3,.95],[391,517,1.02,.7],[402,503,.67,.86],[410,494,1.27,.8],[424,476,.61,.65],[445,463,1.21,.81],[277,728,2.15,.82],[282,724,.66,.86],[306,713,.77,.8],[315,708,2.05,.86],[341,696,1.79,.82],[334,703,.62,.82],[347,688,1.24,.87],[188,814,.93,.69],[376,444,.26,.53]])leaf(x,y,t,k)
   function bloom(x,y,k,col){
    at(x,y,.06,k,k,()=>{
     for(let j=0;j<5;j++){
      let w=j===0?1.12:j>2?.39:1,t=[-.08,-1.27,1.29,3.49,2.54][j],cl=j>2?gold:col
      at(0,0,t,w,j>2?.6:1,()=>{
       const dark=mix(cl,'#210f19',.64),soft=mix(cl,'#fff1de',.36)
       let b=paint('M0 0C-64 -28 -136 -117 -43 -166Q9 -189 52 -158C123 -111 54 -26 0 0Z',g(0,0,-7,-180,'#cb9d37',j===2?'#e2be87':dark,soft,cl),dark,1.9)
       clip(b,()=>{
        for(let a=0;a<36;a++){
         const z=r()*230-115,y=r()*42
         line('M0 0Q'+z*.42+' -78 '+z+' -182',a%3?dark+'68':'#fff3ef77',.52+r()*1.15)
         line('M0 0Q'+z*.21+' -33 '+z*.6+' '+(-22-y),dark+'cf',.85+r()*2.8)
        }
        flecks(-91,-182,182,184,460,[dark+'3e','#fff9d752'],2.2)
       })
      })
     }
     dot(0,0,12,'#f5cc67',7);dot(2,-3,5,'#785230')
    })
   }
   bloom(193,397,.95,I);bloom(84,566,.34,gold)
   function buds(x,y,k){
    at(x,y,0,k,k,()=>{
     for(let j=0;j<10;j++){
      let a=r()*100-50,l=-34-r()*75
      sprig('M0 0Q'+a*.57+' '+(l*.9)+' '+a+' '+l,1.9)
      for(let h=0;h<5;h++)dot(a+6*cos(h*tau/5),l+5*sin(h*tau/5),4+r()*4,h%2?'#fffde5':'#ebcea8')
      dot(a,l,2.7,'#956526')
     }
    })
   }
   buds(350,183,.87);buds(421,288,.59);buds(312,214,.54);buds(130,693,.78);buds(306,446,.42)
   for(let [x,y] of [[77,197],[236,54],[125,122],[45,738],[247,836],[382,803],[447,666],[468,530]]){
    foil(x,y,15,gold);foil(x+14,y+8,8,gold);foil(x-4,y-19,5,gold)
   }
   flecks(0,0,500,880,580,['#d4a65093','#fff8dad1','#fef9e2bf'],3)
 })
 register('koi',({c,I,A,r,g,mix,glow,paint,line,dot,at,clip,flecks,foil})=>{
   c.fillStyle=g(0,0,352,783,'#a8dfea80','#10505a59','#e0fff242','#3969799b','#63c7cc53')
   c.fillRect(0,0,500,880)
   flecks(0,0,500,880,720,['#d8f7f86f','#dafbf647','#266d7e3c'],3.5)
   for(let j=0;j<22;j++){
    let x=r()*500,y=r()*893,z=2+r()**4*19
    dot(x,y,z,glow(x,y,z,'#73bfbc24','#204e582e','#c0ffff98'));dot(x-.44*z,y-.56*z,z*.24,'#ffffffaf',z*.125,-.46)
   }
   at(325,141,.2,1,.87,()=>{
    const pad='M-112 28C-155 -69 -34 -151 54 -111C120 -95 147 17 100 74Q44 145 -52 101Q-88 86 -109 41L0 0Z'
    at(4,13,0,1,1,()=>paint(pad,'#152d3580','#1e4c4e3c',9))
    let b=paint(pad,glow(-11,4,145,'#cfdf70',A,mix(A,'#354719',.38),'#d7d894'),'#feffd9',2.3)
    clip(b,()=>{
     for(let i=0;i<30;i++){
      let t=i*tau/30
      at(0,0,t,1,1,()=>{
       line('M0 0Q-9 -75 2 -131',i%3?'#f6f69f88':'#eff5bfb9',i%3?1.3:3)
       for(let j=0;j<5;j++)line('M-4 '+(-40-j*12)+' l17 -32','#eae7976a',.8)
      })
     }
     flecks(-120,-120,241,240,1130,['#fffdbe5d','#252d156a'],2)
     dot(0,0,8,'#f3ffda')
    })
   })
   let fish='M177 273 C222 243 303 284 351 364 C386 425 461 535 408 636 C426 552 349 503 276 442 Q165 365 168 303 Q168 281 177 273Z'
   at(5,26,0,1,1,()=>{line(fish,'#163e4517',65);line(fish,'#10272b35',39);paint(fish,'#15373b50')})
   function fin(d,root,cp1,cp2,end,sz=1){
    let b=paint(d,g(root[0],root[1],end[0],end[1],'#f8d9b9b8','#ffebdb8e','#fffffc41'),'#fff8eced',2.7*sz)
    clip(b,()=>{
     for(let j=0;j<10;j++){
      let t=(j/10-.5)*146*sz
      line('M'+root+'C'+(cp1[0]+t*.36)+' '+cp1[1]+' '+(cp2[0]+t*.58)+' '+cp2[1]+' '+end[0]+' '+end[1],j%2?'#fff6e5d4':'#cdf9ff90',sz*(1.4+r()*1.7))
     }
    })
   }
   fin('M301 325 Q444 298 478 399Q402 389 328 368Z',[311,329],[388,328],[463,360],[480,400],.8)
   fin('M251 391Q195 475 249 532Q262 502 277 478L273 415Z',[252,390],[236,433],[252,501],[249,535],.83)
   fin('M310 456Q305 499 355 566Q365 500 344 475Z',[324,459],[326,515],[362,523],[356,568],.66)
   fin('M249 283Q295 258 355 316Q316 301 277 317Z',[264,293],[310,269],[338,313],[363,315],.56)
   fin('M405 612C376 694 268 618 210 727C277 693 330 744 403 642Z',[407,616],[369,704],[267,634],[205,733],.96)
   fin('M413 593C403 737 247 695 222 835C280 787 421 806 413 593Z',[409,617],[402,740],[259,702],[220,838],1.4)
   let b=paint(fish,g(234,464,362,343,'#71685d','#cbaf93','#ffedda','#fffff6','#f9d7b2'),'#fffdf4',3)
   clip(b,()=>{
    for(let [x,y,a] of [[249,315,33],[273,329,45],[318,355,45],[293,374,29],[344,414,28],[370,455,35],[331,452,19],[397,489,27],[413,553,21],[415,588,11]]){
     dot(x,y,a,g(x-a,y+a,x+a,y-a,mix(I,'#340907',.48),I,mix(I,'#ff6331',.34)),a*.91,.51)
     for(let m=0;m<14;m++){let v=r()*tau;dot(x+a*.85*cos(v),y+a*.8*sin(v),a*.31,I+'d0')}
    }
    for(let y=282;y<594;y+=10)for(let x=218;x<445;x+=13){
     let u=x+((y%20)?8:0)+(r()-.5)*5,v=y+(r()-.5)*6
     line('M'+u+' '+v+'q9 2 10 -6','#fff3d28e',.46+r()*.8)
    }
    flecks(168,260,280,355,1450,['#5d241284','#fff5c59e','#fff4f2aa'],2.5)
    c.fillStyle=g(233,485,355,359,'#5b2d2297','#7a5f3a4a','#fffae20a','#fffcf766')
    c.fillRect(148,250,316,367)
   })
   line('M288 308Q403 438 456 528Q395 486 386 460Q345 365 288 308','#f8f2e6db',3.9)
   line('M315 340Q396 445 449 507','#fffdf7ba',2.1)
   line('M229 342Q215 371 252 386','#9c7255d9',2)
   dot(193,345,10,'#e7ce99',14,-.5);dot(193,345,7,'#2b150e',10,-.5);dot(191,340,2.8,'#fff')
   dot(208,275,5,'#3b211d',3,.1);line('M169 288Q155 291 151 277','#ffe7cb',2)
   line('M404 645Q389 666 351 687',I+'c3',5)
   for(let j=0;j<4;j++)line('M412 616Q'+(393-j*3)+' '+(717+j*11)+' '+(283-j*13)+' '+(734+j*12),'#fff0dc94',1.8)
   line('M409 616Q418 730 300 776','#fff9efec',3.3)
   line('M239 715Q340 665 399 644','#ffe7d6a1',2.3)
   for(let [x,y] of [[108,110],[146,79],[195,53],[60,790],[451,630]])foil(x,y,10,'#ebca6f')
 })
 register('crane',({I,A,r,g,mix,glow,paint,line,dot,at,clip,flecks,foil})=>{
   let dusk=mix(I,'#826b59',.52)
   for(let [x,y,s] of [[327,183,54],[362,200,33],[291,147,37],[86,786,31],[156,798,65],[212,823,37],[56,588,16],[42,575,24],[368,72,16]]){
    foil(x,y,s,A)
    for(let j=0;j<14;j++)foil(x+(r()-.5)*s*2.6,y+(r()-.5)*s*1.9,(.05+r()*.2)*s,A)
   }
   function feather(x,y,X,Y,width,black=false,curve=.28){
    const l=Math.hypot(X-x,Y-y),tone=black?'#211e20':I,shade=black?'#0d0d0f':dusk
    at(x,y,Math.atan2(Y-y,X-x),l/100,width/20,()=>{
      let d='M0 -2 Q22 '+(-24-curve*34)+' 66 '+(-14-curve*29)+' Q93 '+(-10-curve*15)+' 100 0 Q60 '+(29-curve*26)+' 13 14 Q-4 9 0 -2Z'
      let b=paint(d,g(0,-25,5,25,shade,tone,black?'#353036':mix(I,'#ffffff',.52),tone,shade),black?'#cba374ad':'#705640d0',.73)
      clip(b,()=>{
       for(let j=8;j<92;j+=8){
        let y=-curve*30*sin(j*pi/100)
        line('M'+j+' '+y+'l15 -16 M'+j+' '+y+'l16 17',black?'#fff2d421':'#8b675b48',.59)
       }
      })
      line('M4 2Q49 '+(-57*curve)+' 96 0',black?'#fff6e645':'#fffef7d0',.78)
    })
   }
   line('M323 494Q412 555 478 728M312 499Q436 648 493 675','#411b14',7)
   line('M323 494Q412 555 478 728M312 499Q436 648 493 675',mix(A,I,.5),3.7)
   for(let j=0;j<7;j++)feather(278,438,437-j*13,502+j*22,19,true,.49)
   for(let j=0;j<8;j++)feather(303,433-j*4,438+j*3,344+j*20,18,true,.3)
   for(let j=9;j>=0;j--){
    let t=j*pi/18
    feather(274,418-4*j,370+95*sin(t*1.9),171+j*23,25+j*.12,false,-1.1+.067*j)
   }
   let wing='M218 448 Q281 421 274 343 Q272 300 367 221 Q307 315 353 427Q313 480 274 484Z'
   paint(wing,g(238,344,342,436,I,'#fffaf2',dusk),dusk,2)
   for(let j=0;j<10;j++)feather(285,390,340+79*sin(j*.34),253+20*j,18,false,-.61)
   for(let j=0;j<8;j++)feather(278,417,335+48*sin(j*.34),312+19*j,15,false,-.4)
   for(let j=0;j<7;j++)feather(277,391-j*9,313+j*8,354-j*17,11,false,-.28)
   let body='M163 327 Q194 343 168 393 C146 430 185 457 211 451Q290 434 375 508 Q286 496 269 547Q158 524 147 451 Q133 418 158 379 Q164 362 144 339Z'
   paint(body,g(172,422,170,523,I,I,dusk),'#60412d',1.5)
   paint('M158 338C185 378 125 435 180 465Q128 450 143 407Q161 358 140 343Z','#191418')
   paint('M78 274Q166 305 162 328Q156 326 142 319Z',g(127,297,120,322,'#e3c187',I,'#9d6738'),'#572914',2)
   line('M79 274L144 318','#67452e',2)
   paint('M138 308Q154 293 181 318Q193 335 171 372Q160 344 147 335Q132 319 138 308',I,'#64352a',2)
   paint('M145 306Q168 287 186 327Q167 313 145 306','#cd1d1c')
   dot(155,321,6.7,'#22181b',8,-.49);dot(153,319,2,'#fff')
   for(let j=0;j<10;j++){let a=j/9;feather(231,477,24+159*a*a,622+113*sin(a*1.94),21,false,-.74+a*.41)}
   for(let j=0;j<7;j++)feather(245,481,181+j*32,722-j*20,24,j>4,-.38)
   for(let j=0;j<11;j++)feather(235,482,87+j*24,610+43*sin(j*.39),17,false,-.3)
   for(let j=0;j<8;j++)feather(237,484,133+j*24,564+33*sin(j*.48),16,false,-.32)
   for(let j=0;j<8;j++)feather(248,475,155+j*21,531+24*sin(j*.45),14,false,-.17)
   for(let j=0;j<7;j++)feather(238+j*5,462,192+j*19,496+24*sin(j*.36),10,false,-.32)
   for(let j=0;j<6;j++)feather(191+j*7,461,210+j*9,476+j*2,10,false,-.21)
   for(let j=0;j<6;j++)feather(249+j*3,453,300+j*12,455+j*8,11,false,.35)
   for(let j=0;j<8;j++)feather(278,461,331+j*7,452+j*8,13,false,-.23)
   flecks(25,0,450,880,640,['#a464344d','#fff4e317'],1.8)
 })
