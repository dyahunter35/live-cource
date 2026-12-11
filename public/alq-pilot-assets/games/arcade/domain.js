(function(root){'use strict';
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const other=p=>3-p;
const level=x=>['easy','medium','hard'].includes(x)?x:'easy';
const open=b=>[4,0,2,6,8,1,3,5,7].filter(i=>!b[i]);
const line=(b,p)=>LINES.find(a=>a.every(i=>b[i]===p))||null;
function pickXO(board,me,difficulty,random=Math.random){
 const slots=open(board);if(!slots.length)return -1;
 const any=()=>slots[Math.floor(random()*slots.length)];
 const b=board.slice(),them=other(me), d=level(difficulty);
 if(d==='easy')return any();
 const immediate=(p)=>slots.find(i=>{b[i]=p;const wins=line(b,p);b[i]=0;return wins;});
 if(d==='medium')return immediate(me)??immediate(them)??(random()<.55?slots[0]:any());
 function search(p,depth){
  if(line(b,me))return 12-depth;
  if(line(b,them))return depth-12;
  const moves=open(b);if(!moves.length)return 0;
  let value=p===me?-Infinity:Infinity;
  for(const i of moves){b[i]=p;const score=search(other(p),depth+1);b[i]=0;value=p===me?Math.max(value,score):Math.min(value,score);}
  return value;
 }
 let best=slots[0],max=-Infinity;
 for(const i of slots){b[i]=me;const s=search(them,1);b[i]=0;if(s>max){max=s;best=i;}}
 return best;
}
function create(game,mode,options={}){
 const rnd=options.random||Math.random,solo=game==='xo'&&mode==='training',difficulty=level(options.difficulty),baseLimit=options.limit||3;
 let round=1,one=0,two=0,turn=1,phase=game==='race'?'ready':'play',winner=0,winning=null,elapsed=null;
 // options.deck lets the second device rebuild the exact Memory board the host drew.
 const init=options.initial,a0=init?.arcade;
 let b=game==='xo'?Array(9).fill(0):null, d=null, theme=null, memLevel=null, found=[],shown=[],goAt=null;
 if(game==='memory'){const spec=a0?.memory||options.deck;
  if(MemoryDeck.valid(spec)){theme=spec.theme;memLevel=spec.level;d=spec.cards.slice();}
  else if(MemoryDeck.legacy(a0?.d)||MemoryDeck.legacy(options.deck)){theme='legacy';memLevel='easy';d=(MemoryDeck.legacy(a0?.d)?a0.d:options.deck).slice();}
  else{const made=MemoryDeck.generate(options.difficulty,rnd);theme=made.theme;memLevel=made.level;d=made.cards;}
 }
 const limit=d?d.length/2:baseLimit;
 if(init&&init.arcade){
  round=Math.min(limit,Math.max(1,init.round|0));one=Math.max(0,init.one|0);two=Math.max(0,init.two|0);
  const a=init.arcade;turn=a.turn===2?2:1;winner=a.winner===1||a.winner===2?a.winner:0;elapsed=Number.isFinite(a.elapsed)?a.elapsed:null;
  if(['play','ready','waiting','go','boardOver','over','mismatch'].includes(init.phase))phase=init.phase;
  if(a.b&&game==='xo'&&a.b.length===9&&a.b.every(i=>i===0||i===1||i===2)){b=a.b.slice();winning=line(b,1)||line(b,2);}
  if(game==='memory'&&(MemoryDeck.valid(a.memory)||MemoryDeck.legacy(a.d))){found=Array.isArray(a.found)?a.found.filter(i=>Number.isInteger(i)&&i>=0&&i<d.length):[];
   shown=Array.isArray(a.shown)?a.shown.filter(i=>Number.isInteger(i)&&i>=0&&i<d.length):[];
   if(phase==='mismatch'){shown=[];turn=other(turn);phase='play';}}
  if(game==='race'&&(phase==='waiting'||phase==='go'))phase='ready';
 }
 function snapshot(){return {round,one,two,turn,phase,solo,limit,winner,winning:winning&&winning.slice(),elapsed,
  board:b&&b.slice(),theme,memLevel,shown:shown.slice(),found:found.slice(),faces:d&&d.map((v,i)=>shown.includes(i)||found.includes(i)?v:null)};}
 function saved(){return {b:b&&b.slice(),d:d&&d.slice(),...(d&&theme!=='legacy'?{memory:{theme,level:memLevel,cards:d.slice()}}:{}),found:found.slice(),shown:shown.slice(),turn,winner,elapsed};}
 function point(p){if(p===1)one++;else if(p===2)two++;}
 function finishBoard(p){winner=p;point(p);phase=round>=limit?'over':'boardOver';}
 function xo(i){if(phase!=='play'||!Number.isInteger(i)||i<0||i>8||b[i])return false;
  b[i]=turn;winning=line(b,turn);if(winning)finishBoard(turn);else if(!b.includes(0))finishBoard(0);else turn=other(turn);return true;}
 return Object.freeze({snapshot,saved,
  play(i){if(game==='xo')return (!solo||turn===1)&&xo(i);
   if(game!=='memory'||phase!=='play'||!Number.isInteger(i)||i<0||i>=d.length||found.includes(i)||shown.includes(i))return false;
   shown.push(i);if(shown.length===2){const [f,s]=shown;
    if(d[f]===d[s]){found.push(f,s);shown=[];point(turn);if(found.length===d.length){phase='over';winner=one===two?0:one>two?1:2;}}
    else phase='mismatch';}return true;},
  clearCards(){if(game!=='memory'||phase!=='mismatch')return false;shown=[];turn=other(turn);phase='play';return true;},
  aiMove(){return solo&&turn===2&&phase==='play'&&xo(pickXO(b,2,difficulty,rnd));},
  arm(){if(game!=='race'||phase!=='ready')return false;phase='waiting';return true;},
  signal(at){if(game!=='race'||phase!=='waiting'||!Number.isFinite(at))return false;goAt=at;phase='go';return true;},
  resetSignal(){if(game!=='race'||(phase!=='waiting'&&phase!=='go'))return false;phase='ready';goAt=null;return true;},
  tap(p,at){if(game!=='race'||(p!==1&&p!==2)||!Number.isFinite(at))return false;
   if(phase==='waiting'){elapsed=null;finishBoard(other(p));return true;}
   if(phase!=='go'||at<goAt)return false;
   elapsed=Math.round(at-goAt);finishBoard(p);return true;},
  // Two-device play: the inviting phone adjudicates both taps, then every
  // device applies the same call so both boards agree.
  call(p,elapsedMs){if(game!=='race'||(phase!=='waiting'&&phase!=='go')||(p!==1&&p!==2))return false;
   elapsed=Number.isFinite(elapsedMs)?Math.max(0,Math.round(elapsedMs)):null;finishBoard(p);return true;},
  next(){if(phase!=='boardOver')return false;round++;winner=0;elapsed=null;winning=null;
   if(game==='xo'){b=Array(9).fill(0);turn=round%2?1:2;phase='play';}else{goAt=null;phase='ready';}return true;}});
}
root.ArcadeRules=Object.freeze({create,pickXO,level});
})(typeof window==='undefined'?globalThis:window);
