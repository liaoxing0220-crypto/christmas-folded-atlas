let ac,gain,interval,n=0,next=0;
function note(key,start,duration,volume){
 const osc=ac.createOscillator(),v=ac.createGain();osc.type='sine';osc.frequency.value=440*2**((key-69)/12);
 v.gain.setValueAtTime(0,start);v.gain.linearRampToValueAtTime(volume,start+.018);v.gain.exponentialRampToValueAtTime(.0001,start+duration);
 osc.connect(v).connect(gain);osc.start(start);osc.stop(start+duration+.1)
}
const chords=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,62],[40,47,55,62],[45,52,60,64],[41,48,57,64],[43,50,59,65]];
const tune=[76,79,83,81,79,76,74,72,72,76,79,83,81,76,74,71,72,74,76,79,81,84,83,79,76,74,72,69,71,74,76,79];
function tick(){while(next<ac.currentTime+.22){
 let c=chords[Math.floor(n/8)%8];if(n%8===0)c.forEach((k,i)=>note(k,next+i*.04,3.4,.037));
 if(n%2===0){let k=tune[n/2%32];note(k,next,1.94,.039);note(k+12,next,.7,.009)}
 else note(c[(n%8+1)/2%4]+12,next,1.4,.018);
 next+=.396;n++}}
export function sound(){try{if(!ac){ac=new AudioContext();gain=ac.createGain();gain.connect(ac.destination)}ac.resume();gain.gain.setTargetAtTime(.65,ac.currentTime,.08);next=ac.currentTime+.05;clearInterval(interval);interval=setInterval(tick,90);tick()}catch{}}
export function mute(){if(ac){gain.gain.setTargetAtTime(0,ac.currentTime,.06);clearInterval(interval)}}
export function chime(i){if(ac)(i?[79,83,86,91]:[72,79]).forEach((k,j)=>note(k,ac.currentTime+j*.09,1.25,.044))}
