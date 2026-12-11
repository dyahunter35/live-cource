(function(root){'use strict';
const uid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
const code=x=>String(x??'').toUpperCase().replace(/[\s-]/g,'');
const validCode=x=>/^[0-9A-F]{18}$/.test(code(x));
const access=x=>String(x??'').toUpperCase().replace(/[\s-]/g,'');
const publicKey=x=>typeof x==='string'&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(x);
function supabaseAdapter(config){
 if(!publicKey(config?.key)||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config?.url)||!root.supabase)return null;
 // The embedded browser loads bundled code only. Tokens remain local to this app.
 const api=root.supabase.createClient(config.url,config.key,{auth:{detectSessionInUrl:false},realtime:{params:{eventsPerSecond:10}}});
 async function identity(pass){const old=await api.auth.getSession();if(old.data.session)return old.data.session.user.id;
  const token=access(pass);if(!/^[A-F0-9]{32}$/.test(token))throw Error('access');
  const {data,error}=await api.auth.signInAnonymously({options:{data:{alq_access:token}}});if(error||!data.user)throw Error('auth');
  // Clear consumed invite from the user's metadata; keeping an access pass in an APK is forbidden.
  void api.auth.updateUser({data:{alq_access:null}}).catch(()=>{});return data.user.id;}
 async function rpc(name,args){const {data,error}=await api.rpc('alq_room_'+name,args,{head:false});if(error)throw Error('server');return data;}
 function inbox(room,self,handlers){const ch=api.channel('alq:'+room+':'+self,{config:{private:true}});
  for(const kind of ['packet','member','gone'])ch.on('broadcast',{event:kind},p=>handlers.message(kind,p.payload));
  // Realtime obtains the current Auth token from supabase-js and reauthenticates on refresh.
  ch.subscribe(s=>{if(s==='SUBSCRIBED')handlers.ready();else if(['TIMED_OUT','CHANNEL_ERROR','CLOSED'].includes(s))handlers.down();});
  return ()=>{void api.removeChannel(ch);};}
 return {identity,rpc,inbox,requiresAccess:async()=>!(await api.auth.getSession()).data.session};
}
function create(adapter,{change,receive,error,timeout=27000,setIntervalFn=setInterval,clearIntervalFn=clearInterval}){
 let self=null,room=null,host=false,closed=false,ready=false,closing=false,detach=null,expiry=null,busy=false,retryBusy=false,generation=0,peers=new Map(),joined=new Map(),chain=Promise.resolve(),pending=0,epoch="";
 const connections=()=>[...peers].filter(([,v])=>v.open).map(([id])=>id);
 const status=()=>({room,host,ready,busy,closing,peers:[...joined].filter(([i])=>i!==self).map(([id,name])=>({id,name,connected:connections().includes(id)}))});
 const update=()=>change(status());
 const line=(p,m)=>{if(m&&m.room===1&&typeof m.type==='string')receive({type:'line',peer:p,line:JSON.stringify(m)});};
 function closePeer(p){const x=peers.get(p);if(x?.open){x.open=false;receive({type:'drop',peer:p});update();}}
 function forget(p){closePeer(p);peers.delete(p);joined.delete(p);receive({type:'gone',peer:p});update();}
 function down(){if(!ready||!room)return;ready=false;for(const [p] of peers)closePeer(p);update();}
 function clear(){if(expiry)clearIntervalFn(expiry);expiry=null;const close=detach;detach=null;if(close)close();joined.clear();peers.clear();room=null;host=false;ready=false;busy=false;closing=false;update();}
 async function leave(send=true){if(!room){generation++;busy=false;update();return;}if(closing)return;
  const r=room.room,g=++generation;closing=true;down();update();
  try{if(send)await adapter.rpc('leave',{p_room:r});}catch{error('server');}finally{if(g===generation)clear();}}
 function send(p,m){const g=generation,r=room?.room;if(!r||!ready||!uid(p)||pending>=128)return false;pending++;
  chain=chain.catch(()=>{}).then(async()=>{if(g!==generation||!ready)return;
   const ok=await adapter.rpc('packet',{p_room:r,p_to:p,p_line:JSON.stringify(m)});if(!ok)throw Error('server');
  }).catch(()=>{if(g===generation){closePeer(p);error('server');}}).finally(()=>pending--);return true;}
 function hello(p){if(!peers.has(p))peers.set(p,{open:false,seen:0,epoch:''});send(p,{t:'hello',epoch});}
 function openPeer(p){if(!peers.has(p))peers.set(p,{open:false,seen:0,epoch:''});const x=peers.get(p);x.seen=Date.now();
  if(!x.open){x.open=true;receive({type:'open',peer:p});update();}}
 function member(x){if(!host||!uid(x?.id)||x.id===self)return;joined.set(x.id,ArenaLink.clean(x.name));
  receive({type:'member',peer:x.id});hello(x.id);update();}
 function message(event,x){if(!room||!ready)return;
  if(event==='ended'){receive({type:'ended'});void leave(false);return;}
  if(event==='member'){member(x);return;}
  if(event==='gone'){
   if(x?.id===room.owner&&!host){receive({type:'ended'});void leave(false);return;}
   if(host&&uid(x?.id))forget(x.id);return;}
  const p=x?.from;if(!uid(p)||p===self||!host&&p!==room.owner||typeof x.line!=='string'||x.line.length>16384)return;
  let m;try{m=JSON.parse(x.line);}catch{return;}if(!m||typeof m!=='object')return;
  if(host&&!joined.has(p))member({id:p,name:''});
  if((m.t==='hello'||m.t==='ack')&&typeof m.epoch==='string'&&/^[a-f0-9]{24}$/.test(m.epoch)){
   if(!peers.has(p))peers.set(p,{open:false,seen:0,epoch:''});const known=peers.get(p);
   if(known.epoch&&known.epoch!==m.epoch)closePeer(p);known.epoch=m.epoch;
   if(m.t==='hello')send(p,{t:'ack',epoch});openPeer(p);return;
  }
  const peer=peers.get(p);if(!peer?.open)return;peer.seen=Date.now();line(p,m);
 }
 async function refresh(){if(!ready||!room||retryBusy)return;const r=room.room,g=generation;retryBusy=true;
  try{const fresh=await adapter.rpc('read',{p_room:r});if(g!==generation)return;
   if(!fresh){receive({type:'ended'});void leave(false);return;}
   const list=(fresh.members||[]).filter(x=>uid(x.id));
   if(host){for(const i of [...joined.keys()])if(i!==self&&!list.some(x=>x.id===i))forget(i);
    for(const x of list){if(x.id!==self&&!joined.has(x.id))member(x);else if(joined.has(x.id))joined.set(x.id,ArenaLink.clean(x.name));}}
   update();
  }catch{if(g===generation)error('server');}finally{retryBusy=false;}}
 function pulse(){if(!room||closing)return;
  if(Date.now()>=Date.parse(room.expires)){receive({type:'ended'});void leave(false);return;}
  if(!ready)return;
  for(const [p,s] of peers){if(s.open&&Date.now()-s.seen>timeout)closePeer(p);if(host||!s.open)hello(p);}}
 async function start(create,name,invite,pass){if(busy||room||closed)return false;
  if(!create&&!validCode(invite)){error('code');return false;}
  busy=true;update();const g=++generation;let opened;
  try{self=await adapter.identity(pass);if(!uid(self))throw Error('auth');if(g!==generation)return false;
   opened=await adapter.rpc(create?'open':'enter',create?{p_name:ArenaLink.clean(name)}:{p_code:code(invite),p_name:ArenaLink.clean(name)});
   if(!opened||!uid(opened.room)||!uid(opened.owner)){throw Error(create?'busy':'notFound');}
   if(g!==generation){void adapter.rpc('leave',{p_room:opened.room}).catch(()=>{});return false;}
   room=opened;host=opened.owner===self;joined=new Map((opened.members||[]).filter(x=>uid(x.id)).map(x=>[x.id,ArenaLink.clean(x.name)]));
   receive({type:'room',host,owner:room.owner,peers:host?[...joined.keys()].filter(x=>x!==self):[room.owner]});
   const attempt=()=>{if(!room||g!==generation||closing)return;epoch=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');ready=true;
    if(host){for(const p of joined.keys())if(p!==self)hello(p);}else hello(room.owner);
    update();void refresh();};
   detach=adapter.inbox(room.room,self,{ready:attempt,down:()=>{if(g===generation)down();},message:(k,x)=>{if(g===generation)message(k,x);}});
   expiry=setIntervalFn(pulse,Math.max(1000,Math.floor(timeout/3)));return true;
  }catch(e){if(g===generation){error(['auth','notFound','busy','access'].includes(e.message)?e.message:'server');if(room){receive({type:'ended'});void leave();}}return false;}
  finally{if(g===generation){busy=false;update();}}
 }
 return {host:(n,p)=>start(true,n,null,p),join:(n,c,p)=>start(false,n,c,p),send:(p,line)=>{try{return send(p,JSON.parse(line));}catch{return false;}},leave,status,close(){closed=true;void leave();}};
}
root.OnlineWire=Object.freeze({create,supabaseAdapter,uid,code,validCode});
})(typeof window==='undefined'?globalThis:window);
