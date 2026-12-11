(function(root){'use strict';
const tracks=['audio/music-desert-city.mp3','audio/music-blue-courtyard.mp3','audio/music-golden-arcade.mp3'];
const KEY='alqannas.music.last.v1', VOLUME=.16, FADE=1.35;
function create(){
 let active=null,incoming=null,running=false,muted=false,selection=-1,transitionFailed=false;
 function choose(){
  let previous=selection;
  try{if(previous<0){const saved=localStorage.getItem(KEY);if(saved!==null&&/^[0-2]$/.test(saved))previous=+saved;}}catch(_){}
  return previous<0?Math.floor(Math.random()*tracks.length):(previous+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length;
 }
 function remember(deck){selection=deck.index;try{localStorage.setItem(KEY,String(selection));}catch(_){} }
 function play(deck,failed){
  if(!deck?.el.paused||deck.pending)return;
  try{const p=deck.el.play();if(p?.then){deck.pending=true;p.then(()=>{deck.pending=false;if(!running)deck.el.pause();},()=>{deck.pending=false;failed?.();});}}catch(_){failed?.();}
 }
 function make(index,volume){const el=new Audio(tracks[index]);el.preload='auto';el.volume=volume;el.muted=muted;
  const deck={el,index,pending:false};
  el.addEventListener('timeupdate',()=>{if(active===deck)advance();});
  el.addEventListener('ended',()=>{if(active===deck&&running)promote();});
  return deck;
 }
 function promote(){
  const old=active;old?.el.pause();active=incoming;incoming=null;
  if(!active){try{active=make(choose(),VOLUME);}catch(_){return;}}
  active.el.volume=VOLUME;transitionFailed=false;remember(active);if(running)play(active);
 }
 function advance(){
  if(!running||!active)return;
  const a=active.el,left=a.duration-a.currentTime;
  if(left>FADE||!Number.isFinite(left))return;
  if(!incoming&&!transitionFailed){
   try{incoming=make(choose(),0);const next=incoming;play(next,()=>{if(incoming===next){incoming=null;transitionFailed=true;}});}catch(_){transitionFailed=true;}
  }
  // Until deck two is really playing, deck one retains its full volume.
  if(incoming&&!incoming.el.paused&&!incoming.pending){const cross=Math.max(0,Math.min(1,1-left/FADE));a.volume=VOLUME*Math.cos(cross*Math.PI/2);incoming.el.volume=VOLUME*Math.sin(cross*Math.PI/2);}
 }
 function start(){running=true;
  if(!active){try{active=make(choose(),VOLUME);remember(active);}catch(_){return;}}
  if(active.el.ended){promote();return;}
  play(active);if(incoming)play(incoming);
 }
 function pause(){const wasRunning=running;running=false;active?.el.pause();incoming?.el.pause();return wasRunning;}
 return {start,pause,mute(v){muted=!!v;if(active)active.el.muted=muted;if(incoming)incoming.el.muted=muted;}};
}
root.ArcadeMusic=Object.freeze({create});
})(window);
