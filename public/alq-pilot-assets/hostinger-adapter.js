(function(root){'use strict';
function adapter(url){
 const endpoint=new URL(url,location.href);const key='alq.hostinger.auth.v1:'+endpoint.href;let stash=null;
 const credentials=()=>{try{return stash||JSON.parse(localStorage.getItem(key)||'null');}catch{return stash;}};
 const remember=x=>{stash=x;try{if(x)localStorage.setItem(key,JSON.stringify(x));else localStorage.removeItem(key);}catch{}};
 async function call(op,fields={},opts={}){return fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...fields,token:credentials()?.token||null}),...opts});}
 async function result(op,a){const r=await call(op,a,{signal:AbortSignal.timeout(9000)});if(r.status===401){remember(null);throw Error('access');}if(!r.ok)throw Error('server');return (await r.json()).data;}
 async function identity(pass){if(credentials()?.token){try{return await result('identity');}catch(e){if(e.message!=='access')throw e;}}
  const code=String(pass||'').replace(/[\s-]/g,'').toUpperCase();if(!/^[A-F0-9]{32}$/.test(code))throw Error('access');const x=await result('auth',{pass:code});if(!x?.token||!OnlineWire.uid(x.id))throw Error('auth');remember(x);return x.id;}
 function inbox(room,_uid,handlers){let closed=false,wasReady=false,since='0',delay=800,controller=null,timer=null;
  const down=()=>{if(wasReady){wasReady=false;handlers.down();}};
  async function cycle(){if(closed)return;controller=new AbortController();let rotation=false,ended=false,idle;
   const arm=()=>{clearTimeout(idle);idle=setTimeout(()=>controller.abort(),9000);};arm();
   try{
    const res=await call('stream',{p_room:room,since},{signal:controller.signal});if(res.status===401){remember(null);throw Error('auth');}if(res.status===404){handlers.message('ended',{});closed=true;return;}
    if(!res.ok||!res.headers.get('content-type')?.includes('text/event-stream')||!res.body)throw Error('sse');
    const reader=res.body.getReader(),decoder=new TextDecoder();let buf='';
    while(!closed){const z=await reader.read();if(z.done)break;arm();buf+=decoder.decode(z.value,{stream:true});if(buf.length>131072)throw Error('frame');
     for(let br;(br=buf.indexOf('\n\n'))!==-1;){const frame=buf.slice(0,br);buf=buf.slice(br+2);let event='',data='',id='';
      for(const field of frame.split('\n')){if(field.startsWith('event: '))event=field.slice(7);if(field.startsWith('data: '))data=field.slice(6);if(field.startsWith('id: '))id=field.slice(4);}
      if(event==='ready'){delay=800;if(!wasReady){wasReady=true;handlers.ready();}}
      else if(event==='rotate')rotation=true;
      else if(event==='ended'){ended=true;handlers.message('ended',{});closed=true;break;}
      else if(['packet','member','gone'].includes(event)&&/^\d{1,19}$/.test(id)){if(BigInt(id)<=BigInt(since))continue;since=id;try{handlers.message(event,JSON.parse(data));}catch{}}
     }
    }
    if(ended||closed)await reader.cancel();else if(!rotation)down();
   }catch{if(!closed)down();}
   finally{clearTimeout(idle);if(!closed){timer=setTimeout(cycle,rotation?120:delay);if(!rotation)delay=Math.min(9000,delay*2);}}
  }
  const wentOffline=()=>{down();controller?.abort();};window.addEventListener('offline',wentOffline);
  void cycle();return ()=>{closed=true;clearTimeout(timer);controller?.abort();window.removeEventListener('offline',wentOffline);};}
 return {identity,rpc:(n,a)=>result(n,a),inbox,requiresAccess:async()=>!credentials()?.token};
}
root.HostingerWire=Object.freeze({adapter});
})(window);
