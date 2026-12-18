const original='<!doctype html>\n'+document.documentElement.outerHTML;
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {sound,mute,chime} from './music.js';
import {coverDuration,coverPose,poseLeftHalf} from './cover-motion.mjs';
const $=s=>document.querySelector(s), stage=$('#stage'),canvas=$('#world'),pi=Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),ease=n=>(n=clamp(n),n*n*(3-2*n)),mix=(a,b,v)=>a+(b-a)*v;
const art=JSON.parse($('#assets').textContent), embedded=JSON.parse($('#personal').textContent);
const src='atlas-gift-v1';
let gift=embedded||{to:'亲爱的你',from:'我',date:'2026-12-25',time:'18:07',msg:'世界都在庆祝圣诞，而我只想纪念我们。\n\n那天的雪落了很久。还好你走得很慢，我也舍不得到家。\n\n今年，还是老车站见吧。你带相机，我带热可可和暖宝宝。',photo:''};
try{if(!embedded&&localStorage.getItem(src))gift=JSON.parse(localStorage.getItem(src))}catch{}
const icons={tour:"M6 4l13 8-13 8z",pen:'M15 5l4 4M4 20l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L5 15zM13 21h8',music:'M10 17V5l10-2v12M10 8l10-2M10 17a3.3 2.6 0 1 1-6.6 0a3.3 2.6 0 1 1 6.6 0M20 15a3.3 2.6 0 1 1-6.6 0a3.3 2.6 0 1 1 6.6 0',full:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',wide:'M5 4v6h6M5 10a8 8 0 1 1 1 7'};
for(let e of document.querySelectorAll('i'))e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[e.dataset.i]+'"/></svg>';
const meta=[['Christmas Eve','轻点礼物，或跟着小火车绕过雪屋','跟上小火车'],['Winter Market','点亮灯串，让整座市集为你闪烁','拨动星星灯串'],['Whispering Creek','在小桥旁，撒下一把鱼食','喂一喂小鱼'],['Toy Workshop','拆开蝴蝶结，听听木马的冬日舞曲','拆开玩具盒'],['Christmas Morning','点亮树顶的星星，收下最后一封信','点亮树顶星星']];
const roman=['I','II','III','IV','V'];
let scene,camera,renderer,root,left,right,spine,env,envelope,shadow,ribbon,glint;
let page=-1,trans=null,active=null,other=null,time=0,last=0,yaw=0,tilt=0,zoom=1,focus=null,camAt=new T.Vector3(),camPos=new T.Vector3(),moved=0,autoSound=true;
const tex={},imgs={},ray=new T.Raycaster(),cursor=new T.Vector2(),picks=[],glows=[],dots=[],snow=$('#snow'),ctx=snow.getContext('2d');
function buffer(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
function texture(img){let m=new T.CanvasTexture(img);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m}
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const basic=(color,opt={})=>new T.MeshBasicMaterial({color,...opt})
const lit=(color,opt={})=>new T.MeshStandardMaterial({color,roughness:.74,...opt})
const mesh=(p,geo,m,x=0,y=0,z=0)=>{let o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o}
const box=(p,x,y,z,w,h,d,m,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m.isMaterial?m:lit(m),x,y,z)
function flat(p,x,y,z,w,h,m){const o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=-pi/2;return o}
function dot(p,x,y,z,r,m){return mesh(p,new T.SphereGeometry(r,12,8),m.isMaterial?m:lit(m),x,y,z)}
function rod(p,a,b,r,color){let d=b.clone().sub(a),o=mesh(p,new T.CylinderGeometry(r,r,d.length(),10),lit(color));o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o}
function radial(c){return texture(buffer(128,128,(g)=>{let grad=g.createRadialGradient(64,64,0,64,64,64);for(let [i,v] of c)grad.addColorStop(i,v);g.fillStyle=grad;g.fillRect(0,0,128,128)}))}
function shade(p,x,z,w,d,y=.016,opacity=.48){return flat(p,x,y,z,w,d,basic(0x44352f,{map:tex.shade,transparent:true,depthWrite:false,opacity}))}
function halo(p,x,y,z,size,color=0xffbd50,strength=.7){let o=new T.Sprite(new T.SpriteMaterial({map:tex.glow,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:strength}));p.add(o);o.position.set(x,y,z);o.scale.setScalar(size);o.userData.light=strength;return o}
function drawPaper(index){
 return texture(buffer(1728,1210,(c,w,h)=>{
 let colors=['#9bb6d6','#d4e4f8','#fef5e1'];let gr=c.createLinearGradient(0,0,300,h);colors.forEach((v,i)=>gr.addColorStop([0,.46,1][i],v));c.fillStyle=gr;c.fillRect(0,0,w,h);
 for(let n=0;n<78;n++){let x=Math.random()*w,y=Math.random()*(h-130),r=50+Math.random()*250;let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,n%3?'#fffef966':'#7f96c436');g.addColorStop(1,'#d5e9ff00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 let pix=c.getImageData(0,0,w,h);for(let i=0;i<pix.data.length;i+=4){let k=(Math.random()-.5)*15;for(let j=0;j<3;j++)pix.data[i+j]+=k}c.putImageData(pix,0,0);
 if(index===2){
 c.lineCap='round';for(let [width,col] of [[225,'#c9d9e5'],[198,'#ecf3f7'],[177,'#8ebacc'],[161,'#9fd6e5']]){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(970,-80);c.bezierCurveTo(1120,350,258,390,642,801);c.quadraticCurveTo(740,960,501,1100);c.stroke()}
 for(let j=0;j<17;j++){let x=540+Math.random()*128,y=716+Math.random()*231;c.strokeStyle='#ffffff8a';c.lineWidth=2;c.beginPath();c.ellipse(x,y,10+Math.random()*30,3,0,0,2*pi);c.stroke()}
 }else if(index===1){
 for(let i=0;i<26;i++){c.save();c.translate(1450-i*48,922-16*i+65*Math.sin(i*.24));c.rotate(i*.025);c.fillStyle=i%2?'#c6bdae':'#d1c8b9';c.beginPath();c.roundRect(-21,-45,43,100,11);c.fill();c.restore()}
 }else{
 for(let j=0;j<10;j++){c.fillStyle='#9d897754';c.beginPath();c.ellipse(895+56*Math.sin(j*.41)+j%2*23,568+j*43,7,14,-.34,0,pi*2);c.fill()}}
 c.strokeStyle='#9d764785';c.lineWidth=2;c.strokeRect(22,22,w-44,h-44);c.strokeRect(29,29,w-58,h-58);
 c.fillStyle='#8d7047';c.font='italic 30px Georgia';c.fillText('✧   '+meta[index][0],54,h-49);c.textAlign='right';c.font='23px Georgia';c.fillText('P L A T E   '+roman[index]+'   ✧',w-54,h-49);
 let g=c.createLinearGradient(w/2-95,0,w/2+95,0);for(let [n,v] of [[0,0],[.48,.13],[.5,.26],[.52,.13],[1,0]])g.addColorStop(n,'rgba(73,42,13,'+v+')');c.fillStyle=g;c.fillRect(0,0,w,h)
 }))
}
function setLetter(){
 const paper=buffer(1200,800,c=>{c.drawImage(imgs.letter,0,0,1200,800);c.fillStyle='#44251c';c.font='italic 95px Georgia';c.fillText('For',118,357);c.font='78px "Songti SC",serif';c.fillText(gift.to,300,353,565);c.font='40px "Songti SC",serif';c.fillText('寄自  '+gift.from,204,465,510)});
 if(envelope.material.map)envelope.material.map.dispose();envelope.material.map=texture(paper);envelope.material.needsUpdate=true
}
function makeBook(){
 root=group(scene);const red=lit(0x640e20),gold=lit(0xe1b355,{metalness:.3});
 left=group(root);right=group(root);
 for(let [p,s] of [[left,-1],[right,1]]){
 box(p,s*3.04,-.46,0,6.14,.22,8.68,red,.06);box(p,s*3.04,-.44,0,6.15,.024,8.69,gold);
 for(let i=0;i<7;i++)box(p,s*2.998,-.335+i*.051,0,5.99+Math.random()*.024,.05,8.39+Math.random()*.03,i%2?0xf4dfb5:0xfff3da,.014)
 }
 // The front cover is the underside of the left page stack, not a separate leaf.
 const cover=group(left);cover.rotation.z=pi;
 flat(cover,3.105,.574,0,5.93,8.56,basic(0xffffff,{map:tex.cover}));
 spine=group(root,0,-.58,0);
 box(spine,.012,.59,0,.44,1.18,8.66,red,.19);
 for(let z of [-3.65,-2.7,2.7,3.65])box(spine,.012,.59,z,.46,1.19,.079,gold,.035);
 env=group(root,-.23,.31,2.87);env.rotation.y=.43;
 flat(env,0,-.035,0,5,3.51,basic(0x160a05,{map:tex.drop,transparent:true,opacity:.95,depthWrite:false}));
 envelope=flat(env,0,0,0,4.14,2.76,basic(0xffffff));setLetter();
 glint=halo(cover,3.14,.61,-3.68,1.12,0xffdf89);
 shadow=flat(root,3,-.61,.12,8.7,11.2,basic(0x080301,{map:tex.drop,transparent:true,opacity:.98,depthWrite:false}));
 ribbon=box(root,.15,-.31,4.48,.33,.035,.95,0x901729);ribbon.rotation.y=-.15;
 for(let i=0;i<5;i++)tex['paper'+i]=drawPaper(i);
}
const cache=[];
function spread(i){
 if(cache[i])return cache[i];
 const p=group(root),s={p,i,scenery:group(p),parts:[],halos:[],gifts:[],ticks:[],pages:[],targets:[],events:{},lit:false};
 cache[i]=s;
 for(let side of [-1,1]){
  const geo=new T.PlaneGeometry(6,8.4,32,1),uv=geo.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+(side>0?1:0))/2);
  const o=mesh(p,geo,lit(0xffffff,{map:tex['paper'+i],side:T.DoubleSide}));s.pages.push(o);
 }
 function part(x,z,h=1){const a=group(s.scenery,x,0,z),b=group(a);s.parts.push({x,z,a,b,h});return b}
 function pick(o,id){o.userData.tap=id;s.targets.push(o)}
 function light(p,x,y,z,size,intensity=.6){let o=halo(p,x,y,z,size,0xffba52,intensity);s.halos.push(o);return o}
 function cut(key,x,z,h,angle=0,id=null){
 let b=part(x,z,h),w=h*imgs[key].width/imgs[key].height;
 let g=group(b);g.rotation.y=angle;b.userData.cutout=g;
 const img=mesh(g,new T.PlaneGeometry(w,h),basic(0xffffff,{map:tex[key],side:T.DoubleSide,alphaTest:.44}),0,h/2,0);
 img.rotation.x=-.065;
 const backing=img.clone();backing.material=basic(0xe2c097,{alphaMap:null,map:tex[key],alphaTest:.47,side:T.DoubleSide});backing.position.z=-.045;backing.position.x=.018;g.add(backing);
 if(id)pick(img,id);shade(b,0,0,1.27*w,.35+h*.18,.017,.54);
 if(key==='pine'||key==='tree'){
 let lift=shade(b,.09,-.08,w*1.68,.42+.19*h,.021,.19);lift.rotation.z=.08
 }
 if(key==='lamp')light(g,0,h*.69,.08,h*.88,.87);
 if(['cabin','shop','market'].includes(key)){light(g,0,h*.37,.22,h*.88,.32);light(g,0,.06,.28,h*.86,.27)}
 return {g,b,h,img}
 }
 function pine(x,z,h,d=0){cut('pine',x,z,h,d)}
 function forest(xs){for(let [x,z,h] of xs)pine(x,z,h,.04*Math.sin(x)*3)}
 function giftbox(x,z,size,color,action){
 let b=part(x,z,size),g=group(b),lid=group(g,0,.88,0);g.scale.setScalar(size);g.rotation.y=.19*Math.sin(x*2);
 let ribbon=lit(0xffdf97,{metalness:.23}),paper=lit(0xffffff,{map:tex[color]});
 box(g,0,.42,0,1,.84,1,paper,.025);
 for(let [w,d] of [[.127,1.01],[1.01,.127]])box(g,0,.42,0,w,.85,d,ribbon)
 box(lid,0,0,0,1.07,.18,1.07,paper,.028);
 box(lid,0,.003,0,.127,.194,1.075,ribbon);box(lid,0,.005,0,1.075,.194,.127,ribbon)
 for(let k of [-1,1]){
 const loop=mesh(lid,new T.TorusGeometry(.16,.027,6,24),ribbon,.18*k,.224,0);loop.scale.set(1.32,.59,1);loop.rotation.z=k*.47;
 }dot(lid,0,.16,0,.092,ribbon);
 let glow=light(lid,0,.21,.25,1.32,.54);shade(b,0,0,size*2,size*1.6);
 let data={b,g,lid,action,val:0,on:false,x,z,size,glow};
 pick(g,action);s.gifts.push(data);return data
 }
 for(let k=-4;k<=4;k++){let x=k*1.19+.08;pine(x,-3.46+.15*Math.sin(k*4),1.37+.74*Math.cos(k*6.92+2.7*i),-.06*x)}
 const moon=part(i===2?-2.03:-2.9,-3.79,3.9);moon.visible=i!==1;mesh(moon,new T.PlaneGeometry(1.36,1.36),basic(0xffe7a8,{map:i===4?tex.sun:tex.moon,alphaTest:.36,side:T.DoubleSide}),0,3.34,0);
 light(moon,0,3.34,.08,2.38,.52);
 const fox=(x,z)=>{let f=cut('fox',x,z,1.03,-.05,'fox');s.ticks.push(t=>{f.g.rotation.z=Math.sin(2.4*t)*.025;f.g.position.y=.12*Math.abs(Math.sin(t*6))*Math.max(0,1-(t-(s.events.fox||-9)))})};
 if(i===0){
 forest([[-4,-1.8,3.34],[-3.79,.41,1.81],[3.69,-2.22,3.42],[4,-.22,1.58]]);
 cut('cabin',.58,-1.32,3.93,-.07,'cabin');cut('tree',-2.68,-.31,2.84,.16,'tree');cut('lamp',-1.86,1.04,1.83,.09,'lamp');cut('sleigh',3.25,.67,1.28,-.2,'photo');fox(-1.16,1.66);
 s.main=giftbox(1.45,1.63,.84,'cran','photo');giftbox(2.58,1.18,.49,'green','photo');
 addTrain(s,part,pick,light)
 }else if(i===1){
 forest([[-4.83,-2.18,3.03],[-2.25,-2.53,2.08],[4.4,-1.41,3.14],[2.68,-2.41,2.51]]);
 cut('cabin',-3.35,-1.32,1.94,.24,'cabin');cut('market',.39,-1.14,3.42,0,'strings');cut('stall',3.57,.6,2.09,-.21,'strings');cut('lamp',-4.1,.87,2,.24,'strings');cut('sleigh',2.25,1.91,1.02,-.08,'photo');fox(-1.38,1.57);
 s.main=giftbox(-3.13,2.07,.68,'green','photo');giftbox(-2.51,2.25,.51,'cran','photo');
 const line=part(.001,-2.06,4.28);s.bulbs=[];
 for(let a of [-1,1])rod(line,new T.Vector3(a*4.37,0,0),new T.Vector3(a*4.37,4.32,0),.034,0x744928)
 const pt=x=>new T.Vector3(x*4.37,3.74+.56*x*x,0);
 for(let n=-16;n<=16;n++){
 let v=pt(n/16);if(n>-16)rod(line,pt((n-1)/16),v,.012,0x845233);
 const bulb=dot(line,v.x,v.y-.073,0,n%4?.05:.095,basic(0xffebaf));s.bulbs.push([bulb,light(line,v.x,v.y-.07,.04,.74,.75)]);pick(bulb,'strings')
 }
 const star=mesh(line,new T.PlaneGeometry(.7,.7),basic(0xffdc7d,{map:tex.star,alphaTest:.2,side:T.DoubleSide}),0,3.44,.01);pick(star,'strings')
 }else if(i===2){
 forest([[-4.55,-1.27,3.13],[-3,-1.89,3.86],[-1.25,-2.39,2.28],[2.56,-2.33,3.32],[4.5,-1.5,3.88],[4.6,.5,2.42],[-4.58,1.4,2.2]]);
 cut('deer',.43,-.86,2.92,-.1,'deer');cut('bridge',-1.4,.46,1.54,.07,'fish');cut('lamp',3.63,1.51,1.81);fox(.96,1.55);
 s.main=giftbox(2.38,2.21,.68,'green','photo');
 let water=part(-1.48,1.96);
 for(let j=0;j<10;j++){let p=dot(water,0,0,0,.027,0xbe853c);s.ticks.push(t=>{let age=t-(s.events.fish??-20)-j*.076;p.visible=age>=0&&age<1.8;p.position.set(Math.sin(j*37)*.25,Math.max(.08,1.2-age*age*4),Math.cos(j*9)*.3-.15)})}let zone=flat(water,0,.031,0,2.2,2.4,basic(0xffffff,{transparent:true,opacity:0,depthWrite:false}));pick(zone,'fish');
 for(let k=0;k<5;k++){
 let f=group(water),o=dot(f,0,0,0,.12,0xdc7825);o.scale.set(.56,.24,1.6);
 const tail=mesh(f,new T.ConeGeometry(.094,.138,3),lit(0xb8471b),0,0,.186);tail.rotation.x=-pi/2;
 let r=mesh(water,new T.RingGeometry(.98,1,50),basic(0xffffff,{transparent:true}),0,.068,0);r.rotation.x=-pi/2;
 s.ticks.push(t=>{let u=t-(s.events.fish??-15),rush=u<4?1:0,p=t*(.76+.13*k)+k*1.26;f.position.set(Math.cos(p)*(.23-.11*rush)+.04*k-.08,.066,.34*Math.sin(p)-.53+k*.186);f.rotation.y=-p+pi;f.rotation.z=.15*Math.sin(t*6);r.visible=u>k*.34&&u<k*.34+2.2;let q=(u-k*.34)/2.2;r.scale.setScalar(.02+.84*q);r.material.opacity=clamp(1-q)})
 }
 }else if(i===3){
 forest([[-4.37,-2.06,3.19],[3.8,-2.39,3.12],[4.32,.42,1.7],[-3.09,-1.3,2.42]]);
 cut('shop',.38,-1.54,3.78,-.04,'toy');cut('lamp',-3.87,.44,2.15);cut('soldier',2.54,.99,2.09,-.13,'toy');let h=cut('horse',-.19,1.24,1.72,.1,'toy');s.ticks.push(t=>h.g.rotation.z=.19*Math.sin(t*3.3));
 s.main=giftbox(-2.24,1.72,.84,'cran','toy');giftbox(3.62,1.6,.66,'green','photo');addTrain(s,part,pick,light);
 }else{
 forest([[-4.61,-.86,3.34],[4.41,-.98,3.41],[3,-2.3,2.66],[-3.43,-2.57,2.75],[4.79,1.2,1.92]]);
 cut('cabin',-2.76,-1.3,1.86,.16,'cabin');cut('lamp',-4.07,1.69,1.66);cut('sleigh',-2.85,1.06,1.31,.14,'star');fox(2.07,1.54);
 const tree=cut('tree',.12,-1.41,4.37,0,'star');s.star=light(tree.g,0,4.14,.03,1.86,.62);
 s.main=giftbox(.18,2.03,.87,'cran','star');
 for(let [x,z,h] of [[-1.51,1.84,.67],[-.84,.91,.54],[1.25,1.42,.64],[3.42,2,.66],[4.32,2.22,.43],[-3.84,2.46,.45]])giftbox(x,z,h,x%2>.4?'green':'cran','star')
 }
 if(i!==3){
 const slot=s.main.b;s.photo=mesh(slot,new T.PlaneGeometry(1.77,2.04),basic(0xffffff,{map:tex.photo,side:T.DoubleSide}),0,1.96,0);s.photo.rotation.z=-.061;pick(s.photo,'read')
 }else{s.photo=mesh(s.main.b,new T.PlaneGeometry(1.52,1.58),basic(0xffffff,{map:tex.horse,alphaTest:.45,side:T.DoubleSide}),0,1.65,0);pick(s.photo,'toy')}
 s.photo.visible=false;return s
}
function path(t){
 const a=4.96,b=3.12,r=1.43,dx=a-r,dz=b-r,L=4*(dx+dz)+2*pi*r;
 let l=((t%L)+L)%L;
 for(let k=0;k<4;k++){
 const v=[dx,dz,dx,dz][k],theta=k*pi/2,c=Math.cos(theta),s=Math.sin(theta),w=(k%2?a:b);
 if(l<2*v)return [c*(l-v)+s*w,c*w-s*(l-v),theta];
 l-=2*v;
 if(l<pi*r/2){let ang=theta+l/r;return [c*v+s*(w-r)+r*Math.sin(ang),c*(w-r)-s*v+r*Math.cos(ang),ang]}
 l-=pi*r/2
 }
}
function addTrain(s,part,pick,light){
 const g=part(0,0,.65),L=4*(4.96+3.12-2*1.43)+pi*2*1.43;
 g.userData.track=true;
 const rail=new T.InstancedMesh(new T.BoxGeometry(),lit(0x8a6740),450);g.add(rail);
 let tmp=new T.Object3D(),idx=0;for(let n=0;n<150;n++){let [x,z,a]=path(n*L/150);tmp.rotation.y=a;
 for(let k of [-1,0,1]){tmp.position.set(x+k*.16*Math.sin(a),k?.064:.043,z+k*.16*Math.cos(a));tmp.scale.set(k?.202:.071,.036,k?.035:.54);tmp.updateMatrix();rail.setMatrixAt(idx++,tmp.matrix)}
 }
 const brass=lit(0xf6c466,{metalness:.35}),iron=lit(0x332526);
 for(let n=0;n<4;n++){
 const o=group(g),paint=lit(n%2?0x8d181b:0x115045);pick(o,'train');
 box(o,0,.21,0,1.06,.12,.49,paint,.025);
 box(o,0,.25,0,1.07,.026,.502,brass);
 for(let a of [-.35,.35])for(let d of [-1,1]){
 let wh=mesh(o,new T.CylinderGeometry(.129,.129,.08,16),iron,a,.178,d*.212);wh.rotation.x=pi/2;dot(o,a,.18,d*.25,.067,brass)
 }
 if(!n){
 const boiler=mesh(o,new T.CylinderGeometry(.187,.187,.65,16),paint,.14,.46,0);boiler.rotation.z=pi/2;
 box(o,-.32,.49,0,.36,.51,.45,paint);box(o,-.32,.592,0,.23,.184,.457,basic(0xffd488));box(o,-.32,.78,0,.51,.084,.58,0xb42c25,.03);
 mesh(o,new T.CylinderGeometry(.104,.073,.24,14),iron,.31,.715,0);dot(o,.49,.46,0,.11,basic(0xffefab));light(o,.52,.48,0,.8);
 s.engine=o;
 for(let x of [-.09,.12,.37]){let band=mesh(o,new T.TorusGeometry(.187,.015,7,18),brass,x,.46,0);band.rotation.y=pi/2}
 mesh(o,new T.CylinderGeometry(.123,.123,.042,14),brass,.31,.836,0);
 for(let j=0;j<6;j++){
 const puff=halo(o,0,0,0,.34,0xfff8ed,.43);
 s.ticks.push(t=>{let f=(t*.66+j/6)%1;puff.position.set(.31-f*.82,.92+.83*f,0);puff.scale.setScalar(.18+.56*f);puff.material.opacity=.66*(1-f)})
 }
 }else{box(o,0,.44,0,.89,.39,.421,paint);for(let j=-1;j<=1;j++)box(o,j*.26,.491,0,.173,.17,.432,basic(0xffe097));box(o,0,.673,0,1,.096,.56,0xfff1d7,.046)}
 for(let sign of [-1,1]){
 box(o,0,.27,sign*.251,.99,.018,.018,brass);
 const link=box(o,0,.17,sign*.298,.72,.028,.025,brass);s.ticks.push(t=>{link.position.x=.049*Math.sin(t*8.99);link.position.y=.175+.049*Math.cos(t*8.99)})
 }
 s.ticks.push(t=>{const [x,z,a]=path(t*1.16-n*1.17+3); o.position.set(x,0,z);o.rotation.y=a})
 }
}
// Integrate the changing angle across a sheet, keeping each strip the same length.
// Adapted from xenogenesis13's shanhe-zhezhi-popup-book (MIT, see CREDITS.txt).
function fold(s,dir,t){
 let bends=[],x=0,y=.011,angle=0;
 const a=ease(t)*pi,curl=.58*Math.sin(pi*t)*Math.cos(pi*t);
 for(let j=0;j<=32;j++){
 angle=clamp(a+curl*(j/32)**1.14,0,pi);
 if(j){x+=Math.cos(angle)*.1875;y+=Math.sin(angle)*.1875}
 bends.push({x,y,angle})
 }
 const moving=dir!==0;
 for(let k=0;k<2;k++){
 const side=k*2-1,o=s.pages[k],bend=side===dir&&moving,geo=o.geometry,attr=geo.attributes.position;
 o.frustumCulled=false;
 for(let j=0;j<=32;j++){
 let n=side===1?j:32-j,v=bends[n],d=bend?dir*Math.sin(v.angle)*.003:0;
 let px=bend?v.x*dir-d:n*.1875*side,py=bend?v.y+.014+.003*Math.cos(v.angle):.011;
 attr.setXYZ(j,px,py,-4.2);attr.setXYZ(j+33,px,py,4.2)
 }
 attr.needsUpdate=true;geo.computeVertexNormals();
 }
 for(let {a,b,x,z,h} of s.parts){
 let bend=moving&&x*dir>0;
 let open=dir?ease(1-t*(bend?2.02:1.67)):1;
 a.visible=open>.009;
 if(b.userData.track){a.visible=open>.86;b.scale.y=clamp((open-.86)/.14);continue}
 if(bend){
 const j=Math.min(31,Math.floor(Math.abs(x)/.1875)),l=bends[j],r=bends[j+1],u=Math.abs(x)/.1875-j;
 a.position.set(dir*mix(l.x,r.x,u),mix(l.y,r.y,u)+.016,z);a.rotation.z=dir*mix(l.angle,r.angle,u)
 }else{a.position.set(x,.015,z);a.rotation.z=0}
 b.rotation.x=-(1-open)*.92*(z<-1.8?-1:1);b.scale.set(.91+.09*open,open,.68+.32*open);
 }
}
function drawScene(s,t,dt){
 s.ticks.forEach(fn=>fn(t));
 for(let [j,o] of s.halos.entries())o.material.opacity=o.userData.light*(.89+.11*Math.sin(t*2+j*1.71));
 if(s.bulbs){for(let [k,[b,l]] of s.bulbs.entries()){let f=.3+.7*Math.pow(.5+.5*Math.sin(t*3-k*.43),2);if(s.lit)f=1+.62*Math.sin(t*6-k*.51);l.material.opacity=f;b.scale.setScalar(.72+f*.6);b.position.y=3.667+.56*((k-16)/16)**2+(s.lit?.08*Math.sin(k+t*4):0)}}
 if(s.star&&s.lit){s.star.material.opacity=1.6;s.star.scale.setScalar(3.8+Math.sin(t*4)*.65)}
 for(let g of s.gifts){
 g.val+=clamp((g.on?1:0)-g.val,-dt*1.7,dt*1.2);
 let v=ease(g.val);
 g.lid.position.set(.93*v,.88+.43*Math.sin(pi*v)-.71*v,-.08*v);g.lid.rotation.z=-1.35*v;g.lid.rotation.y=.33*v;
 g.glow.material.opacity=.43+.34*Math.sin(t*3);
 if(g===s.main){
 let f=ease((v-.21)/.79);s.photo.visible=f>.012;s.photo.scale.setScalar(f);
 s.photo.position.y=.5+f*(s.i===3?1.13:1.4)+.03*Math.sin(2*t);s.photo.rotation.z=s.i===3?-.17*Math.sin(t*4):-.046
 }}
}
function ui(){
 stage.classList.toggle('reading',page>=0);stage.classList.toggle('zoom',!!focus||zoom>1.13||Math.abs(yaw)>.16||Math.abs(tilt)>.13);
 if(page<0)return;
 const [title,info,cta]=meta[page];
 $('#roman').textContent='CHAPTER '+roman[page];$('h1').innerHTML=title.replace(/ (.*)/,' <em>$1</em>');$('#intro').textContent=info;
 dots.forEach((d,i)=>d.classList.toggle('current',i===page));
 $('#next').disabled=page===4;$('#prev').setAttribute('aria-label',page===0?'返回封面':'上一页');
 let a=cta;if(focus?.id==='train')a='拆开礼物';if(active.lit&&page===1)a='打开礼物';if(page===2&&active.events.fish)a='再喂一次小鱼';if(active.main.on)a=page===3?'收起木马':page===4?'展开信件':'查看纪念照';
 $('#action span').textContent=a
}
function wide(){if(active&&page!==4)active.main.on=false;focus=null;yaw=0;tilt=0;zoom=1;ui()}
function go(n){
 if(trans||n===page||n< -1||n>4)return;
 if(autoSound){autoSound=false;music(true)}
 chime(0);wide();stage.classList.add('turning');
 if(active){for(let g of active.gifts)g.on=false}
 other=n>=0?spread(n):null;
 if(other){other.p.visible=true;other.lit=false;other.events={};for(let g of other.gifts)g.on=false,g.val=0}
 const isCover=page<0||n<0;
 if(isCover)fold(other||active,0,0);
 trans={start:time,from:page,to:n,dur:isCover?coverDuration:1.42}
}
function closedness(progress,book){
 const {envelope:lift,hinge:open,rise}=coverPose(progress);
 poseLeftHalf(left,open);
 spine.scale.y=1-.62*ease(open*2);
 glint.visible=open<.12;
 env.visible=lift<1;
 env.position.set((camera.aspect<.81?.51:-.23)-lift*5,.66+lift*3,(camera.aspect<.81?2.55:2.87)+lift*5);
 ribbon.visible=open>.85;shadow.scale.x=1+open*.84;shadow.position.x=3-3*open;
 $('#forest').style.opacity=ease(open*1.24);
 if(book){
  // The spread can be cached or belong to any chapter on the way back.
  book.p.visible=open>0;
  const inside=book.pages[0];
  inside.position.copy(left.position);
  inside.rotation.copy(left.rotation);
  book.scenery.visible=open===1&&rise>0;
  for(const {b,z} of book.parts){
   const cutout=b.userData.cutout;
   if(cutout)cutout.rotation.x=(1-rise)*(z<-1.8?1:-1)*.82;
   b.scale.y=rise;
  }
  if(progress===0){
   // Restore the cached spread for a later ordinary page turn.
   inside.position.set(0,0,0);inside.rotation.z=0;
   book.scenery.visible=true;
   for(const {b} of book.parts){
    if(b.userData.cutout)b.userData.cutout.rotation.x=0;
    b.scale.y=1;
   }
  }
 }
 return open
}
function tickTurn(){
 if(!trans)return page<0?0:1;
 let {start,from,to,dur}=trans,k=clamp((time-start)/dur),open=1;
 if(from<0||to<0){
 open=closedness(from<0?k:1-k,from<0?other:active)
 }else{
 const dir=Math.sign(to-from);fold(active,dir,k);fold(other,-dir,1-k);
 }
 if(k===1){
 if(active)active.p.visible=false;
 page=to;active=other;other=null;trans=null;
 if(active){active.p.visible=true;fold(active,0,0);active.pages.forEach(o=>o.visible=true)}
 stage.classList.remove('turning');ui()
 }
 return open
}
const particles=[];
function burst(pos,n=60){
 let v=pos.clone();root.localToWorld(v);v.project(camera);
 for(let i=0;i<n;i++){let a=Math.random()*pi*2,d=28+Math.random()*181;particles.push({x:(v.x+1)*innerWidth*.5,y:(1-v.y)*innerHeight*.5,vx:d*Math.cos(a),vy:d*Math.sin(a)-60,born:time,len:.7+Math.random()})}
}
function act(id,obj){
 if(trans||!active)return;
 let s=active,g=s.main;
 if(id==='read'){if(page===4){letter();return} $('#portrait').src=gift.photo||art.sample;$('figcaption').textContent='For  '+gift.to;finale.classList.add('only');finale.showModal();return}
 if(id==='star'&&g.on){letter();return}
 if(id==='photo'&&page===3){id='toy'}
 if(id==='photo'&&g.on){act('read');return}
 chime(1);
 let x=0,y=1.4,z=0,dist=8.9;
 if(obj){let v=root.worldToLocal(obj.getWorldPosition(new T.Vector3()));x=v.x;y=Math.max(1,v.y);z=v.z}
 if(['photo','toy','star'].includes(id)){
 if(id==='toy'&&g.on){g.on=false;wide();return}
 x=g.x;y=1.59;z=g.z;g.on=true;s.lit=true;dist=7.14;
 if(id==='star'){dist=8.8;burst(new T.Vector3(.12,4.2,-1.41),112)}
 burst(new T.Vector3(x,1,z))
 }else if(id==='strings'){s.lit=true;x=.1;y=2.01;z=-1.14;dist=12.8;burst(new T.Vector3(0,3.44,-2))}
 else if(id==='fish'){x=-1.43;z=1.36;y=.44;dist=6.87}
 else if(id==='train'){dist=8.4;y=.85}
 else if(!obj)return;
 s.events[id]=time;focus={id,x,y,z,dist};yaw=0;tilt=0;zoom=1;ui()
}
function action(){
 if(!active||trans)return;
 let id=['train','strings','fish','toy','star'][page];
 if(page===0&&(focus?.id==='train'||active.main.on)||page===1&&active.lit||active.main.on&&page===2)id='photo';
 act(id)
}
function moveCamera(open,dt){
 const ar=camera.aspect,port=ar<.81;
 let d0=Math.max(20.65,18.25/ar),d1=Math.max(18.3,(port?22.7:24.4)/ar+2.2);
 let u=ease(open),dist=mix(d0,d1,u),elev=mix(1.095,port?.585:.445,u),az=mix(.235,-.046,u);
 let at=new T.Vector3((port?2.05:2.43)*(1-u),1.20*u,.81*(1-u));
 if(trans)dist+=Math.sin(pi*clamp((time-trans.start)/trans.dur))*1.6;
 // Make room for the outer corner as the full cover passes through vertical.
 if(trans&&(trans.from<0||trans.to<0)){
  const k=clamp((time-trans.start)/trans.dur);
  const t=trans.from<0?k:1-k;
  const lift=Math.sin(pi*clamp((t-.05)/.68))**2;
  at.y+=1.75*lift*Math.cos(elev);
  at.z-=1.75*lift*Math.sin(elev);
  dist+=2.8*lift;
 }
 if(page>=0&&!trans){
 az+=yaw+Math.sin(time*.32)*.038;elev+=tilt;dist/=zoom;
 if(focus){let {x,y,z,id}=focus;if(id==='train'){x=active.engine.position.x;z=active.engine.position.z;az+=x*.11}
 at.set(x,y,z);elev=(id==='fish'?.71:id==='train'?.33+.98*ease((.15-z)/3.1):.29)+tilt;dist=focus.dist*Math.max(1,.80/ar)/zoom}
 }
 elev=clamp(elev,.135,1.35);
 const dir=new T.Vector3(Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev));
 let coeff=!last?1:1-Math.exp(-dt*(trans?9:4.6));
 camAt.lerp(at,coeff);camPos.lerp(dir.multiplyScalar(dist).add(at),coeff);
 camera.position.copy(camPos);camera.lookAt(camAt)
}
const flakes=Array.from({length:255},()=>({x:Math.random(),y:Math.random(),r:Math.random()**3*2.5+.42,o:Math.random()*.52+.2}));
function weather(dt){
 let w=innerWidth,h=innerHeight;ctx.clearRect(0,0,w,h);ctx.fillStyle='#fffdfa';
 for(let f of flakes){
 f.y=(f.y+(12+f.r*15)*dt/h)%1;const x=f.x*w+Math.sin(f.r*70+time*.51)*27,y=f.y*h;
 ctx.globalAlpha=f.o*(Math.abs(x/w-.5)<.26&&y/h>.16&&y/h<.79?.42:1);
 if(f.r>2){ctx.globalAlpha*=.57;ctx.drawImage(imgs.flake,x-f.r*3,y-f.r*3,f.r*6,f.r*6)}
 else{ctx.beginPath();ctx.arc(x,y,f.r,0,pi*2);ctx.fill()}
 }
 for(let j=particles.length-1;j>=0;j--){let f=particles[j],u=time-f.born;if(u>f.len){particles.splice(j,1);continue}
 let x=f.x+f.vx*u,y=f.y+f.vy*u+90*u*u;ctx.globalAlpha=(1-u/f.len)*(.7+.28*Math.sin(12*u+j));ctx.drawImage(imgs.spark,x-10,y-10,20,20)}
 if(page<0&&!trans){
 let pt=new T.Vector3();glint.getWorldPosition(pt);pt.project(camera);let w1=23+9*Math.sin(time*2);
 ctx.globalAlpha=.82;ctx.drawImage(imgs.spark,(pt.x+1)*w*.5-w1,(1-pt.y)*h*.5-w1,2*w1,2*w1)
 }
 ctx.globalAlpha=1
}
function resize(){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h)));
 renderer.setPixelRatio(d);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 snow.width=w*d;snow.height=h*d;ctx.setTransform(d,0,0,d,0,0);last=0
}
let tour=null;
const steps=[
 [0,()=>go(0)],[4,()=>act('photo')],[8,wide],[10,()=>act('train')],[16,wide],
 [18,()=>go(1)],[21,()=>act('strings')],[25,wide],[28,()=>go(2)],
 [31,()=>act('fish')],[35,wide],[39,()=>go(3)],[42,()=>act('toy')],[47,wide],
 [50,()=>go(4)],[55,()=>act('star')],[60,()=>{stopTour();letter()}]
];
function stopTour(){
 tour=null;$('#tour').classList.remove('playing');$('#tour span').textContent='自动翻阅';$('#tour').setAttribute('aria-label','自动翻阅')
}
$('#tour').onclick=()=>{
 if(tour){stopTour();return}if(trans)return;
 let step=page<0?0:steps.findIndex(([t])=>t===[0,18,28,39,50][page])+1;
 wide();if(active){active.main.on=false;active.lit=false}
 tour={step,start:time-(step?steps[step-1][0]+1.35:0)};
 $('#tour').classList.add('playing');$('#tour span').textContent='停止翻阅';$('#tour').setAttribute('aria-label','停止翻阅')
};
stage.addEventListener('pointerdown',e=>{if(tour&&!e.target.closest('#tour,#music,#full'))stopTour()},true);
stage.addEventListener('click',e=>{if(tour&&!e.target.closest('#tour,#music,#full'))stopTour()},true);
window.addEventListener('keydown',()=>{if(tour)stopTour()},true);
canvas.addEventListener('wheel',()=>{if(tour)stopTour()});

function frame(now){
 const dt=last?Math.min(.077,(now-last)/1000):.016;time+=dt;
 if(tour&&!trans&&time-tour.start>=steps[tour.step][0])steps[tour.step++][1]();
 let open=tickTurn();if(!trans&&page<0)closedness(0);glint.material.opacity=.58+.32*Math.sin(time*2);
 if(active)drawScene(active,time,dt);if(other)drawScene(other,time,dt);
 moveCamera(open,dt);last=now;renderer.render(scene,camera);weather(dt);
 requestAnimationFrame(frame)
}
function pickAt(x,y){
 if(!active||trans)return;
 cursor.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(cursor,camera);
 for(let {object} of ray.intersectObjects(active.targets,true)){
 if(!object.visible)continue;
 while(object&&!object.userData.tap)object=object.parent;
 if(object)return object
 }
}
function hit(x,y){
 if(trans)return;
 if(page<0){go(0);return}
 const o=pickAt(x,y);
 if(o){act(o.userData.tap,o);return}
 if(focus){wide();return}
 if(y>innerHeight*.61)go(page+(x>innerWidth/2?1:-1))
}
let fingers=new Map(),gap=0;
const separation=()=>{let [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=fingers.size>1?50:0;if(fingers.size===2)gap=separation()};
canvas.onpointermove=e=>{
 let a=fingers.get(e.pointerId);if(!a){canvas.style.cursor=page<0||pickAt(e.clientX,e.clientY)?'pointer':'grab';return}
 let dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;moved+=Math.hypot(dx,dy);
 if(trans||page<0||moved<5)return;
 if(fingers.size===2){const g=separation();zoom=clamp(zoom*g/Math.max(gap,1),.86,2.1);gap=g}
 else{yaw=clamp(yaw-dx*.005,-.95,.95);tilt=clamp(tilt+dy*.004,-.24,.65)}ui()
};
canvas.onpointerup=e=>{fingers.delete(e.pointerId);if(moved<6)hit(e.clientX,e.clientY)};
canvas.onpointercancel=e=>fingers.delete(e.pointerId);
canvas.onwheel=e=>{if(page<0||trans)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0016),.85,2.1);ui()};
let track=new Audio(),draftSong='',draftName='';
track.loop=true;track.volume=.52;
function music(on){autoSound=false;$('#music').classList.toggle('on',on);$('#music').setAttribute('aria-label',on?'关闭音乐':'开启音乐');if(!on){mute();track.pause();return}
 if(gift.audio){
  mute();if(track.getAttribute('src')!==gift.audio)track.src=gift.audio;
  track.play().catch(()=>{if($('#music').classList.contains('on'))sound()})
 }else{track.pause();sound()}}
$('#music').onclick=()=>music(!$('#music').classList.contains('on'));
$('#open').onclick=()=>go(0);$('#prev').onclick=()=>go(page-1);$('#next').onclick=()=>go(page+1);$('#home').onclick=()=>go(-1);$('#wide').onclick=wide;$('#action').onclick=action;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#full').hidden=true}};
if(!document.fullscreenEnabled)$('#full').style.display='none';
for(let i=0;i<5;i++){let b=document.createElement('button');b.title=meta[i][0];b.setAttribute('aria-label','第'+(i+1)+'章 '+b.title);b.onclick=()=>go(i);$('#dots').append(b);dots.push(b)}
window.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.key==='ArrowRight')go(page+1);if(e.key==='ArrowLeft')go(page-1);
 if(e.key==='Escape'){if(focus||zoom!==1||tilt||yaw)wide();else go(-1)}
 if((e.key==='Enter'||e.key===' ')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();page<0?go(0):action()}
}
const form=$('#form'),editor=$('#editor'),finale=$('#finale');
let draft='';
function letter(){
 finale.classList.remove('only');
 $('#portrait').src=gift.photo||art.sample;$('figcaption').textContent='For  '+gift.to;
 $('h3').textContent=gift.to+'，';$('#note').textContent=gift.msg;$('#sign').textContent='—— '+gift.from;
 $('section strong').textContent=gift.time;$('section em').textContent=gift.date.replaceAll('-',' · ');
 chime(1);finale.showModal()
}
$('#replay').onclick=()=>{finale.close();go(-1)};
for(let d of [editor,finale]){d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}}
$('#edit').onclick=()=>{if(trans)return;for(let key of ['to','from','date','time','msg'])form.elements[key].value=gift[key];draftSong=gift.audio||'';draftName=gift.songName||'';$('#audioFile').value='';$('#resetSong').textContent=draftSong?'恢复默认':'音乐盒';draft=gift.photo;$('#feedback').textContent='';$('#thumb').src=draft||art.sample;$('#picture').value='';editor.showModal()};
$('#resetSong').onclick=()=>{draftName='';draftSong='';$('#audioFile').value='';$('#resetSong').textContent='音乐盒';$('#feedback').textContent='已选择内置音乐盒，保存后生效。'};
$('#audioFile').onchange=e=>{
 let f=e.target.files[0];if(!f)return;
 if(f.size>10*1024*1024||!f.type.startsWith('audio/')){$('#feedback').textContent='请选择 10 MB 以内的音频文件。';e.target.value='';return}
 const reader=new FileReader();reader.onload=()=>{draftSong=reader.result;draftName=f.name;$('#feedback').textContent='已选择 '+f.name;$('#resetSong').textContent='恢复默认'};
 reader.onerror=()=>$('#feedback').textContent='无法读取音频。';reader.readAsDataURL(f)
};
function imageLoad(url){return new Promise((ok,no)=>{let img=new Image();img.onload=()=>ok(img);img.onerror=no;img.src=url})}
$('#picture').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;let url=URL.createObjectURL(f);
 try{
 for(let b of form.querySelectorAll('[type=submit]'))b.disabled=true;
 let im=await imageLoad(url);let d=Math.min(im.width,im.height);
 draft=buffer(900,900,c=>c.drawImage(im,(im.width-d)/2,(im.height-d)/2,d,d,0,0,900,900)).toDataURL('image/jpeg',.93);
 $('#thumb').src=draft;$('#feedback').textContent=''
 }catch{$('#feedback').textContent='这张照片无法读取，请换一张 JPG 或 PNG。'}
 finally{URL.revokeObjectURL(url);for(let b of form.querySelectorAll('[type=submit]'))b.disabled=false}
}
function refreshPhoto(im){
 const paper=buffer(600,690,c=>{c.fillStyle='#fff9e7';c.fillRect(0,0,600,690);c.drawImage(im,21,21,558,558);c.fillStyle='#694c38';c.textAlign='center';c.font='italic 40px Georgia, "Songti SC", serif';c.fillText('For  '+gift.to,300,643,530)});
 if(tex.photo)tex.photo.dispose();tex.photo=texture(paper);
 for(let s of cache)if(s&&s.i!==3)s.photo.material.map=tex.photo
}
form.onsubmit=async e=>{
 e.preventDefault();let data=Object.fromEntries(new FormData(form));const exporting=e.submitter?.name==='export';
 if(!data.to.trim()||!data.from.trim()||!data.msg.trim()){$('#feedback').textContent='请填写称呼、署名和信件内容。';return}
 gift={...data,photo:draft,audio:draftSong,songName:draftName};if($('#music').classList.contains('on'))music(true);let saved=false;
 try{if(!embedded){localStorage.setItem(src,JSON.stringify(gift));saved=true}}catch{}
 setLetter();refreshPhoto(await imageLoad(draft||art.sample));
 if(exporting){
 const clean=original.replace('<script id="personal" type="application/json">'+$('#personal').textContent+'</script>',()=>'<script id="personal" type="application/json">'+JSON.stringify(gift).replaceAll('<','\\u003c')+'</script>');
 const a=document.createElement('a');a.download='Christmas - '+gift.to+'.html';a.href=URL.createObjectURL(new Blob([clean],{type:'text/html;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 $('#feedback').textContent='已生成独立网页，包含你选择的照片和信件。';return
 }
 if(!saved){const tip=document.createElement('div');tip.className='tip';tip.textContent='本次预览已更新。请导出文件以保留修改。';stage.appendChild(tip);setTimeout(()=>tip.remove(),4200)}
 editor.close();if(page>=0)go(-1)
}

function makeTextures(){
 tex.shade=radial([[0,'#fff'],[.38,'#ffffffa1'],[1,'#ffffff00']]);tex.glow=radial([[0,'#fff'],[.15,'#ffffffe5'],[.4,'#ffffff48'],[1,'#ffffff00']]);
 imgs.flake=tex.glow.image;
 tex.drop=texture(buffer(480,480,g=>{g.fillStyle='white';g.filter='blur(20px)';g.fillRect(49,49,382,382)}));
 function star(c,n){c.beginPath();for(let i=0;i<n*2;i++){let a=pi*i/n-pi/2,r=i%2?19:62;c.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}c.closePath();c.fill()}
 imgs.spark=buffer(128,128,c=>{c.fillStyle='#ffe09b';c.shadowColor='#ffcb5c';c.shadowBlur=23;star(c,4);c.fillStyle='white';c.translate(32,32);c.scale(.5,.5);star(c,4)});
 tex.star=texture(buffer(128,128,c=>{c.fillStyle='white';star(c,5)}));
 for(let k of ['sun','moon'])tex[k]=texture(buffer(256,256,c=>{c.fillStyle='white';c.beginPath();c.arc(128,128,122,0,2*pi);c.fill();if(k==='moon'){c.globalCompositeOperation='destination-out';c.beginPath();c.arc(175,94,113,0,pi*2);c.fill()}}));
 for(let k of ['cran','green'])tex[k]=texture(buffer(256,256,c=>{c.fillStyle=k==='cran'?'#b02321':'#1d5947';c.fillRect(0,0,256,256);c.fillStyle='#ffdda5';c.font='26px Georgia';for(let x=0;x<5;x++)for(let y=0;y<5;y++)c.fillText((x+y)%2?'✧':'❄',x*51+14,y*51+34)}))
}
async function init(){
 scene=new T.Scene();camera=new T.PerspectiveCamera(32,1,.1,150);
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 resize();window.addEventListener('resize',resize);
 scene.add(new T.HemisphereLight(0xf0f6ff,0xf3edf3,1.96));const key=new T.DirectionalLight(0xfff8eb,1.46);key.position.set(-3,9,6);scene.add(key);
 for(let name of ['desk','forest'])$('#'+name).style.backgroundImage='url('+art[name]+')';
 await Promise.all(Object.entries(art).map(async ([key,url])=>{if(key==='desk'||key==='forest')return;imgs[key]=await imageLoad(url);tex[key]=texture(imgs[key])}));
 makeTextures();refreshPhoto(gift.photo?await imageLoad(gift.photo):imgs.sample);makeBook();closedness(0);ui();frame(performance.now());$('#loading').classList.add('gone')
}
init().catch(e=>{console.error(e);$('#loading p').textContent='立体书未能打开，请使用支持 WebGL 2 的新版浏览器。'})
