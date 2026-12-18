const {PNG}=require("pngjs"),fs=require('fs'),jpeg=require('jpeg-js');
const dir=process.argv[2]+'/';
const get=id=>PNG.sync.read(fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.includes(id))));
const photo=(id,key)=>{const p=get(id);fs.writeFileSync('assets/'+key+'.jpg',jpeg.encode(p,key==='cover'?94:89).data)}
function cut(p,key,x1,y1,x2,y2){
 const s=p.width/430,x=Math.round(x1*s),y=Math.round(y1*s),w=Math.round(x2*s)-x,h=Math.round(y2*s)-y;
 const out=new PNG({width:w,height:h});PNG.bitblt(p,out,x,y,w,h,0,0);
 let l=w,r=0,t=h,b=0;
 let tags=new Int32Array(w*h),max=0,main=0;
 for(let i=0;i<w*h;i++)if(!tags[i]&&out.data[i*4+3]>90){
  let stack=[i],n=0;tags[i]=i+1;
  while(stack.length){
   let k=stack.pop();n++;
   for(let j of [k+1,k-1,k+w,k-w])if(j>=0&&j<w*h&&!tags[j]&&out.data[j*4+3]>90){tags[j]=i+1;stack.push(j)}
  }
  if(n>max){max=n;main=i+1}
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=j*w+i;if(tags[k]!==main){if(![k+1,k-1,k+w,k-w].some(q=>tags[q]===main))out.data[4*k+3]=0;continue}
 l=Math.min(l,i);r=Math.max(r,i);t=Math.min(j,t);b=Math.max(b,j)}
 const o=new PNG({width:r-l+5,height:b-t+5});PNG.bitblt(out,o,l,t,r-l+1,b-t+1,2,2);console.log(key,o.width,o.height);
 fs.writeFileSync('assets/'+key+'.png',PNG.sync.write(o))
}
photo("adcb69","cover");photo("892f4b","desk");photo("fe2dae","forest")
let a=get("5b4837"),b=get("9a3556");
for(let q of [['cabin',0,0,214,213],['market',214,0,430,213],['shop',0,214,214,430],['tree',214,212,430,430]]) cut(a,...q);
for(let q of [['pine',0,0,142,144],['fox',146,0,280,145],['deer',290,0,430,146],['lamp',0,143,132,281],['sleigh',137,145,283,270],['bridge',283,150,430,270],['horse',0,280,146,430],['soldier',160,272,270,430],['stall',281,273,430,430]])cut(b,...q);
photo("93cbbd","letter");photo("54ef91","sample")
