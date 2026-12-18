import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
function json(id){return JSON.parse(html.split('<script id="'+id+'" type="application/json">')[1].split('</script>')[0])}
const files=json('assets'),gift=json('personal');
assert.equal(Object.keys(files).length,18);
for(const [key,url] of Object.entries(files)){
 const [meta,bytes]=url.split(',');
 assert.match(meta,/^data:image\/(png|jpeg);base64$/);
 const image=Buffer.from(bytes,'base64');
 assert.ok(image.equals(fs.readFileSync('assets/'+key+(meta.includes('png')?'.png':'.jpg'))))
}
if(gift){assert.ok(gift.to && gift.msg && gift.date);if(gift.photo)assert.ok(gift.photo.startsWith('data:image/jpeg;base64,'))}
assert.ok(!/<script[^>]* src=|<link[^>]* href="https?:/.test(html));
new Script(html.split('<script>')[1].split('</script>')[0]);
console.log('Verified embedded resources and script syntax.');

import {Group,Vector3} from 'three';
import {coverPose,poseLeftHalf,coverDuration} from './cover-motion.mjs';
const half=new Group();
assert.deepEqual(coverPose(0),{envelope:0,hinge:0,rise:0});
assert.deepEqual(coverPose(1),{envelope:1,hinge:1,rise:1});
assert.ok(coverDuration<4,'Finish opening before the first auto-tour action');
for(const direction of [1,-1]){
 let prev=direction===1?0:1;
 for(let i=0;i<=1000;i++){
  const k=direction===1?i/1000:1-i/1000;
  const {envelope,hinge,rise}=coverPose(k);
  assert.ok(hinge===0||envelope===1,'The envelope must clear the cover before it moves');
  assert.ok(hinge===1||rise===0,'The scenery must stay folded until both pages are flat');
  assert.ok(direction*(rise-prev)>=0);
  prev=rise;
  poseLeftHalf(half,hinge);
  const edge=half.localToWorld(new Vector3(0,.011,0));
  const outer=half.localToWorld(new Vector3(-6,.011,0));
  assert.ok(edge.distanceTo(new Vector3(0,.011,0))<1e-8);
  assert.ok(outer.y>=edge.y-1e-8);
  if(rise>0)assert.ok(outer.distanceTo(new Vector3(-6,.011,0))<1e-8);
 }
}
console.log('Verified cover clearance and spine alignment in both directions.');
