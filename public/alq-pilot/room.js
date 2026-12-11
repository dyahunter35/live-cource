(function(root){'use strict';
// A room keeps the bonded links separate from a game. The host alone owns the
// reducer, random deal and timers. Guests receive only their display projection.
function create({native,change,game,finished,pair,now=Date.now,validPeer,release=14}){
 const D=root.GroupRules, clean=root.ArenaLink.clean, MAX=16384;
 let host=false, peers=[], online=new Set(), aliases=new Map(), names=new Map(), readyPeers=new Set(), olderPeers=new Set(), current=null, sid='', invitation=null, seq=0, retry=0, expiry=0, remoteAlias='', phase='idle', reconnectUntil=0, pairPeer=null;
 function snapshot(){return {host,peers:peers.slice(),online:[...online],older:[...olderPeers],ready:[...readyPeers],phase,invite:invitation,pairActive:!!pairPeer, pairPeer, players:current?.roster?.slice()||[], names:peers.map(p=>names.get(p)||aliases.get(p)||''), group:!!current};}
 const notify=()=>change(snapshot());
 const emit=(p,type,fields={})=>{if(online.has(p))native.sendRoom(p,JSON.stringify({room:1,type,...fields}));};
 const address=validPeer||(p=>typeof p==='string'&&/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(p));
 const token=s=>typeof s==='string'&&/^[a-f0-9]{24}$/.test(s);
 const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
 const config=k=>Object.prototype.hasOwnProperty.call(D.catalog,k)?D.catalog[k]:null;
 function allReady(){return !!current&&current.roster.every(p=>readyPeers.has(p));}
 function nextSeat(s){let i=s.turn;do{i=(i+1)%s.scores.length;}while(s.out?.[i]);return i;}
 function privileges(s,seat){const actor=s.key==='potato'&&s.phase==='timed'?nextSeat(s):s.turn;return seat===actor&&s.phase!=='over';}
 function view(m,seat){
  const state={...m.state};
  if(m.key==='bluff')state.dice=state.dice.map((d,i)=>i===seat&&state.turn===seat&&state.phase==='bid'?d:[]);
  if(m.key==='charades'){delete state.deck;delete state.retryWord;if(seat!==state.turn||state.phase!=='timed')delete state.word;}
  // Clients display a countdown from a received remaining duration, never a
  // cross-phone wall clock. The host still decides deadlines.
  if(state.phase==='timed'){state.remaining=Math.max(0,state.until-now());state.until=0;}
  if(m.key==='potato')delete state.remaining;
  return {id:m.id,key:m.key,names:m.names,state};
 }
 function render(m,seat,live){const s=m.state;game(m,{seat,live,canAct:live&&privileges(s,seat),canStart:live&&seat===0,nextSeat:s.key==='potato'&&s.phase==='timed'?nextSeat(s):null});}
 let timer=0, liveGuest=false;
 function update(){clearTimeout(timer);timer=0;if(!current)return;
  const live=allReady();
  for(let i=0;i<current.roster.length;i++)emit(current.roster[i],'state',{id:current.id,seq,seat:i+1,live,m:view(current,i+1),...(current.previous?{previous:current.previous}:{})});
  render(view(current,0),0,live);
  if(current.state.phase==='over'){finished(current);return;}
  if(live&&current.state.phase==='timed')timer=setTimeout(()=>commit('tick'),Math.max(1,current.state.until-now()));
 }
 function commit(a,v){if(!allReady())return false;const s=D.action(current.state,a,v,Math.random,now());if(s===current.state)return false;current={...current,state:s};seq++;update();return true;}
 function validMove(a,v){return ['edge','cell','take','roll','bank','continue','close','reveal','bid','call','higher','lower','start','spoken','yes','no','pass','guess'].includes(a)&&(v==null||typeof v==='string'&&v.length<=36||Number.isInteger(v)||Array.isArray(v)&&v.length===2);}
 function start(k,name,list=peers,options={}){const cfg=config(k),count=list.length+1;if(!host||!cfg||count<cfg.min||count>cfg.max||current||invitation||pairPeer||new Set(list).size!==list.length||list.some(p=>!readyPeers.has(p)))return false;
  const size=k==='boxes'?D.boardSize(options.size):undefined;
  sid=newId();remoteAlias=clean(name);invitation={id:sid,g:k,count,roster:list.slice(),size,accepts:new Map()};
  for(const p of list)emit(p,'invite',{id:sid,g:k,count,name:remoteAlias,size});
  expiry=setTimeout(()=>cancel(),45000);notify();return true;
 }
 function replay(){if(!host||!allReady()||current.state.phase!=='over')return false;
  const old=current;sid=newId();current={...old,id:sid,previous:old.id,state:D.create(old.key,old.names.length,Math.random,{size:old.state.size})};seq=1;update();notify();return true;
 }
 function cancel(){if(!invitation)return;const id=invitation.id;if(host)for(const p of invitation.roster)emit(p,'cancel',{id});else emit(peers[0],'deny',{id});invitation=null;clearTimeout(expiry);expiry=0;notify();}
 function answer(ok,name){if(host||!invitation||invitation.accepted)return;
  if(!ok){cancel();return;}
  invitation.accepted=true;remoteAlias=clean(name);emit(peers[0],'accept',{id:invitation.id,name:remoteAlias});notify();
 }
 function hostStart(list){if(phase!=='idle'||!Array.isArray(list)||!list.length||list.length>7||!list.every(address)||new Set(list).size!==list.length)return false;
  host=true;peers=list.slice();phase='hosting';
  if(!native.hostRoom(JSON.stringify(list))){stop(false);return false;}notify();return true;
 }
 function updatePeers(list){if(!host||current||invitation||!Array.isArray(list)||!list.length||list.length>7||!list.every(address)||new Set(list).size!==list.length||pairPeer&&!list.includes(pairPeer))return false;
  if(!native.updateRoom?.(JSON.stringify(list)))return false;
  for(const p of peers)if(!list.includes(p)){online.delete(p);readyPeers.delete(p);olderPeers.delete(p);aliases.delete(p);}
  peers=list.slice();notify();return true;
 }
 function joinStart(addr){if(phase!=='idle'||!address(addr))return false;host=false;peers=[addr];phase='joining';reconnectUntil=now()+180000;
  if(!native.joinRoom(addr)){stop(false);return false;}notify();return true;
 }
 function retryJoin(){if(host||!peers.length||online.size)return;clearTimeout(retry);
  if(now()>=reconnectUntil){phase='paused';notify();return;}
  retry=setTimeout(()=>{if(!host&&peers.length&&!online.size){if(!native.joinRoom(peers[0]))retryJoin();}},2400);
 }
 // Internet rooms admit peers dynamically. A permanent leave is different from a transient drop.
 function hostOnline(list){if(!validPeer||phase!=='idle'||!Array.isArray(list)||list.length>7||new Set(list).size!==list.length||!list.every(address))return false;host=true;peers=list.slice();phase='hosting';notify();return true;}
 function addPeer(p){if(!validPeer||!host||!address(p)||peers.includes(p)||peers.length>=7)return;peers.push(p);notify();}
 function kickPeer(p){if(!validPeer||!host||!peers.includes(p))return;if(current?.roster.includes(p))end();if(invitation?.roster.includes(p))cancel();if(pairPeer===p){closePair();}online.delete(p);readyPeers.delete(p);olderPeers.delete(p);aliases.delete(p);peers=peers.filter(x=>x!==p);notify();}
 function reconnect(){if(host||!peers.length||online.size)return false;reconnectUntil=now()+180000;return native.joinRoom(peers[0]);}
 function end(send=true){if(host&&send&&current)for(const p of current.roster)emit(p,'end',{id:current.id});else if(send&&current)emit(peers[0],'leave',{id:current.id});
  clearTimeout(timer);timer=0;cancel();current=null;sid='';seq=0;liveGuest=false;game(null,null);notify();}
 function stop(tell=true){if(phase==='idle'||phase==='closing')return;if(tell){if(host)for(const p of peers)emit(p,'stop');else if(peers.length)emit(peers[0],'stop');}
  if(pairPeer){const p=pairPeer;pairPeer=null;pair('stop',p);}
  clearTimeout(timer);clearTimeout(retry);clearTimeout(expiry);timer=retry=expiry=0;
  if(current)game(null,null);current=null;invitation=null;seq=0;sid='';online.clear();readyPeers.clear();olderPeers.clear();aliases.clear();names.clear();peers=[];host=false;reconnectUntil=0;
  const close=()=>{native.stopRoom();phase='idle';notify();};
  if(tell){phase='closing';setTimeout(close,250);notify();}else close();
 }
 function attachPair(p=peers[0]){
  if(!host||current||invitation||pairPeer||!readyPeers.has(p))return false;
  pairPeer=p;emit(p,'pairOpen');pair('open',p,true);notify();return true;
 }
 function closePair(){if(!pairPeer)return;const p=pairPeer;emit(p,'pairClose');pairPeer=null;pair('stop',p);notify();}
 function pairSend(line){if(pairPeer&&typeof line==='string')emit(pairPeer,'pair',{line});}
 function packet(p,m){if(!m||m.room!==1)return;
  if(m.type==='hello'){
   if(!online.has(p))return;if(m.release!==release){olderPeers.add(p);notify();return;}olderPeers.delete(p);readyPeers.add(p);aliases.set(p,clean(m.name));
   if(host&&current?.roster.includes(p)){if(m.id!==current.id&&m.id!==current.previous){end();if(token(m.id))emit(p,'end',{id:m.id});return;}update();}else if(host&&token(m.id)){emit(p,'end',{id:m.id});}
   if(pairPeer===p)pair('resume',p,host);
   notify();return;
  }
  if(!readyPeers.has(p))return;
  if(m.type==='pairOpen'&&!host&&!current&&!invitation&&!pairPeer){pairPeer=p;pair('open',p,false);notify();return;}
  if(m.type==='pairClose'&&pairPeer===p){pairPeer=null;pair('stop',p);notify();return;}
  if(m.type==='pair'&&pairPeer===p&&typeof m.line==='string'&&m.line.length<=MAX){pair('line',p,m.line);return;}
  if(m.type==='stop'){if(!host){stop(false);return;}if(current?.roster.includes(p))end();if(invitation?.roster.includes(p))cancel();if(pairPeer===p){pairPeer=null;pair('stop',p);}readyPeers.delete(p);notify();return;}
  if(host){
   if(m.type==='deny'&&invitation?.id===m.id&&invitation.roster.includes(p)){cancel();return;}
   if(m.type==='accept'&&invitation?.id===m.id&&invitation.roster.includes(p)){invitation.accepts.set(p,clean(m.name));
    if(invitation.roster.every(x=>invitation.accepts.has(x))){const i=invitation;cancelSilently();current={id:i.id,key:i.g,roster:i.roster,names:[remoteAlias,...i.roster.map(x=>i.accepts.get(x))],state:D.create(i.g,i.count,Math.random,{size:i.size})};seq=1;update();notify();}return;}
   if(m.type==='leave'&&current?.id===m.id&&current.roster.includes(p)){end();return;}
   if(m.type==='move'&&m.id===current?.id&&m.seq===seq&&allReady()&&current.roster.includes(p)&&privileges(current.state,current.roster.indexOf(p)+1)&&validMove(m.a,m.v)){
    if(!commit(m.a,m.v))emit(p,'ignored',{id:current.id,a:m.a});return;}
   return;
  }
  if(m.type==='invite'&&token(m.id)&&!current&&!invitation&&!pairPeer&&config(m.g)&&Number.isInteger(m.count)&&m.count>=config(m.g).min&&m.count<=config(m.g).max){
   invitation={id:m.id,g:m.g,count:m.count,name:clean(m.name),size:m.g==='boxes'?D.boardSize(m.size):undefined,accepted:false};expiry=setTimeout(()=>cancel(),45000);notify();return;}
  if(m.type==='cancel'&&invitation?.id===m.id){cancelSilently();notify();return;}
  if(m.type==='end'&&(m.id===current?.id||m.id===invitation?.id)){cancelSilently();current=null;sid='';seq=0;liveGuest=false;game(null,null);notify();return;}
  if(m.type==='ignored'&&current?.id===m.id){game(undefined,{ignored:m.a});return;}
  if(m.type==='state'){
   const x=m.m,c=x&&config(x.key), old=current?.id===m.id, invite=invitation?.id===m.id&&invitation.accepted&&x?.key===invitation.g;
   const replay=!!current&&current.state.phase==='over'&&current.id===m.previous&&x?.key===current.key&&x.names?.length===current.names.length&&Array.isArray(x.names)&&x.names.every((n,i)=>n===current.names[i])&&m.seat===current.seat;
   const n=D.boardSize(x?.state?.size), wanted=old||replay?D.boardSize(current.state.size):invitation?.size;
   if(x?.key==='boxes'&&(n!==wanted||!Array.isArray(x.state?.edges)||x.state.edges.length!==D.edgesFor(n)||!Array.isArray(x.state.cells)||x.state.cells.length!==n*n))return;
   if(!c||!token(m.id)||x.id!==m.id||!Number.isInteger(m.seq)||m.seq<1||old&&m.seq<seq||(!old&&!invite&&!replay)||!Array.isArray(x.names)||x.names.length<c.min||x.names.length>c.max||x.names.some(n=>typeof n!=='string')||!Number.isInteger(m.seat)||m.seat<1||m.seat>=x.names.length||x.state?.key!==x.key||!Number.isInteger(x.state.turn)||x.state.turn<0||x.state.turn>=x.names.length||!Array.isArray(x.state.scores)||x.state.scores.length!==x.names.length)return;
   cancelSilently();seq=m.seq;sid=m.id;current={...x,names:x.names.map(clean),seat:m.seat};liveGuest=m.live===true;render(current,m.seat,liveGuest);
   if(current.state.phase==='over')finished(current);notify();
  }
 }
 function cancelSilently(){clearTimeout(expiry);expiry=0;invitation=null;}
 function event(e){const p=e?.peer;
  if(!e)return;
  if(e.type==='error'&&host){stop(false);return;}
  if(!peers.includes(p))return;
  if(e.type==='open'){
   online.add(p);phase='connected';clearTimeout(retry);retry=0;
   emit(p,'hello',{release,name:names.get('self')||'',id:current?.id||null});notify();return;
  }
  if(e.type==='line'&&online.has(p)&&typeof e.line==='string'&&e.line.length<=MAX){let m;try{m=JSON.parse(e.line);}catch{return;}packet(p,m);return;}
  if(e.type==='retry'){retryJoin();return;}
  if(e.type==='drop'){
   online.delete(p);readyPeers.delete(p);olderPeers.delete(p);if(pairPeer===p)pair('drop',p);
   if(invitation&&!current&&(!host||invitation.roster.includes(p)))cancel();
   if(current&&host&&current.roster.includes(p)){current={...current,state:D.suspend(current.state)};seq++;update();}
   if(current&&!host){liveGuest=false;render(current,current.seat,false);}
   if(!host){phase='paused';reconnectUntil=now()+180000;retryJoin();}
   notify();
  }
 }
 function move(a,v){if(!current||!validMove(a,v))return false;
  if(host)return privileges(current.state,0)&&commit(a,v);
  if(!liveGuest||!readyPeers.has(peers[0])||!privileges(current.state,current.seat))return false;
  emit(peers[0],'move',{id:current.id,seq,a,v});return true;
 }
 function setName(name){names.set('self',clean(name));}
 return {snapshot,hostStart,hostOnline,addPeer,kickPeer,updatePeers,joinStart,reconnect,start,replay,answer,cancel,end,stop,event,move,setName,attachPair,closePair,pairSend};
}
root.GroupRoom=Object.freeze({create});
})(typeof window==='undefined'?globalThis:window);
