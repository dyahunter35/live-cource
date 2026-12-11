(function(root){'use strict';
const $=id=>document.getElementById(id),t=GameI18n.t;
const bridge=root.AlQannasLink;
function parse(s,f){try{return JSON.parse(s);}catch{return f;}}
function create({paint,finish,name,current,memoryLevel,saveMemoryLevel,sendPair,closePair,isRoom,onlineRoom}){
 const panel=$('btPanel'), pop=$('btInvite'), notice=$('btNotice');
 let origin=null, target=null, purpose='', local='', nativeState='idle', noticeTimer=0, noticeKey='', retryTimer=0, deadline=0;
 let overRoom=false;const linkType=()=>overRoom==='online'?'online':'bluetooth';const link=ArenaLink.create({send:s=>overRoom?sendPair(s):bridge?.send(s),change:render,ended:finish,invite:showInvite});
 const native=()=>bridge?parse(bridge.state(),{}):{};
 const clearPanel=()=>{if(panel.open)panel.close();};
 function showInvite(){
  // The invite is the only modal above the current app screen.
  clearPanel();$('btGuestName').value=name();render();if(!pop.open)pop.showModal();$('btInviteTitle').focus();
 }
 function render(s=link.snapshot()){
  if(!s.request&&pop.open)pop.close();
  if(s.request&&!s.request.accepted&&s.role===2){
   $('btInviteFrom').textContent=s.request.name||t('btHost');
   $('btInviteGame').textContent=t(s.request.g)+(s.request.g==='memory'?' · '+t(s.request.level==='hard'?'memHard':'memEasy'):'');
   $('btInviteArt').src='art/'+s.request.g+'.svg';
  }
  const n=native();nativeState=n.state||'idle';
  const busy=['hosting','connecting'].includes(nativeState);
  const resume=!!s.session&&!s.online;const roomBusy=isRoom?.()&&!overRoom;
  $('btPanelStatus').textContent=overRoom==='online'?(s.online?OnlineUI.text('ready'):OnlineUI.text('wait')):roomBusy?RoomUI.copy('roomBusy'):overRoom&&resume?RoomUI.copy('pause'):t(!n.supported?'btUnsupported':local||s.notice||(s.online?'btConnected':busy?(nativeState==='hosting'?'btHosting':'btJoining'):!n.ready?'btNeed':!n.enabled?'btOff':resume?'btLost':'btChoose'));
  $('btGrant').hidden=!!overRoom||!n.supported||n.ready;
  $('btEnable').hidden=!!overRoom||!n.supported||!n.ready||n.enabled;
  $('btPair').hidden=!!overRoom||!n.supported||s.online||busy;
  $('btPick').hidden=roomBusy||overRoom||!n.supported||!n.ready||!n.enabled||s.online||busy||resume;
  $('btStop').hidden=!s.online&&!busy&&!resume;
  $('btReconnect').hidden=overRoom||!resume||busy||!n.ready||!n.enabled;
  $('btSend').hidden=!(s.online&&s.role===1&&purpose&&!s.request&&(!s.session||s.session.m.snapshot().phase==='over'));
  $('btMemLevelRow').hidden=$('btSend').hidden||purpose!=='memory';
  $('btSend').textContent=purpose?t('btSendGame',{game:t(purpose)}):t('btSend');
  $('btName').hidden=!s.online;
  $('btLink').hidden=false;
  $('btMode').hidden=s.online&&s.role!==1;
  $('btInGame').hidden=overRoom==='online'||!!s.session||!s.online||s.role!==1;
  $('btDesk').hidden=!s.session;
  $('btDesk').textContent=overRoom==='online'?OnlineUI.text('title'):t(s.online?'btManage':'btReconnect');
  $('btDesk').classList.toggle('bt-lost',!!s.session&&!s.online);
  if(s.notice!==noticeKey){
   noticeKey=s.notice; clearTimeout(noticeTimer);
   notice.textContent=s.notice==='btLost'&&s.session?'':s.notice?t(s.notice):'';
   if(notice.textContent&&s.notice!=='btWaiting')noticeTimer=setTimeout(()=>notice.textContent='',4500);
  }
  if(panel.open&&!$('btPick').hidden)list();
  paint(s);
 }
 function list(){
  const select=$('btDevice'), held=select.value, items=parse(bridge.paired(),[])
   .filter(x=>x&&/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(x.address));
  const names=items.map(d=>ArenaLink.clean(d.name));
  select.replaceChildren(new Option(t(items.length?'btPickPhone':'btNoPhones'),''));
  items.forEach((d,i)=>{const n=names[i];select.append(new Option(n&&names.filter(x=>x===n).length===1?n:(n?n+' · ':'')+d.address.slice(-8),d.address));});
  if(items.some(d=>d.address===held))select.value=held;
  else if(items.some(d=>d.address===target))select.value=target;
  else if(items.length===1)select.value=items[0].address;
  buttons();
 }
 function buttons(){for(const k of ['btHost','btJoin'])$(k).disabled=!$('btDevice').value;}
 function panelOpen(g=''){
  purpose=g;if(g==='memory')$('btMemLevel').value=MemoryDeck.difficulty(memoryLevel());origin=document.activeElement;local='';$('btAlias').value=name();
  if(!panel.open)panel.showModal();render();$('btTitle').focus();
 }
 function start(r,addr){if(!addr||!bridge||overRoom)return;target=addr;local='';link.link(r,addr);(r===1?bridge.host(addr):bridge.join(addr));render();}
 function stop(){if(overRoom){if(link.snapshot().session)link.end();closePair();return;}clearTimeout(retryTimer);deadline=0;bridge?.stop();link.disconnect();local='';render();}
 $('btLink').onclick=()=>panelOpen();$('btMode').onclick=()=>panelOpen(current());$('btInGame').onclick=()=>panelOpen(current());$('btDesk').onclick=()=>overRoom==='online'?onlineRoom():panelOpen();
 $('btClose').onclick=clearPanel;panel.addEventListener('close',()=>{if(!pop.open&&origin?.getClientRects().length)origin.focus();});
 $('btDevice').onchange=buttons;
 $('btHost').onclick=()=>start(1,$('btDevice').value);$('btJoin').onclick=()=>start(2,$('btDevice').value);
 $('btReconnect').onclick=()=>{deadline=Date.now()+180000;start(link.snapshot().role,link.snapshot().peer);};
 $('btGrant').onclick=()=>bridge?.ensurePermissions();$('btEnable').onclick=()=>bridge?.enable();$('btPair').onclick=()=>bridge?.settings();
 $('btStop').onclick=stop;$('btSend').onclick=()=>{if(purpose==='memory')saveMemoryLevel($('btMemLevel').value);link.propose(purpose,$('btAlias').value,$('btMemLevel').value);clearPanel();};
 $('btAccept').onclick=()=>{link.answer(true,$('btGuestName').value);pop.close();};
 $('btDecline').onclick=()=>{link.answer(false);pop.close();};
 pop.addEventListener('cancel',()=>link.answer(false));
 function retry(){if(overRoom)return;clearTimeout(retryTimer);const s=link.snapshot();if(!s.peer||!s.role||s.online||!deadline||Date.now()>=deadline)return;
  retryTimer=setTimeout(()=>{const n=native(),cur=link.snapshot();if(!cur.online&&cur.peer===s.peer&&cur.role===s.role&&n.ready&&n.enabled&&n.state==='idle')start(cur.role,cur.peer);},s.role===1?850:1750);
 }
 function event(e,d){
  if(e==='line'){link.line(d);return;}
  if(e==='open'){clearTimeout(retryTimer);deadline=0;local='';link.open(d);return;}
  if(e==='error'){if(d==='drop'){link.drop();deadline=Date.now()+180000;}else local=d==='timeout'?'btTimeout':'btFailure';retry();}
  if(e==='permissions')local=d?'':'btDenied';
  if(e==='enabled')local=d?'':'btOff';
  if(e==='refresh'){local='';retry();}
  render();
 }
 function roomEvent(e,address,arg,via='bluetooth'){
  if(e==='open'){overRoom=via;link.link(arg?1:2,address);link.open(address);}
  else if(overRoom===via&&e==='line')link.line(arg);
  else if(overRoom===via&&e==='drop')link.drop();
  else if(overRoom===via&&e==='resume'&&!link.snapshot().online)link.open(address);
  else if(overRoom===via&&e==='stop'){overRoom=false;link.disconnect();}
 }
 window.AlQannasLinkEvents={dispatch:event};
 return {render,roomEvent, open:panelOpen, get state(){return {...link.snapshot(),via:linkType()};},user:link.user, exit:()=>link.end(), rematch(g){if(!link.replay())panelOpen(g);}};
}
root.LinkUI={create};
})(window);
