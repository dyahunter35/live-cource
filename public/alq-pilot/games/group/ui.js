(function(root){'use strict';
const D=GroupRules, T=GroupText.t, B=GroupText.b, N=GameI18n.digits;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const btn=(label,on,cls='secondary')=>{const e=make('button',cls,label);e.type='button';e.addEventListener('click',on);return e;};
const title=key=>T(key);
const art=key=>'art/group-'+key+'.svg';
const clearName=x=>String(x||'').replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,24);
const name=(raw,i)=>raw||T('name',{n:N(i+1)});
const numeral=x=>N(x), card=n=>({1:'A',11:'J',12:'Q',13:'K'}[n]||numeral(n));
const rand=Math.random;
function create({read,store,record,exit,leave,showRules,audio,focus,openRoom,openOnline,sendRoom,leaveRoom,replayRoom,preferRoom}){
 const menu=document.getElementById('menu'),tiles=document.getElementById('homeGames'),resume=document.getElementById('groupResume'),total=document.getElementById('gameCount');
 const panel=document.getElementById('groupView'),content=document.getElementById('groupContent');
 let m=null,key=null,display='setup',poll=0,letter='S',marks=0,error='',clock=null,source=null;
 let returnScroll=0, lastEdge=-1, remote=null, localBoard=5;
 function matchId(){return 'group-'+Date.now().toString(36)+'-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');}
 const cards=Object.entries(D.catalog).map(([k,cfg])=>{
  const card=btn('',()=>{audio.select();source=card;returnScroll=menu.scrollTop;openSetup(k,null,preferRoom?.());},'game-tile group-home-tile tile-'+k);card.id='group-'+k;
  const im=make('img');im.src='art/home/'+k+'.svg';im.alt='';
  const copy=make('span','tile-copy'),label=make('strong'),meta=make('small'),count=make('span');copy.append(label,meta);meta.append(count,document.createTextNode(' · '),make('span'));card.append(im,copy);tiles.append(card);
  return {k,cfg,label,count,mode:meta.lastChild};
 });
 function refresh(){const prev=read();
  total.textContent=N(tiles.childElementCount);
  for(const {k,cfg,label,count,mode} of cards){label.textContent=T(k);const [before,after]=T('range',{n:'{count}'}).split('{count}'),num=make('bdi','',N(cfg.min)+'–'+N(cfg.max));num.dir='ltr';count.replaceChildren(before,num,after);mode.textContent=typeof window.AlQannasLink?.hostRoom==='function'?GameI18n.t('btManage'):T('onePhone');}
  resume.hidden=!prev;resume.textContent=prev?(prev.state.phase==='over'?T('groupResult'):T('resume'))+' · '+T(prev.key):'';
 }
 function show(view){display=view;menu.hidden=true;panel.hidden=false;panel.scrollTop=0;render(true);}
 function hide(){panel.hidden=true;clearInterval(poll);poll=0;}
 function stop(){if(remote){remote=null;hide();return;}if(m&&!panel.hidden){const next=D.suspend(m.state);if(next!==m.state){m={...m,state:next};store(m);}}hide();}
 resume.addEventListener('click',()=>{const last=read();if(!last)return;remote=null;audio.select();source=resume;returnScroll=menu.scrollTop;m={...last,state:D.suspend(last.state)};
  if(m.key==='bluff'&&m.state.phase==='bid')m={...m,state:{...m.state,phase:'private'}};
  store(m);key=m.key;resetSelection();show('play');});
 function openSetup(k,last=null,preferred=false){remote=null;key=k;show('setup');if(last&&content.querySelector('.group-local'))content.querySelector('.group-local').open=true;if(preferred)document.getElementById('groupBluetooth')?.focus({preventScroll:true});if(last){const select=content.querySelector('#groupCount');select.value=last.length;
  select.dispatchEvent(new Event('change'));content.querySelectorAll('.group-names input').forEach((el,i)=>el.value=last[i]);}}
 function resetSelection(){letter='S';marks=0;error='';}
 function act(type,value){if(remote){if(remote.canAct)sendRoom(type,value);return;}const old=m.state,s=D.action(old,type,value,rand,Date.now());if(s===old){if(type==='yes'){error=T('duplicate');render();}return;}
  m={...m,state:s};resetSelection();if(s.key==='boxes'&&type==='edge')lastEdge=value;
  if(s.phase==='over')record(m);else store(m);
  if(s.phase==='over')audio.arcade('point');else if(s.phase==='caught'||s.phase==='bust')audio.arcade('miss');else if(type!=='tick')audio.arcade('tap');
  render(s.phase==='over'?'heading':s.turn!==old.turn?'turn':'heading');
 }
 function back(){audio.select();if(remote){leaveRoom();return;}stop();exit();menu.scrollTop=returnScroll;focus(source);}
 function isPlaying(){return !panel.hidden&&display==='play'&&m.state.phase!=='over';}
 function navigation(){const row=make('div','group-nav');const list=btn(T('menu'),()=>isPlaying()?leave(back,key,remote?'room':false):back(),'secondary home group-library-button');list.id='groupGameList';row.append(btn(T('rules'),()=>showRules(key),'rules-entry'),list);if(remote)row.append(btn(remote.online?OnlineUI.text('title'):GameI18n.t('btManage'),()=>remote.online?openOnline(''):openRoom(''),'secondary'));return row;}

 function heading(text,img){const h=make('h2','group-heading',text);h.id='groupTitle';h.tabIndex=-1;if(img){const icon=make('img');icon.src=img;icon.alt='';h.prepend(icon);}return h;}
 function p(x,cls='group-message'){return make('p',cls,x);}
 function note(key,args){return p(T(key,args));}
 function buttonList(n,current,cb){const sel=make('select');for(let i=1;i<=n;i++){const el=make('option','',N(i));el.value=i;sel.append(el);}sel.value=current;sel.addEventListener('change',cb);return sel;}
 function section(label,body){const div=make('label','group-form');div.append(make('span','',label),body);return div;}
 function renderSetup(){const cfg=D.catalog[key];content.append(heading(T(key),art(key)),note('setup'));
  const form=make('form','group-setup'),count=make('select');count.id='groupCount';
  for(let i=cfg.min;i<=cfg.max;i++){const op=make('option','',N(i));op.value=i;count.append(op);}count.value=cfg.min;
  const names=make('div','group-names'),values=[];const fields=()=>{[...names.querySelectorAll('input')].forEach((el,i)=>values[i]=el.value);names.replaceChildren();
   for(let i=0;i<+count.value;i++){const input=make('input');input.maxLength=24;input.dir='auto';input.value=values[i]||'';input.autocomplete='off';input.enterKeyHint='next';names.append(section(name('',i),input));}};
  count.addEventListener('change',fields);fields();const start=make('button','cta',T('play'));start.type='submit';start.id='groupStart';
  form.append(section(T('count'),count));if(key==='boxes'){const board=make('select');board.id='groupBoardSize';for(const n of D.boardSizes){const op=make('option','',N(n)+' × '+N(n));op.value=n;board.append(op);}board.dir='ltr';board.value=localBoard;board.onchange=()=>localBoard=+board.value;form.append(section(RoomUI.copy('board'),board));}form.append(names);if(read()?.state?.phase!=='over'&&read())form.append(note('replace'));form.append(start);
  form.addEventListener('submit',e=>{e.preventDefault();audio.select();const roster=[...names.querySelectorAll('input')].map(el=>clearName(el.value));m={key,id:matchId(),names:roster,state:D.create(key,roster.length,rand,{size:localBoard})};resetSelection();store(m);show('play');});
  const preferred=preferRoom?.();const bt=btn(GameI18n.t('btTitle'),()=>openRoom(key),preferred?'cta':'secondary');bt.id='groupBluetooth';if(preferred){const local=make('details','group-local');local.append(make('summary','',RoomUI.copy('local')),form);content.append(bt,local);}else content.append(form,bt);if(openOnline){const on=btn(OnlineUI.text('title'),()=>openOnline(key));on.id='groupOnline';content.append(on);}content.append(navigation());
 }
 function scoreboard(s){const wrap=make('div','group-score');
  m.names.forEach((raw,i)=>{const who=make('bdi','',name(raw,i)),e=make('div','group-seat s'+i+(s.phase!=='over'&&s.turn===i&&!s.out?.[i]?' active':''));
   const val=s.out?.[i]?T('out'):s.key==='box'&&s.phase!=='over'&&(s.played<i||(s.played===i&&s.phase!=='report'))?'·':N(s.scores[i]);e.append(make('span','group-seat-num',N(i+1)),who,make('strong','',val));wrap.append(e);});return wrap;}
 function dieFace(x){return ['⚀','⚁','⚂','⚃','⚄','⚅'][x-1];}
 function diceFace(xs){const div=make('div','group-dice');div.setAttribute('dir','ltr');for(const x of xs){const d=make('span','group-die',dieFace(x));d.setAttribute('role','img');d.setAttribute('aria-label',N(x));div.append(d);}return div;}
 function control(label,type,val,cls='cta'){const b=btn(T(label),()=>act(type,typeof val==='function'?val():val),cls);b.dataset.act=type;return b;}
 function split(...buttons){const row=make('div','group-controls');row.append(...buttons);return row;}
 function gameBody(s,body){const turn=s.turn,who=i=>B(name(m.names[i],i));
  switch(s.key){
  case 'boxes':{
   const board=make('div','group-boxes');board.dir='ltr';board.setAttribute('role','group');board.setAttribute('aria-label',T('boxes'));
   const n=D.boardSize(s.size);board.style.setProperty('--boxes-grid',`repeat(${n}, var(--box-dot) minmax(0, 1fr)) var(--box-dot)`);board.dataset.size=n;
   for(let r=0;r<2*n+1;r++)for(let c=0;c<2*n+1;c++){
    if(r%2===0&&c%2===0)board.append(make('span','dot'));
    else if(r%2&&c%2){const owner=s.cells[(r>>1)*n+(c>>1)],e=make('span',owner<0?'box-cell':'box-cell owned s'+owner,owner<0?'':N(owner+1));board.append(e);}
    else {
     const h=r%2===0,i=h?D.horizontal(r>>1,c>>1,n):D.vertical(r>>1,c>>1,n),filled=s.edges[i];
     const owner=s.edgeOwners?.[i],known=filled&&Number.isInteger(owner)&&owner>=0&&owner<s.scores.length;
     const e=btn('',()=>act('edge',i),`edge ${h?'h':'v'}${filled?' filled':''}${known?' owned s'+owner:''}`);
     e.disabled=filled;e.dataset.edge=i;if(i===lastEdge)e.classList.add('just-drawn');
     e.setAttribute('aria-label',T(known?'lineOwner':'line',known?{n:N(i+1),p:who(owner)}:{n:N(i+1)}));board.append(e);
    }}
   body.append(board);lastEdge=-1;break;}
  case 'sos':{
   const pick=make('div','group-controls');for(const ch of ['S','O']){const e=btn(ch,()=>{letter=ch;render();content.querySelector('[data-letter='+ch+']').focus();},'secondary');e.dataset.letter=ch;e.setAttribute('aria-pressed',String(ch===letter));pick.append(e);}
   const board=make('div','group-sos');board.dir='ltr';s.cells.forEach((ch,i)=>{const b=btn(ch,()=>act('cell',[i,letter]),'mini');b.disabled=!!ch;b.dataset.cell=i;b.setAttribute('aria-label',T('cell',{n:N(i+1)})+(ch?' '+ch:''));board.append(b);});body.append(pick,board);break;}
  case 'nim':
   s.heaps.forEach((n,i)=>{const row=make('div','group-heap');row.append(make('b','',T('row',{n:N(i+1)})));
    const pieces=make('span','sticks','╽'.repeat(n)||'·');pieces.setAttribute('aria-label',N(n));row.append(pieces);
    if(n>0){const c=buttonList(n,1,()=>{});c.setAttribute('aria-label',T('row',{n:N(i+1)})+' '+T('take'));const b=control('take','take',()=>[i,+c.value],'secondary');b.dataset.heap=i;row.append(c,b);}body.append(row);});break;
  case 'pig':{
   body.append(p(T('pot',{n:N(s.pot)}),'group-keyline'));if(s.dice.length)body.append(diceFace(s.dice));
   if(s.phase==='bust')body.append(note('bust'),control('next','continue'));else{const bank=control('bank','bank',null,'secondary');bank.disabled=!s.pot;body.append(split(control('roll','roll'),bank));}break;}
  case 'box':{
   if(s.dice.length)body.append(diceFace(s.dice));
   if(s.phase==='ready'){body.append(control('roll','roll'));break;}
   if(s.phase==='report'){body.append(note('boxReport',{n:N(s.scores[turn])}),control('next','continue'));break;}
   body.append(p(T('diceTotal',{n:N(s.roll)})+' · '+T('selected',{n:N(D.openSum(marks))}),'group-keyline'));
   const tiles=make('div','group-tiles');for(let i=0;i<9;i++){const bit=1<<i;const b=btn(N(i+1),()=>{marks^=bit;render();content.querySelector('[data-tile="'+i+'"]').focus();},'mini');b.dataset.tile=i;b.disabled=!(s.mask&bit);b.setAttribute('aria-pressed',String(!!(marks&bit)));tiles.append(b);}
   const close=control('close','close',()=>marks);close.disabled=D.openSum(marks)!==s.roll;body.append(tiles,close);break;}
  case 'bluff':{
   if(s.bid)body.append(p(T('lastBid',{n:N(s.bid[0]),f:N(s.bid[1])}),'group-keyline'));
   if(s.phase==='private'){if(!remote)body.append(note('pass',{p:who(turn)}),note('secret'));body.append(control('revealDice','reveal'));break;}
   if(s.phase==='report'){body.append(note('bluffReport',{n:N(s.report.seen),f:N(s.bid[1]),p:who(s.report.loser)}),control('next','continue'));break;}
   const qty=buttonList(s.scores.reduce((a,b)=>a+b),s.bid?(s.bid[1]===6?s.bid[0]+1:s.bid[0]):1,sync),face=buttonList(6,s.bid?(s.bid[1]%6)+1:1,sync);
   const bid=control(s.bid?'bid':'firstBid','bid',()=>[+qty.value,+face.value]);function sync(){bid.disabled=!qty.value||!!s.bid&&+qty.value*6+ +face.value<=s.bid[0]*6+s.bid[1];}
   sync();body.append(diceFace(s.dice[turn]),split(section(T('bidCount'),qty),section(T('bidFace'),face)),s.bid?split(bid,control('challenge','call',null,'secondary')):bid);break;}
  case 'hilo':{
   const cards=make('div','group-cards');cards.dir='ltr';if(s.phase==='report')cards.append(make('span','past',card(s.previous)),make('span','', '›'));
   cards.append(make('strong','group-playingcard',card(s.card)));body.append(cards);
   if(s.phase==='report')body.append(note(s.good?'good':s.previous===s.card?'equal':'missed'),control('next','continue'));
   else body.append(split(control('higher','higher'),control('lower','lower',null,'secondary')));break;}
  case 'categories':{
   body.append(p(GroupText.topic(s.topic),'group-prompt'));
   if(s.phase==='ready')body.append(control('startTurn','start'));
   else if(s.phase==='timed'){withClock(body,s);body.append(control('said','spoken'));}
   else if(s.timedOut){body.append(note('expired'),control('next','no'));}
   else{const input=make('input');input.maxLength=36;input.dir='auto';input.autocomplete='off';input.id='groupWord';input.enterKeyHint='done';
    input.addEventListener('input',()=>{if(error){error='';const e=content.querySelector('.group-error');if(e)e.textContent='';}});
    const err=p(error,'group-error');err.setAttribute('role','status');body.append(section(T('word'),input),err,split(control('accept','yes',()=>input.value),control('reject','no',null,'secondary')));}
   if(s.used.length){const used=p('', 'group-used');used.append(make('strong','',T('used')+': '));for(const [i,[,word]] of s.used.entries()){if(i)used.append(T('sep'));used.append(make('bdi','',word));}body.append(used);}break;}
  case 'potato':{
   if(s.phase==='caught')body.append(p(T('caught',{p:who(s.busted)}),'group-keyline'));
   body.append(remote?p(RoomUI.copy('current')+who(turn)):note('holder',{p:who(turn)}));
   if(s.phase==='timed'){let next=turn;do{next=(next+1)%m.names.length;}while(s.out[next]);body.append(p('◉','group-potato'));if(!remote)body.append(p(T('give',{p:who(next)}),'group-keyline'));body.append(control('gotIt','pass'));}
   else body.append(control('startTurn','start'));break;}
  case 'charades':
   if(s.phase==='ready'){if(!remote)body.append(note('pass',{p:who(turn)}),note('secret'));body.append(control('revealWord','start'));}
   else if(s.phase==='timed'){body.append(p(GroupText.prompt(s.word),'group-prompt'));withClock(body,s);body.append(control('guessed','guess'));}
   else body.append(note(s.solved?'solved':'expired'),control('next','continue'));break;
  }
 }
 function withClock(body,s){clock=make('p','group-clock',T('seconds',{n:N(Math.max(0,Math.ceil((s.until-Date.now())/1000)))}));body.append(clock);}
 function renderPlay(){const s=m.state,play=make('div','group-body');content.append(heading(T(key),art(key)));
  if(s.phase==='over'){
   const pNames=s.winners.map(i=>B(name(m.names[i],i))).join(T('sep'));
   content.append(p(T(s.winners.length===1?'winner':'shared',{p:pNames}),'group-win'),scoreboard(s));
   if(key==='box')content.append(note('scoreLow'));
   const replay=(!remote||remote.seat===0)?btn(T('rematch'),()=>remote?replayRoom():openSetup(key,m.names),'cta'):null;
   if(replay){replay.id='groupRematch';replay.disabled=!!remote&&!remote.live;}
   content.append(note('stored'),...(replay?[replay]:[p(RoomUI.copy('hostReplay'))]),navigation());return;
  }
  const turn=make('p','group-turn s'+s.turn);
  const active=make('bdi','',name(m.names[s.turn],s.turn));
  const [before,after]=T('turn',{p:'{name}'}).split('{name}');
  turn.id='groupTurn';turn.tabIndex=-1;turn.setAttribute('role','status');turn.setAttribute('aria-atomic','true');
  turn.append(before,active,after);content.append(turn,scoreboard(s));
  if(remote&&!remote.live){play.append(p(RoomUI.copy('pause')));}
  else if(remote&&!remote.canAct){
   if(s.key==='charades'&&s.phase==='timed'){play.append(p(RoomUI.copy('mime')));withClock(play,s);}
   else if(s.key==='potato'){if(s.phase==='caught')play.append(note('caught',{p:GroupText.b(name(m.names[s.busted],s.busted))}));play.append(p(RoomUI.copy('current')+GroupText.b(name(m.names[s.turn],s.turn))));}
   else if(['boxes','sos','nim','pig','box','hilo'].includes(s.key)||s.key==='bluff'&&s.phase==='report'){
    gameBody(s,play);play.querySelectorAll('button,select,input').forEach(el=>el.disabled=true);
   }
   else if(s.key==='categories'){play.append(p(GroupText.topic(s.topic),'group-prompt'));if(s.phase==='timed')withClock(play,s);else if(s.phase==='judge'&&s.timedOut)play.append(note('expired'));}
   play.append(p(RoomUI.copy('noturn')));
  } else gameBody(s,play);
  if(remote&&remote.live&&s.key==='potato'&&s.phase==='timed'&&remote.canAct)play.append(p(RoomUI.copy('virtual')));
  content.append(play,navigation());
  if(s.phase==='timed'){poll=setInterval(()=>{if(!remote&&Date.now()>=s.until){act('tick');return;}if(clock)clock.textContent=T('seconds',{n:N(Math.max(0,Math.ceil((s.until-Date.now())/1000)))});},125);}
 }
 function render(direct=false){clearInterval(poll);poll=0;clock=null;const previousWord=content.querySelector('#groupWord')?.value;content.replaceChildren();if(display==='setup')renderSetup();else renderPlay();
  if(error&&previousWord&&content.querySelector('#groupWord')){content.querySelector('#groupWord').value=previousWord;focus(content.querySelector('#groupWord'));}else if(direct)focus(content.querySelector(direct==='turn'?'#groupTurn':'#groupTitle'));}
 document.addEventListener('visibilitychange',()=>{if(remote||!document.hidden||panel.hidden||display!=='play')return;const state=D.suspend(m.state);if(state!==m.state){m={...m,state};store(m);render();}});
 function showRemote(x,ctx){
  if(x===undefined){if(ctx?.ignored==='yes'&&remote){error=T('duplicate');render();}return;}
  if(!x){if(remote){remote=null;hide();exit();}return;}
  const first=!remote||m?.id!==x.id, old=m?.state;remote=ctx;key=x.key;
  m={...x,state:{...x.state,until:x.state.phase==='timed'?Date.now()+(x.state.remaining||0):0}};
  if(first||old.turn!==m.state.turn||old.phase!==m.state.phase)resetSelection();
  if(first){source=document.getElementById('group-'+key);show('play');}
  else render(old.turn!==m.state.turn?'turn':old.phase!==m.state.phase&&m.state.phase==='over'?'heading':false);
 }
 refresh();return Object.freeze({refresh,hide:stop,back,isPlaying,showRemote,get connected(){return !!remote;},get key(){return key;}});
}
root.GroupUI=Object.freeze({create,title,name});
})(typeof window==='undefined'?globalThis:window);
