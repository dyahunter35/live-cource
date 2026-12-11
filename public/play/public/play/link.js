(function(root){'use strict';
const limits={rps:5,c4:3,xo:3,memory:6,race:5};
const validGame=g=>typeof g==='string'&&Object.prototype.hasOwnProperty.call(limits,g);
const clean=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,24):'';
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const token=x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x);
const deckOK=d=>MemoryDeck.valid(d);
function build(g,d){return root.GameCatalog[g].newMatch('pass',{limit:limits[g],deck:d}).match;}
// These are the only host actions a guest can replay. No peer payload is ever HTML.
function apply(g,m,e){
 if(!Array.isArray(e))return false;
 switch(e[0]){
 case 'p':return ['c4','xo','memory'].includes(g)&&m.play(e[1]);
 case 'c':return g==='memory'&&m.clearCards();
 case 'n':return g!=='memory'&&m.next();
 case 'r':return g==='rps'&&m.snapshot().phase==='first'&&RpsDomain.valid(e[1])&&RpsDomain.valid(e[2])&&m.pick(e[1])&&m.ready()&&m.pick(e[2])&&m.finish();
 case 'a':return g==='race'&&m.arm();
 case 'g':return g==='race'&&m.signal(0);
 case 'x':return g==='race'&&m.resetSignal();
 case 'w':return g==='race'&&[1,2].includes(e[1])&&(e[2]===null||(Number.isInteger(e[2])&&e[2]>=0&&e[2]<=20000))&&m.call(e[1],e[2]);
 default:return false;
 }}
function create({send,change,invite,ended,clock=()=>performance.now()}){
 let peerMemory=false,peerReplay=false,role=0,peer='',online=false,request=null,session=null,pending=false,notice='',timerA=0,timerB=0,inviteTimer=0,tapAt=null,taps=[],picks=[],resumeUntil=0;
 const snapshot=()=>({role,peer,peerMemory,peerReplay,online,request,session,pending,notice,tapAt,played:session?.g==='rps'?!!picks[role-1]:session?.g==='race'?taps[role-1]!=null:false});
 const notify=()=>change(snapshot());
 const wire=(type,params={})=>{if(online)send(JSON.stringify({v:1,type,...params}));};
 const say=(key)=>{notice=key;notify();};
 function expiry(){clearTimeout(inviteTimer);const r=request;if(r)inviteTimer=setTimeout(()=>{if(request?.id===r.id){request=null;wire('deny',{id:r.id});say('btInviteExpired');}},45000);}
 function timers(){clearTimeout(timerA);clearTimeout(timerB);timerA=timerB=0;}
 function transient(){timers();tapAt=null;taps=[];picks=[];pending=false;}
 function sync(){if(!session)return;const {id,g,d,n,log,previous}=session;wire('sync',{id,g,d,n,log,...(previous?{previous}:{})});}
 function set(g,id,d,n,log=[],fresh=false,previous=null){
  if(!validGame(g)||!token(id)||(g==='memory'?!deckOK(d):d!==null)||!Array.isArray(n)||n.length!==2||!Array.isArray(log)||log.length>400)return false;
  const m=build(g,d);for(const e of log)if(!apply(g,m,e))return false;
  const next={g,id,d,n:n.map(clean),log:log.slice(),m,previous};
  transient();session=next;request=null;notice='';
  if(m.snapshot().phase==='over')ended(next,fresh);
  notify();
  if(role===1)advanceTimers();return true;
 }
 function commit(e){
  if(!session||session.log.length>=400||!apply(session.g,session.m,e))return false;
  const s=session;s.log.push(e);wire('step',{id:s.id,j:s.log.length,e});
  if(e[0]==='g')tapAt=clock();
  if(e[0]==='n'||e[0]==='x'){taps=[];picks=[];tapAt=null;}
  if(s.m.snapshot().phase==='over')ended(s,true);
  notify();advanceTimers();return true;
 }
 function adjudicate(){
  if(!session||session.g!=='race'||!['go','waiting'].includes(session.m.snapshot().phase))return;
  timers(); const [a,b]=taps;
  if(a==null&&b==null){commit(['x']);return;}
  const p=a==null?2:b==null?1:a<=b?1:2;
  commit(['w',p,p===1?a:b]);
 }
 function advanceTimers(){
  if(!online||role!==1||!session)return;
  const s=session.m.snapshot(),g=session.g;
  if(g==='memory'&&s.phase==='mismatch'&&!timerA){timerA=setTimeout(()=>{timerA=0;commit(['c']);},950);}
  if(g==='race'&&s.phase==='waiting'&&!timerA){timerA=setTimeout(()=>{timerA=0;
   if(commit(['g']))timerB=setTimeout(adjudicate,6000);
  },1500+Math.floor(Math.random()*1500));}
 }
 function action(p,a,x){
  if(!online||role!==1||!session)return false;
  const {g,m}=session,s=m.snapshot();
  if(a==='play'&&s.phase==='play'&&s.turn===p&&Number.isInteger(x))return commit(['p',x]);
  if(a==='next'&&p===1&&['boardOver','result'].includes(s.phase))return commit(['n']);
  if(a==='pick'&&g==='rps'&&s.phase==='first'&&!picks[p-1]&&RpsDomain.valid(x)){
   picks[p-1]=x;if(picks[0]&&picks[1]){const both=picks;picks=[];return commit(['r',...both]);}notify();return true;
  }
  if(a==='arm'&&p===1&&g==='race')return commit(['a']);
  if(a==='tap'&&g==='race'&&['waiting','go'].includes(s.phase)&&taps[p-1]==null){
   if(x===null){timers();return commit(['w',3-p,null]);}
   if(s.phase!=='go'||!Number.isInteger(x)||x<0||x>12000)return false;
   taps[p-1]=x;if(taps[0]!=null&&taps[1]!=null)adjudicate();else notify();return true;
  }
  return false;
 }
 function user(a,x){
  if(!online||!session||pending)return;
  if(a==='tap'){if(taps[role-1]!=null)return;x=tapAt===null?null:Math.max(0,Math.round(clock()-tapAt));}
  if(role===1){action(1,a,x);return;}
  if(['pick','tap'].includes(a)){if(a==='pick'&&picks[1])return;if(a==='pick')picks[1]=x;else taps[1]=x===null?-1:x;}
  if(a==='play')pending=true;
  wire('move',{id:session.id,j:session.log.length,a,x});notify();
 }
 function link(r,address){
  if(role!==r||peer!==address){transient();session=null;request=null;resumeUntil=0;}
  role=r;peer=address;online=false;notice='';notify();
 }
 function open(address){
  if(address!==peer||!role)return;
  online=true;peerMemory=false;peerReplay=false;notice='';wire('caps',{memory:2,replay:1});
  if(resumeUntil&&Date.now()>resumeUntil){session=null;resumeUntil=0;}
  if(role===1){sync();advanceTimers();resumeUntil=0;}else wire('hello',{id:session?.id||null,memory:2,replay:1});
  notify();
 }
 function drop(){
  if(!online)return;
  online=false;request=null;transient();
  if(session){if(!resumeUntil)resumeUntil=Date.now()+180000;if(role===1&&session.g==='race'&&session.m.resetSignal())session.log.push(['x']);}
  say('btLost');
 }
 function end(sendPeer=true){
  if(session&&sendPeer)wire('end',{id:session.id});
  if(request&&sendPeer)wire('deny',{id:request.id});
  session=null;request=null;resumeUntil=0;transient();notify();
 }
 function disconnect(){end(false);role=0;peer='';online=false;notice='';notify();}
 function propose(g,name,level){if(g==='memory'&&!peerMemory){say('btMemUpgrade');return;}if(!online||role!==1||request||!validGame(g)||(session&&session.m.snapshot().phase!=='over'))return;
  request={g,id:hex(),name:clean(name),accepted:false,...(g==='memory'?{level:MemoryDeck.difficulty(level)}:{})};wire('invite',request);expiry();say('btWaiting');}
 function replay(){if(!online||role!==1||!peerReplay||request||session?.m.snapshot().phase!=='over')return false;
  const {g,d,n,id}=session,newDeck=g==='memory'?MemoryDeck.generate(MemoryDeck.difficulty(d?.level)):null;
  if(!set(g,hex(),newDeck,n,[],true,id))return false;sync();return true;
 }
 function answer(ok,name){if(role!==2||!request||request.accepted||!online)return;
  const id=request.id;if(!ok){request=null;wire('deny',{id});say('');return;}
  request.accepted=true;wire('accept',{id,name:clean(name)});say('btWaiting');
 }
 function line(raw){
  if(!online||typeof raw!=='string'||raw.length>16384)return;
  let m;try{m=JSON.parse(raw);}catch{return;}
  if(!m||m.v!==1||typeof m.type!=='string')return;
  if(m.type==='caps'){peerMemory=m.memory===2;peerReplay=m.replay===1;notify();return;}
  if(m.type==='hello'&&role===1){
   if(m.memory===2){peerMemory=true;peerReplay=m.replay===1;wire('caps',{memory:2,replay:1});notify();}
   if(session&&(m.id===session.id||session.previous&&m.id===session.previous))sync();
   else if(session){const id=session.id;end(false);wire('end',{id});if(token(m.id))wire('end',{id:m.id});say('btPeerLeft');}
   else if(token(m.id))wire('end',{id:m.id});return;}
  if(m.type==='invite'&&role===2&&token(m.id)&&validGame(m.g)){
   if(m.g==='memory'&&(!peerMemory||!MemoryDeck.validLevel(m.level))){wire('deny',{id:m.id});say('btMemUpgrade');return;}
   if(request||(session&&session.m.snapshot().phase!=='over')){wire('deny',{id:m.id});return;}
   request={id:m.id,g:m.g,name:clean(m.name),accepted:false,...(m.g==='memory'?{level:m.level}:{})};expiry();notify();invite(request);return;
  }
  if(m.type==='deny'&&request?.id===m.id){request=null;say('btDeclined');return;}
  if(m.type==='accept'&&role===1&&request?.id===m.id){
   const {g,id,name}=request;const n=[name,clean(m.name)];const d=g==='memory'?MemoryDeck.generate(request.level):null;
   if(set(g,id,d,n)){resumeUntil=0;sync();}return;
  }
  if(m.type==='sync'&&role===2){
   const existing=session?.id===m.id, approved=request?.accepted&&request.id===m.id&&request.g===m.g&&(m.g!=='memory'||m.d?.level===request.level);
   const replay=peerReplay&&!!session&&session.m.snapshot().phase==='over'&&session.id===m.previous&&m.g===session.g&&JSON.stringify(m.n)===JSON.stringify(session.n)&&(m.g!=='memory'||m.d?.level===session.d?.level);
   if(!existing&&!approved&&!replay)return;
   if(existing&&resumeUntil&&Date.now()>resumeUntil){end();return;}
   if(existing&&(!Array.isArray(m.log)||m.log.length<session.log.length||m.g!==session.g||JSON.stringify(m.d)!==JSON.stringify(session.d)||JSON.stringify(m.n)!==JSON.stringify(session.n)||session.log.some((e,i)=>JSON.stringify(e)!==JSON.stringify(m.log[i]))))return;
   // A duplicate sync on the live link must not erase a waiting player's private pick.
   if(existing&&!resumeUntil&&m.log.length===session.log.length)return;
   if(set(m.g,m.id,m.d,m.n,m.log)){resumeUntil=0;if(session.g==='race'&&session.m.snapshot().phase==='go')tapAt=clock();}return;
  }
  if(!session||m.id!==session.id)return;
  if(m.type==='end'){end(false);say('btPeerLeft');return;}
  if(m.type==='move'&&role===1){
   if(m.j===session.log.length||(session.g==='race'&&m.a==='tap'&&m.x===null&&m.j===session.log.length-1&&session.log.at(-1)?.[0]==='g')){
    if(!action(2,m.a,m.x)&&m.a==='play')wire('retry',{id:m.id});
   }else if(m.a==='play')wire('retry',{id:m.id});return;
  }
  if(role!==2)return;
  if(m.type==='retry'){pending=false;notify();return;}
  if(m.type==='step'&&m.j===session.log.length+1&&apply(session.g,session.m,m.e)){
   session.log.push(m.e);pending=false;
   if(m.e[0]==='g')tapAt=clock();
   if(['n','x'].includes(m.e[0])){picks=[];taps=[];tapAt=null;}
   if(session.m.snapshot().phase==='over')ended(session,true);notify();
  }else if(m.type==='step'&&m.j>session.log.length)wire('hello',{id:session.id});
 }
 return {line,open,link,drop,disconnect,propose,replay,answer,user,end,snapshot};
}
root.ArenaLink=Object.freeze({create,limits,clean});
})(typeof window==='undefined'?globalThis:window);
