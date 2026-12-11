(function(root){'use strict';
const $=id=>document.getElementById(id), T=GameI18n.t, G=GroupText.t;
const words={
 lobby:['غرفة البلوتوث','غرفة البلوتوث','Bluetooth room'],
 invite:['دعوة لألعاب الجماعة','دعوة إلى ألعاب المجموعة','Group game invitation'],
 host:['افتح غرفة','افتح غرفة','Host a room'],join:['انضم لغرفة','انضم إلى غرفة','Join a room'],
 select:['المضيف يختار تلفون لكل لاعب تاني. باقي اللاعبين يختاروا تلفون المضيف بس. اربطوا التلفونات في إعدادات أندرويد أول.','يختار المضيف هاتفًا لكل لاعب آخر، ويختار المنضمون هاتف المضيف فقط. اقترنوا أولًا في إعدادات أندرويد.','The host selects one paired phone per other player. Each guest selects just the host phone. Pair in Android settings first.'],
 default:['البداية','الحد الأدنى','Starts at'],
 limit:['عدد التلفونات الكلّي للعبة دي:','إجمالي الهواتف لهذه اللعبة:','Total phones for this game:'],
 old:['حدّث النسخة','حدّث الإصدار','Update required'],
 guest:['الغرفة متصلة. المضيف هو البختار اللاعبين وببدأ المباراة.','الغرفة متصلة. يختار المضيف اللاعبين ويبدأ المباراة.','Connected. The host picks the players and starts the match.'],
 ready:['متصل','متصل','Connected'],empty:['ما في تلفونات مربوطة.','لا توجد هواتف مقترنة.','No paired phones.'],
 wait:['مستني اللاعبين يتصلوا أو يقبلوا الدعوة…','بانتظار اتصال اللاعبين أو قبولهم الدعوة…','Waiting for players to connect or accept…'],
 pause:['في تلفون ما متصل. اللعب واقف لحد ما الاتصال يرجع. الجولة المؤقتة بتبدأ من جديد لو اتقطعت.','هاتف غير متصل. تتوقف المباراة حتى يعود الاتصال. تُعاد الجولة المؤقتة إذا انقطعت.','A phone is offline. Play is paused until it returns. An interrupted timed turn restarts.'],
 resume:['ارجع للمباراة','العودة إلى المباراة','Return to match'],
 wrong:['اختار عدد اللاعبين المناسب من التلفونات المتصلة.','اختر العدد المناسب من الهواتف المتصلة.','Select the right number of connected phones.'],
 board:['حجم لوحة المربعات','حجم لوحة المربعات','Board size'],
 local:['العب في نفس التلفون','العب على الهاتف نفسه','Play on this phone'],
 localModes:['خيارات اللعب في نفس التلفون','خيارات اللعب على الهاتف نفسه','Play on this phone'],
 roster:['اختار التلفونات الحتلعب المباراة دي. الباقين بيفضلوا في الغرفة.','اختر الهواتف المشاركة في هذه المباراة. تبقى الهواتف الأخرى في الغرفة.','Choose who plays this match. The others stay in the room.'],
 add:['تعديل تلفونات الغرفة','تعديل هواتف الغرفة','Manage room phones'],
 save:['احفظ تلفونات الغرفة','احفظ هواتف الغرفة','Save room phones'],
 hostReplay:['مستني المضيف يبدأ مباراة جديدة.','بانتظار أن يبدأ المضيف مباراة جديدة.','Waiting for the host to play again.'],
 start:['ابدأ المباراة','ابدأ المباراة','Start match'],
 choose:['حدّد اللعبة من القائمة، وبعد داك أرسل الدعوة.','اختر لعبة من القائمة ثم أرسل الدعوة.','Pick a game from the menu, then send an invitation.'],
 noturn:['مستني الزول العليهو الدور','بانتظار اللاعب صاحب الدور','Waiting for the active player'],
 mime:['خمّنوا بصوت. الكلمة بتظهر للممثّل بس.','خمنوا بصوتٍ عالٍ. لا تظهر الكلمة إلا للممثل.','Guess aloud. Only the actor sees the word.'],
 current:['البطاطا مع ','البطاطا مع ','Potato holder: '],
 virtual:['اضغط «استلمت» في تلفونك لمن يجيك الدور. ما في تلفون بيتناول باليد هنا.','اضغط «استلمت» على هاتفك عندما يحين دورك. لا يُنقل الهاتف ماديًا.','Tap “Got it” on your phone when you are next. No physical handover.'],
 leave:['لو رجعت للقائمة، لعبة الجماعة بتنتهي للكل. غرفة البلوتوث بتفضل مفتوحة.','الرجوع إلى القائمة ينهي المباراة للجميع، وتبقى غرفة البلوتوث مفتوحة.','Returning to the menu ends this game for everyone. The Bluetooth room stays open.'],
 roomBusy:['افتح غرفة البلوتوث أو اقفلها عشان تبدأ ربط تاني.','افتح غرفة البلوتوث أو أغلقها قبل بدء اتصال آخر.','Use or close the Bluetooth room before starting another connection.'],
 legacy:['اقطع اتصال اللعب الثنائي قبل ما تفتح غرفة جماعة.','اقطع الاتصال الثنائي قبل فتح غرفة المجموعة.','Disconnect the two-player link before opening a group room.'],
 unsupported:['غرفة البلوتوث محتاجة النسخة الجديدة على كل تلفون.','تتطلب غرفة البلوتوث الإصدار الجديد على كل هاتف.','Bluetooth rooms require the new version on each phone.']};
const copy=k=>words[k][GameI18n.locale==='en'?2:GameI18n.locale==='ar'?1:0];
function create({paint,finish,name,pair,onChange}){
 const bridge=root.AlQannasLink;
 const panel=$('roomPanel'), invite=$('roomInvite');let target='', openedDuringGame=false, origin=null, selected=new Set(), info='', shownInvite='',roster=new Set(),rosterTouched=false,board=5,managing=false;
 const supported=!!bridge?.hostRoom;
 const native={hostRoom:x=>bridge?.hostRoom?.(x),updateRoom:x=>bridge?.updateRoom?.(x),joinRoom:x=>bridge?.joinRoom?.(x),sendRoom:(p,x)=>bridge?.sendRoom?.(p,x),stopRoom:()=>bridge?.stopRoom?.()};
 let room;
 const controller=()=>room.snapshot();
 function status(){try{return JSON.parse(bridge?.state()||'{}');}catch{return {};}}
 function bonded(){try{return JSON.parse(bridge?.paired()||'[]').filter(x=>/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(x.address));}catch{return [];}}
 function render(s=controller()){
  const n=status(), open=s.phase!=='idle', standard=['rps','c4','xo','memory','race'].includes(target), cfg=standard?{min:2,max:2}:GroupRules.catalog[target], range=cfg?digits(cfg.min)+(cfg.max===cfg.min?'':'–'+digits(cfg.max)):'';
  const peers=s.peers, connected=s.ready.length;
  if(!rosterTouched&&cfg)roster=new Set(s.ready.slice(0,cfg.min-1));
  const count=1+[...roster].filter(p=>s.ready.includes(p)).length;
  const canChoose=open&&s.host&&cfg&&!s.group&&!s.invite&&!managing;
  const canManage=open&&s.host&&!s.group&&!s.invite&&!s.pairActive&&typeof bridge?.updateRoom==='function';
  const rev=s.invite;
  if(!s.host&&rev&&!rev.accepted){
   $('roomInviteTitle').textContent=copy('invite');$('roomInviteGame').textContent=G(rev.g)+' · '+G('range',{n:digits(rev.count)})+(rev.g==='boxes'?' · '+digits(rev.size)+' × '+digits(rev.size):'');
   $('roomInviteFrom').textContent=rev.name||T('btHost');
   if(shownInvite!==rev.id){shownInvite=rev.id;$('roomGuestName').value=name();if(panel.open)panel.close();if(!invite.open)invite.showModal();$('roomInviteTitle').focus();}
  }else{if(invite.open)invite.close();shownInvite='';}
  $('roomEntry').hidden=!supported||s.phase==='idle'; $('roomEntry').textContent=copy('lobby');
  if(!panel.open)return;
  $('roomTitle').textContent=copy('lobby');$('roomHelp').textContent=info||(!supported?copy('unsupported'):!n.ready?T('btNeed'):!n.enabled?T('btOff'):open?(rev?copy('wait'):canChoose?copy('roster'):!s.host&&connected?copy('guest'):s.older.length?copy('unsupported'):connected<peers.length?copy('wait'):copy('choose')):n.state&&n.state!=='idle'?copy('legacy'):copy('select'));
  $('roomLimit').textContent='';if(cfg){const n=document.createElement('bdi');n.dir='ltr';n.textContent=range;$('roomLimit').append(copy('limit')+' ',n);}
  if(cfg&&!open&&s.host===false&&selected.size===0)$('roomLimit').append(' · '+copy('default')+' '+digits(cfg.min));
  const choices=$('roomChoices');const prior=document.activeElement?.dataset.roomPhone;choices.replaceChildren();
  const list=bonded();
  function label(d,on,toggle,disabled=false){const input=document.createElement('input');input.type='checkbox';input.checked=on;input.disabled=disabled;input.dataset.roomPhone=d.address;input.addEventListener('change',()=>{toggle(input.checked);info='';render();});const l=document.createElement('label');l.append(input,document.createTextNode(d.name||d.address));choices.append(l);if(prior===d.address&&!disabled)input.focus({preventScroll:true});}
  if(open&&!managing){for(const [i,p] of peers.entries()){
    const text=(s.names[i]||list.find(x=>x.address===p)?.name||p)+(s.ready.includes(p)?' · '+copy('ready'):s.older.includes(p)?' · '+copy('old'):'');
    if(canChoose)label({address:p,name:text},roster.has(p),checked=>{rosterTouched=true;if(checked){if(cfg.max===2)roster.clear();roster.add(p);}else roster.delete(p);},!s.ready.includes(p));
    else {const li=document.createElement('p');li.textContent=text;choices.append(li);}
   }}
  else if(n.ready&&n.enabled&&supported){if(!list.length){const p=document.createElement('p');p.textContent=copy('empty');choices.append(p);}for(const d of list)label(d,selected.has(d.address),checked=>{if(checked)selected.add(d.address);else selected.delete(d.address);},!selected.has(d.address)&&selected.size>=7);}
  $('roomBoard').hidden=!canChoose||target!=='boxes';$('roomBoardLabel').textContent=copy('board');
  const size=$('roomBoardSize');size.replaceChildren(...GroupRules.boardSizes.map(n=>new Option(digits(n)+' × '+digits(n),n)));size.value=board;
  $('roomManage').hidden=!canManage||managing;$('roomManage').textContent=copy('add');
  $('roomSave').hidden=!canManage||!managing;$('roomSave').disabled=selected.size<1;$('roomSave').textContent=copy('save');
  $('roomHost').hidden=$('roomJoin').hidden=open||!supported||!n.ready||!n.enabled;
  $('roomHost').textContent=copy('host');$('roomJoin').textContent=copy('join');
  $('roomHost').disabled=selected.size<1||selected.size>7||n.state&&n.state!=='idle';
  $('roomJoin').disabled=selected.size!==1||n.state&&n.state!=='idle';
  $('roomGrant').hidden=!supported||n.ready;$('roomEnable').hidden=!supported||!n.ready||n.enabled;
  $('roomPair').hidden=!supported||(open&&!managing);
  $('roomAlias').hidden=!supported||!n.ready||!n.enabled;
  $('roomStop').hidden=!open;$('roomStop').disabled=s.phase==='closing';
  $('roomRetry').hidden=s.host||s.phase!=='paused';
  $('roomStart').hidden=!canChoose||!connected;
  $('roomStart').disabled=!cfg||count<cfg.min||count>cfg.max;
  if(canChoose&&connected&&(count<cfg.min||count>cfg.max)&&!info)$('roomHelp').textContent=copy('wrong');
  $('roomStart').textContent=standard?T('btSendGame',{game:T(target)}):copy('start');
  $('roomResume').hidden=!s.group;$('roomResume').textContent=copy('resume');
 }
 const digits=GameI18n.digits;
 function show(key=''){
  target=key;info='';managing=false;rosterTouched=false;openedDuringGame=controller().group;origin=document.activeElement;$('roomName').value=name();
  if(!panel.open)panel.showModal();render();$('roomTitle').focus();
 }
 room=GroupRoom.create({native,change:s=>{render(s);onChange?.();},finished:finish,pair,game:(m,ctx)=>{if(m&&panel.open&&ctx?.live&&!openedDuringGame)panel.close();paint(m,ctx);}});
 $('roomEntry').onclick=()=>show();
 $('roomClose').onclick=()=>panel.close();panel.addEventListener('close',()=>{if(!invite.open&&origin?.getClientRects().length)origin.focus();});
 $('roomName').onchange=()=>room.setName($('roomName').value);
 $('roomHost').onclick=()=>{info='';room.setName($('roomName').value);if(!room.hostStart([...selected])){info=T('btFailure');render();}};
 $('roomManage').onclick=()=>{selected=new Set(controller().peers);managing=true;info='';render();};
 $('roomSave').onclick=()=>{managing=false;rosterTouched=false;if(!room.updatePeers([...selected]))info=T('btFailure');render();};
 $('roomBoardSize').onchange=()=>{board=+ $('roomBoardSize').value;};
 $('roomJoin').onclick=()=>{room.setName($('roomName').value);info='';if(!room.joinStart([...selected][0])){info=T('btFailure');render();}};
 $('roomStop').onclick=()=>{room.stop();info='';managing=false;rosterTouched=false;render();};
 $('roomRetry').onclick=()=>room.reconnect();
 $('roomGrant').onclick=()=>bridge.ensurePermissions();$('roomEnable').onclick=()=>bridge.enable();$('roomPair').onclick=()=>bridge.settings();
 $('roomStart').onclick=()=>{info='';const phone=controller().pairPeer, list=controller().ready.filter(x=>roster.has(x));
 if(phone&&(list.length!==1||list[0]!==phone||GroupRules.catalog[target]))room.closePair();
 if(['rps','c4','xo','memory','race'].includes(target)){
  if(list.length===1&&(controller().pairPeer===list[0]||room.attachPair(list[0]))){panel.close();pair('choose','',target);return;}
 }else if(room.start(target,$('roomName').value,list,{size:board}))return;
 info=T('btFailure');render();};
 $('roomResume').onclick=()=>panel.close();
 $('roomAccept').onclick=()=>{room.answer(true,$('roomGuestName').value);invite.close();};
 $('roomDecline').onclick=()=>{room.answer(false);invite.close();};invite.addEventListener('cancel',()=>room.answer(false));
 return {show,render,event:room.event,sendPair:room.pairSend,closePair:room.closePair,move:room.move,replay:room.replay,end:room.end,stop:room.stop,hide:()=>{if(panel.open)panel.close();},get state(){return controller();}};
}
root.RoomUI={create,copy};
})(typeof window==='undefined'?globalThis:window);
