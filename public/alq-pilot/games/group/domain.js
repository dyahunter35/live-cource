(function(root){'use strict';
// Offline pass-and-play rules. UI and storage are adapters; clock and RNG are passed in.
const catalog=Object.freeze({
 boxes:{min:2,max:4,icon:'boxes'}, sos:{min:2,max:4,icon:'sos'}, nim:{min:2,max:6,icon:'nim'},
 pig:{min:2,max:6,icon:'pig'}, box:{min:2,max:6,icon:'box'}, bluff:{min:2,max:6,icon:'bluff'},
 hilo:{min:2,max:6,icon:'hilo'}, categories:{min:3,max:8,icon:'categories'},
 potato:{min:3,max:8,icon:'potato'}, charades:{min:3,max:8,icon:'charades'}
});
Object.values(catalog).forEach(Object.freeze);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const seats=(s)=>s.scores.map((_,i)=>i);
const roll=(n,r)=>1+Math.floor(r()*n);
const dice=(n,r)=>Array.from({length:n},()=>roll(6,r));
const next=(s)=>{do{s.turn=(s.turn+1)%s.scores.length;}while(s.out?.[s.turn]);};
function finish(s,low=false){const best=(low?Math.min:Math.max)(...s.scores);s.winners=seats(s).filter(i=>s.scores[i]===best);s.phase='over';}
function randomCards(r){const a=Array.from({length:52},(_,i)=>i%13+1);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const openSum=(mask)=>Array.from({length:9},(_,i)=>mask&(1<<i)?i+1:0).reduce((a,b)=>a+b,0);
function possible(mask,sum){for(let k=mask;k;k=(k-1)&mask){if(openSum(k)===sum)return true;}return false;}
const boardSizes=Object.freeze([3,5,7]), boardSize=n=>boardSizes.includes(n)?n:3;
const horizontal=(r,c,n=3)=>r*n+c,vertical=(r,c,n=3)=>n*(n+1)+r*(n+1)+c;
const edgesFor=n=>2*n*(n+1);
const cellEdges=Object.fromEntries(boardSizes.map(n=>[n,Array.from({length:n*n},(_,i)=>{const r=Math.floor(i/n),c=i%n;return [horizontal(r,c,n),horizontal(r+1,c,n),vertical(r,c,n),vertical(r,c+1,n)];})]));
const safe=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const makeDeal=(s,r)=>{s.dice=s.scores.map(n=>dice(n,r));s.bid=null;s.phase='private';};
function create(key,count,r=Math.random,options={}){if(!own(catalog,key)||!safe(count,catalog[key].min,catalog[key].max))throw new RangeError('Invalid group game or seat count');
 const s={key,turn:0,phase:'play',scores:Array(count).fill(0),round:1,winners:[]};
 switch(key){
 case 'boxes':{const size=boardSize(options.size);Object.assign(s,{size,edges:Array(edgesFor(size)).fill(false),edgeOwners:Array(edgesFor(size)).fill(null),cells:Array(size*size).fill(-1)});break;}
 case 'sos':s.cells=Array(25).fill('');break;
 case 'nim':s.heaps=[3+roll(2,r),4+roll(3,r),6+roll(3,r)];break;
 case 'pig':Object.assign(s,{pot:0,dice:[],turns:0});break;
 case 'box':Object.assign(s,{mask:511,roll:0,dice:[],phase:'ready',played:0});break;
 case 'bluff':s.scores.fill(3);s.out=s.scores.map(()=>false);makeDeal(s,r);break;
 case 'hilo':s.deck=randomCards(r);s.card=s.deck.pop();s.asked=0;break;
 case 'categories':Object.assign(s,{phase:'ready',used:[],topic:roll(12,r)-1,attempts:0});break;
 case 'potato':Object.assign(s,{phase:'ready',out:s.scores.map(()=>false),passes:0});s.scores.fill(1);break;
 case 'charades':Object.assign(s,{phase:'ready',deck:Array.from({length:36},(_,i)=>i),attempts:0});break;
 }return s;}
function timer(s,now){if(s.phase!=='timed'||now<s.until)return false;
 if(s.key==='categories'){s.phase='judge';s.timedOut=true;return true;}
 if(s.key==='charades'){s.phase='judge';return true;}
 if(s.key==='potato'){s.out[s.turn]=true;s.scores[s.turn]=0;s.busted=s.turn;if(s.out.filter(x=>!x).length===1)finish(s);else{s.phase='caught';next(s);}return true;}
 return false;
}
function action(old,a,v,r=Math.random,now=Date.now()){
 if(!old||old.phase==='over')return old;
 const s=JSON.parse(JSON.stringify(old)),p=s.turn,n=s.scores.length;
 if(timer(s,now))return s;
 if(a==='tick')return old;
 switch(s.key){
 case 'boxes':{
  const size=boardSize(s.size), length=edgesFor(size);
  if(a!=='edge'||!safe(v,0,length-1)||s.edges[v])return old;
  // Pre-0.12 saves retain their filled edges, but did not record who drew them.
  s.edgeOwners??=Array(length).fill(null);
  s.edges[v]=true;s.edgeOwners[v]=p;let got=0;cellEdges[size].forEach((es,i)=>{if(s.cells[i]<0&&es.every(e=>s.edges[e])){s.cells[i]=p;got++;}});s.scores[p]+=got;
  if(s.edges.every(Boolean))finish(s);else if(!got)next(s);break;}
 case 'sos':{
  if(a!=='cell'||!Array.isArray(v)||!safe(v[0],0,24)||!['S','O'].includes(v[1])||s.cells[v[0]])return old;
  const j=v[0];s.cells[j]=v[1];let got=0;
  const read=(x,y)=>x>=0&&x<5&&y>=0&&y<5?s.cells[y*5+x]:null;
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]])for(let k=0;k<3;k++){
   const x=j%5-k*dx,y=Math.floor(j/5)-k*dy;
   if(read(x,y)==='S'&&read(x+dx,y+dy)==='O'&&read(x+2*dx,y+2*dy)==='S')got++;
  }s.scores[p]+=got;if(s.cells.every(Boolean))finish(s);else if(!got)next(s);break;}
 case 'nim':
  if(a!=='take'||!Array.isArray(v)||!safe(v[0],0,2)||!safe(v[1],1,s.heaps[v[0]]))return old;
  s.heaps[v[0]]-=v[1];if(s.heaps.every(x=>x===0)){s.scores[p]=1;finish(s);}else next(s);break;
 case 'pig':
  if(s.phase==='bust'){
   if(a!=='continue')return old;s.phase='play';next(s);break;
  }
  if(a==='roll'){const d=roll(6,r);s.dice=[d];if(d===1){s.pot=0;s.phase='bust';}else s.pot+=d;}
  else if(a==='bank'&&s.pot){s.scores[p]+=s.pot;s.pot=0;s.dice=[];if(s.scores[p]>=40)finish(s);else next(s);}
  else return old;break;
 case 'box':{
  const done=()=>{s.scores[p]=openSum(s.mask);s.phase='report';};
  if(a==='roll'&&s.phase==='ready'){s.dice=dice(openSum(s.mask)<=6?1:2,r);s.roll=s.dice.reduce((x,y)=>x+y);if(!possible(s.mask,s.roll))done();else s.phase='select';}
  else if(a==='close'&&s.phase==='select'&&safe(v,1,511)&&(v&s.mask)===v&&openSum(v)===s.roll){s.mask^=v;if(!s.mask)done();else s.phase='ready';}
  else if(a==='continue'&&s.phase==='report'){s.played++;if(s.played===n)finish(s,true);else{next(s);s.mask=511;s.roll=0;s.dice=[];s.phase='ready';}}
  else return old;break;}
 case 'bluff':{
  const b=s.bid;
  if(a==='reveal'&&s.phase==='private'){s.phase='bid';break;}
  if(s.phase==='bid'&&a==='bid'&&Array.isArray(v)&&safe(v[0],1,s.scores.reduce((x,y)=>x+y))&&safe(v[1],1,6)&&(!b||v[0]*6+v[1]>b[0]*6+b[1])){s.bid=[v[0],v[1],p];next(s);s.phase='private';break;}
  if(s.phase==='bid'&&a==='call'&&b){const seen=s.dice.flat().filter(x=>x===b[1]).length;const loser=seen>=b[0]?p:b[2];s.scores[loser]--;s.out[loser]=!s.scores[loser];s.report={seen,loser};s.phase='report';break;}
  if(s.phase==='report'&&a==='continue'){if(s.out.filter(x=>!x).length===1)finish(s);else{s.turn=s.report.loser;if(s.out[s.turn])next(s);s.round++;makeDeal(s,r);}break;}
  return old;}
 case 'hilo':
  if(s.phase==='report'&&a==='continue'){s.asked++;if(s.asked===n*4)finish(s);else{next(s);s.phase='play';}break;}
  if(s.phase!=='play'||!['higher','lower'].includes(a))return old;
  s.previous=s.card;s.card=s.deck.pop();s.good=a==='higher'?s.card>s.previous:s.card<s.previous;if(s.good)s.scores[p]++;
  s.phase='report';break;
 case 'categories':
  if(a==='start'&&s.phase==='ready'){s.phase='timed';s.until=now+15000;s.timedOut=false;}
  else if(a==='spoken'&&s.phase==='timed'){s.phase='judge';}
  else if((a==='yes'||a==='no')&&s.phase==='judge'){
   const word=typeof v==='string'?v.trim().slice(0,36):'',canonical=word.toLowerCase().replace(/[\u064b-\u065f\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim();
   if(a==='yes'&&!s.timedOut&&(!canonical||s.used.some(x=>x[0]===canonical)))return old;
   if(a==='yes'&&!s.timedOut){s.scores[p]++;s.used.push([canonical,word]);}
   s.attempts++;if(s.attempts===n*3)finish(s);else{next(s);if(s.turn===0){s.topic=(s.topic+1)%12;s.used=[];s.round++;}s.phase='ready';}
  }else return old;break;
 case 'potato':
  if((s.phase==='ready'||s.phase==='caught')&&a==='start'){s.phase='timed';s.until=now+4500+Math.floor(r()*8500);s.passes=0;}
  else if(s.phase==='timed'&&a==='pass'&&now>=(s.lastPass||0)+320){next(s);s.lastPass=now;s.passes++;}
  else return old;break;
 case 'charades':
  if(a==='start'&&s.phase==='ready'){if(Number.isInteger(s.retryWord)){s.word=s.retryWord;delete s.retryWord;}else{const i=Math.floor(r()*s.deck.length);s.word=s.deck.splice(i,1)[0];}s.phase='timed';s.until=now+45000;}
  else if(a==='guess'&&s.phase==='timed'){s.scores[p]++;s.phase='judge';s.solved=true;}
  else if(a==='continue'&&s.phase==='judge'){s.attempts++;s.solved=false;if(s.attempts===n*3)finish(s);else{next(s);s.phase='ready';s.round=1+Math.floor(s.attempts/n);}}
  else return old;break;
 default:return old;
 }
 return s;
}
// Discard an armed game clock on return from background/resume without a penalty.
// In charades the same player may restart their interrupted prompt.
function suspend(s){if(!s||s.phase!=='timed')return s;
 if(s.key==='charades')return {...s,phase:'ready',until:0,deck:[...s.deck],retryWord:s.word};
 return {...s,phase:'ready',until:0,passes:0};}
root.GroupRules=Object.freeze({catalog,create,action,suspend,openSum,boardSizes,boardSize,edgesFor,horizontal,vertical});
})(typeof window==='undefined'?globalThis:window);
