(function(root){'use strict';
// Shared match results across all games: a recent-match history plus
// head-to-head standings between the same two named players, saved on the
// phone. Pure data: no DOM. Storage is injected so tests stay offline.
const MAX_HISTORY=40;
function normalize(name){return String(name||'').replace(/\s+/g,' ').trim();}
function pairKey(a,b){return JSON.stringify([normalize(a).toLowerCase(),normalize(b).toLowerCase()].sort());}
function createStore(load,save){
 // load() → object|null; save(state) persists.
 function state(){const s=load();return s&&typeof s==='object'?s:{};}
 function results(){const r=state().results;return r&&typeof r==='object'?r:{};}
 function history(){return Array.isArray(results().history)?results().history:[];}
 function pairs(){return results().pairs&&typeof results().pairs==='object'?results().pairs:{};}
 // record({game,mode,names:{one,two},one,two,winner,ts}) → the stored entry.
 function record(entry,patch={}){
  if(!entry||!entry.names)return null;
  const one=normalize(entry.names.one)||'اللاعب الأول';
  const two=normalize(entry.names.two)||'اللاعب الثاني';
  const item={game:String(entry.game||''),mode:String(entry.mode||''),names:{one,two},
   one:Math.max(0,entry.one|0),two:Math.max(0,entry.two|0),
   winner:entry.winner===1?1:entry.winner===2?2:0,
   ...(typeof entry.matchId==='string'?{matchId:entry.matchId}:{}),
   ...(Array.isArray(entry.defaults)?{defaults:entry.defaults.slice(0,2)}:{}),
   ts:entry.ts===null?null:Number.isFinite(entry.ts)?entry.ts:Date.now()};
  const s=state(),r=s.results&&typeof s.results==='object'?s.results:{};
  const h=Array.isArray(r.history)?r.history.slice():[];
  if(item.matchId&&h.some(x=>x.matchId===item.matchId))return h.find(x=>x.matchId===item.matchId);
  h.unshift(item);if(h.length>MAX_HISTORY)h.length=MAX_HISTORY;
  const p=r.pairs&&typeof r.pairs==='object'?{...r.pairs}:{};
  const key=pairKey(one,two);
  const cur=p[key]&&typeof p[key]==='object'?p[key]:{names:[one,two],total:{a:0,b:0,draws:0},games:{}};
  // 'a' is the alphabetically-first name so the record survives seat swaps.
  const aFirst=[one.toLowerCase(),two.toLowerCase()].sort()[0]===one.toLowerCase();
  const bump=(bucket)=>{const b={a:bucket&&bucket.a|0||0,b:bucket&&bucket.b|0||0,draws:bucket&&bucket.draws|0||0};
   if(item.winner===0)b.draws++;else if((item.winner===1)===aFirst)b.a++;else b.b++;
   return b;};
  const games={...cur.games};games[item.game]=bump(games[item.game]);
  p[key]={names:aFirst?[one,two]:[two,one],total:bump(cur.total),games,ts:item.ts};
  save({...s,...patch,results:{...r,history:h,pairs:p}});
  return item;
 }
 // Record one roster without inventing pairwise wins for players in a group.
 function recordGroup(entry,patch={}){
  if(!entry||!Array.isArray(entry.roster)||!Array.isArray(entry.scores)||entry.roster.length!==entry.scores.length||entry.roster.length<2||entry.roster.length>8)return null;
  const item={game:String(entry.game),mode:'group',matchId:String(entry.matchId),
   roster:entry.roster.map(normalize),scores:entry.scores.map(v=>Math.max(0,v|0)),
   winners:entry.winners.filter(i=>Number.isInteger(i)&&i>=0&&i<entry.roster.length),ts:Date.now()};
  const s=state(),r=results(),h=Array.isArray(r.history)?r.history.slice():[];
  const existing=h.find(x=>x.matchId===item.matchId);if(existing)return existing;
  h.unshift(item);if(h.length>MAX_HISTORY)h.length=MAX_HISTORY;
  save({...s,...patch,results:{...r,history:h}});return item;
 }
 // Standing between two names across every game, or null if never played.
 function standing(a,b){
  const p=pairs()[pairKey(a,b)];
  if(!p)return null;
  const na=normalize(a).toLowerCase(),first=p.names[0].toLowerCase();
  const flip=na!==first;
  const view=(bucket)=>({mine:flip?bucket.b:bucket.a,theirs:flip?bucket.a:bucket.b,draws:bucket.draws|0});
  const games={};for(const g in p.games)games[g]=view(p.games[g]);
  return {names:flip?[p.names[1],p.names[0]]:p.names.slice(),total:view(p.total),games};
 }
 function list(){return history().slice();}
 function allPairs(){return Object.values(pairs()).sort((x,y)=>(y.ts||0)-(x.ts||0));}
 return Object.freeze({record,recordGroup,standing,list,allPairs,MAX_HISTORY});
}
root.ResultsStore=Object.freeze({createStore,pairKey});
})(typeof window==='undefined'?globalThis:window);
