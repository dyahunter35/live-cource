(function(root){'use strict';
const $=id=>document.getElementById(id), G=GroupText.t, T=GameI18n.t;
const copy={
 title:['اللعب أونلاين','اللعب عبر الإنترنت','Online play'],off:['اللعب أونلاين لسه ما اتفعّل. اللعب المحلي والبلوتوث شغالين.','اللعب عبر الإنترنت غير مفعّل بعد. يمكنك اللعب محليًا أو بالبلوتوث.','Online play hasn’t been enabled yet. Local and Bluetooth play are still available.'],
 host:['افتح غرفة خاصة','أنشئ غرفة خاصة','Create private room'],join:['انضم بالرمز','انضم باستخدام الرمز','Join with code'],code:['رمز الغرفة','رمز الغرفة','Room code'],pick:['اختار لعبة والناس الحيلعبوا معاك.','اختر اللعبة واللاعبين المشاركين.','Choose a game and who will play.'],
 home:['الأونلاين','عبر الإنترنت','Online'],ready:['متصل','متصل','Connected'],wait:['مستني الاتصال…','بانتظار الاتصال…','Waiting for connection…'],enter:['شارك الرمز مع الناس العايزهم يلعبوا معاك.','شارك الرمز فقط مع من تريد اللعب معهم.','Share the code only with the people you want to play with.'],guest:['المضيف بيختار اللعبة واللاعبين.','يختار المضيف اللعبة واللاعبين.','The host picks the game and players.'],
 start:['أرسل دعوة المباراة','أرسل دعوة المباراة','Send match invite'],exit:['اطلع من الغرفة','غادر الغرفة','Leave room'],close:['ارجع','رجوع','Back'],name:['اسمك','اسمك','Your name'],
 busy:['ما قدرنا نفتح الغرفة. لو عندك غرفة مفتوحة، اطلع منها أول.','تعذّر فتح الغرفة. غادر أي غرفة مفتوحة أولًا.','Could not create a room. Leave any room you already have open.'],auth:['ما قدرنا نسجّل دخول اللعب أونلاين.','تعذّر تسجيل الدخول للعب عبر الإنترنت.','Could not sign in for online play.'],codeError:['اتأكد من رمز الغرفة.','تحقق من رمز الغرفة.','Check the room code.'],notFound:['الغرفة غير متاحة أو ممتلئة.','الغرفة غير متاحة أو ممتلئة.','The room is unavailable or full.'],server:['الاتصال متعذر. جرّب تاني لمن النت يرجع.','الاتصال غير متاح. حاول عندما يعود الإنترنت.','Connection failed. Try again when you’re back online.'],ended:['الغرفة اتقفلت.','أُغلقت الغرفة.','The room is closed.'],other:['أقفل غرفة البلوتوث قبل اللعب أونلاين.','أغلق غرفة البلوتوث قبل اللعب عبر الإنترنت.','Close the Bluetooth room before playing online.'],
 pass:['رمز الدخول للتجربة','رمز دخول التجربة','Pilot access code'],access:['أدخل رمز الدخول البتاخدو من صاحب التطبيق.','أدخل رمز الدخول من صاحب التطبيق.','Enter the access code from the app owner.'],
 hint:['لعب خاص مع أصدقاء، بدون ترتيب عام.','لعب خاص مع الأصدقاء، دون ترتيب عام.','Private play with friends, no public ranking.'],select:['اللعبة','اللعبة','Game'],phone:['لاعب','لاعب','Player']};
const text=k=>(copy[k]||copy.server)[GameI18n.locale==='en'?2:GameI18n.locale==='ar'?1:0];
function create({adapter,available,paint,finish,pair,name}){
 const dialog=$('onlineRoom'),invite=$('onlineGroupInvite'),list=$('onlinePeers'), game=$('onlineGame'), size=$('onlineSize');
 let room,wire,notice='',roster=new Set(),returnFocus=null,transportState=null,needsAccess=!!adapter?.requiresAccess;const digits=GameI18n.digits;
 function render(w=transportState){transportState=w;const s=room?.snapshot(), active=!!w?.room, connected=new Set(s?.ready||[]);
  const get=k=>$(k);const rev=s?.invite;
  if(rev&&!s.host&&!rev.accepted){$('onlineGroupInviteTitle').textContent=text('title');$('onlineGroupInviteFrom').textContent=rev.name||T('btHost');$('onlineGroupInviteGame').textContent=G(rev.g);if(!invite.open){hide();$('onlineGroupInviteName').value=name();invite.showModal();$('onlineGroupInviteTitle').focus();}}else if(invite.open)invite.close();get('onlineEntry').textContent=text('title');get('onlineMode').textContent=text('home');get('onlineTitle').textContent=text('title');
  for(const [id,key] of Object.entries({onlineHost:'host',onlineJoin:'join',onlineCodeLabel:'code',onlineNameLabel:'name',onlineStart:'start',onlineLeave:'exit',onlineClose:'close',onlineGameLabel:'select',onlinePassLabel:'pass'}))get(id).textContent=text(key);
  get('onlineInfo').textContent=!wire?text('off'):!available()&&!active?text('other'):notice?text(notice):!active?text('hint'):!w.ready?text('wait'):w.host?text('enter')+' '+text('pick'):text('guest');
  for(const k of ['onlineHost','onlineJoin','onlineCodeInput','onlineNameInput'])get(k).hidden=!wire||active||!available();
  get('onlinePassInput').hidden=!wire||active||!available()||!needsAccess;
  get('onlineHost').disabled=get('onlineJoin').disabled=!!w?.busy;
  get('onlineLeave').hidden=!active;get('onlineLeave').disabled=!!w?.closing;
  get('onlineInviteCode').hidden=!active||!w?.host;get('onlineInviteCode').setAttribute('aria-label',text('code'));const shownCode=w?.host?(w.room.code.match(/.{1,6}/g)||[]).join('-'):'';if(get('onlineInviteCode').value!==shownCode)get('onlineInviteCode').value=shownCode;
  get('onlineGameRow').hidden=!active||!w?.host;get('onlineSizeRow').hidden=get('onlineGameRow').hidden||game.value!=='boxes';get('onlineSizeLabel').textContent=RoomUI.copy('board');
  const cfg=GroupRules.catalog[game.value]||{min:2,max:2}, valid=[...roster].filter(p=>connected.has(p));
  const start=get('onlineStart');start.hidden=!active||!w?.host||!w.ready||s?.group||!!s?.invite;start.disabled=valid.length+1<cfg.min||valid.length+1>cfg.max;
  list.hidden=!active||!w.host;list.replaceChildren();if(!list.hidden)for(const p of w.peers){const input=document.createElement('input');input.type='checkbox';input.checked=roster.has(p.id);input.disabled=!connected.has(p.id)||!!s?.invite||s?.group;input.value=p.id;input.addEventListener('change',()=>{if(input.checked){if(cfg.max===2)roster.clear();roster.add(p.id);}else roster.delete(p.id);render();});const label=document.createElement('label');label.append(input,document.createTextNode((p.name||text('phone'))+(connected.has(p.id)?' · '+text('ready'):'')));list.append(label);}
 }
 function options(key){game.replaceChildren(...[...Object.keys(ArenaLink.limits),...Object.keys(GroupRules.catalog)].map(k=>new Option(GroupRules.catalog[k]?G(k):T(k),k)));if(key&&[...game.options].some(o=>o.value===key))game.value=key;
  const old=size.value;size.replaceChildren(...GroupRules.boardSizes.map(n=>new Option(digits(n)+' × '+digits(n),n)));size.value=old||'5';}
 function show(key){notice='';options(key||game.value);if(!transportState?.room)$('onlineName').value=$('onlineName').value||name();returnFocus=document.activeElement;if(!dialog.open)dialog.showModal();render();$('onlineTitle').focus();
  if(adapter?.requiresAccess)void adapter.requiresAccess().then(v=>{needsAccess=v;render();}).catch(()=>{});}
 function hide(){if(dialog.open)dialog.close();}
 function say(k){notice=k;render();}
 function onPair(e,p,a){pair(e,p,a);}
 function finishRoom(){room?.stop(false);roster.clear();}
 if(adapter){
  room=GroupRoom.create({native:{hostRoom:()=>true,joinRoom:()=>true,updateRoom:()=>true,sendRoom:(p,m)=>wire.send(p,m),stopRoom:()=>{}},change:()=>render(),game:(m,ctx)=>{if(m&&ctx?.live)hide();paint(m,ctx);},finished:finish,pair:onPair,validPeer:OnlineWire.uid,release:100});
  wire=OnlineWire.create(adapter,{change:render,error:k=>say(k==='code'?'codeError':k),receive:e=>{
   if(e.type==='room'){room.setName($('onlineName').value);if(e.host)room.hostOnline(e.peers);else room.joinStart(e.owner);}
   else if(e.type==='member'){room.addPeer(e.peer);}
   else if(e.type==='gone'){roster.delete(e.peer);room.kickPeer(e.peer);}
   else if(e.type==='ended'){finishRoom();say('ended');}
   else room.event(e);
  }});
 }
 $('onlineGroupAccept').onclick=()=>room?.answer(true,$('onlineGroupInviteName').value);$('onlineGroupDecline').onclick=()=>room?.answer(false);invite.addEventListener('cancel',()=>room?.answer(false));
 $('onlineEntry').onclick=()=>show();$('onlineClose').onclick=hide;
 dialog.addEventListener('close',()=>{if(returnFocus?.getClientRects().length)returnFocus.focus({preventScroll:true});});
 $('onlineInviteCode').onclick=e=>e.target.select();game.onchange=()=>{roster.clear();render();};
 $('onlineHost').onclick=()=>{if(!available())return;notice='';void wire?.host($('onlineName').value,$('onlinePass').value).then(ok=>{if(ok)$('onlinePass').value='';});};
 $('onlineJoin').onclick=()=>{if(!available())return;notice='';void wire?.join($('onlineName').value,$('onlineCode').value,$('onlinePass').value).then(ok=>{if(ok)$('onlinePass').value='';});};
 $('onlineLeave').onclick=()=>{finishRoom();void wire?.leave();};
 $('onlineStart').onclick=()=>{const k=game.value,list=room.snapshot().ready.filter(p=>roster.has(p));const s=room.snapshot();
  if(s.pairActive&&(list.length!==1||s.pairPeer!==list[0]||GroupRules.catalog[k]))room.closePair();
  if(GroupRules.catalog[k])room.start(k,$('onlineName').value,list,{size:+size.value});
  else if(list.length===1&&(room.snapshot().pairPeer===list[0]||room.attachPair(list[0]))){hide();pair('choose','',k);}
  render();};
 options('xo');render();
 return {show,hide,render,room,wire,enabled:!!adapter,active:()=>!!wire?.status().room,accept(ok,n){room?.answer(ok,n);},close(){finishRoom();wire?.close();}};
}
root.OnlineUI=Object.freeze({create,text});
})(window);
