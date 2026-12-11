(function(){'use strict';
const id=x=>document.getElementById(x),stage=id('stage'),game=id('game');
const content=[document.querySelector('header'),document.querySelector('footer')];
const seats=[...document.querySelectorAll('.score .side')];
function showTopTurn(n){seats.forEach((seat,i)=>{const on=n===i+1;seat.classList.toggle('turn',on);seat.querySelector('.seat-turn').hidden=!on;});}
const ctl=document.querySelector('.ctl');game.append(ctl);
const model=ArenaEffects.render3d(stage), audio=ArenaEffects.createAudio(),cards=[...document.querySelectorAll('[data-pick]')];
const score1=id('you'),score2=id('them'),headline=id('headline'),hint=id('hint'),tag=id('tag'),status=id('status'),handoff=id('handoff'),ready=id('ready'),again=id('again'),home=id('home'),menu=id('menu'),toggle=id('audio'),musicToggle=id('music'),passMode=id('passMode'),trainMode=id('trainMode'),flash=id('flash');
const resultsBtn=id('resultsBtn'),modeView=id('modeView'),settings=id('settings'),arcadeStage=id('arcadeStage');
const arcadeKeys=['xo','memory','race'], boardKeys=['c4','xo'];
const t=GameI18n.t,digits=GameI18n.digits;
const art=key=>'art/'+key+'.svg';
const gameKeyOf=key=>Object.prototype.hasOwnProperty.call(GameCatalog,key)?key:'rps';
const chooseFocus=()=>gameKey==='rps'?cards[0]:gameKey==='c4'?c4board.querySelector('.col:not(:disabled)'):arcadeStage.querySelector('button:not(:disabled)');
const setup=id('setup'), field1=id('player1'),field2=id('player2'),actions=id('actions'),roundScore=id('roundScore');
const matchEnd=id('matchEnd'),endRibbon=id('endRibbon'),endHeadline=id('endHeadline'),rematch=id('rematch'),endMenu=id('endMenu'),endResults=id('endResults'),endStanding=id('endStanding'),resume=id('resume'),resumeInfo=id('resumeInfo'),lastResult=id('lastResult');
const resultsView=id('results'),resultsList=id('resultsList'),resultsEmpty=id('resultsEmpty'),pairBox=id('pairBox'),resultsBack=id('resultsBack');
const c4stage=id('c4stage'),c4board=id('c4board'),c4ctl=id('c4ctl'),undoBtn=id('undo'),stageName=id('stageName');
const piece=key=>t(key+'Def');
const clean=(raw,placeholder)=>raw.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()||placeholder;
function named(el,name,before='',after=''){const bdi=document.createElement('bdi');bdi.textContent=name;el.textContent=before;el.append(bdi,document.createTextNode(after));}
function buzz(pattern){try{if(navigator.vibrate)navigator.vibrate(pattern);}catch(e){}}
let gameKey='rps',match=null,opponent=null,mode='pass',labels=[],timer=0,aiTimer=0,muted=false,musicMuted=false,limit=5,recorded=false;
let groups=null,bt=null,roomUI=null,onlineUI=null,onlineGroup=false, shownSession=null, shownStep=0;
const linked=()=>mode==='bluetooth';
const btAllows=p=>!linked()||(bt.state.online&&!bt.state.pending&&bt.state.role===p);
let lastFallKey='', difficulty='easy', selectedGame='rps', arcadeTimer=0, openFocus=null, defaultLabels=[];
// Saved names, match standing, results and learned opponent history live only on this phone.
const SAVE_KEY='alqannas.save.v1';
function loadSave(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const s=JSON.parse(raw);return s&&typeof s==='object'?s:null;}catch(e){return null;}}
function saveAll(s){try{localStorage.setItem(SAVE_KEY,JSON.stringify(s));}catch(e){}}
function store(patch){const s={...(loadSave()||{}),...patch};saveAll(s);}
const results=ResultsStore.createStore(loadSave,saveAll);
function livePatch(s){return {game:gameKey,mode,limit,difficulty,names:{one:field1.value,two:field2.value},live:s?{round:s.round,one:s.one,two:s.two,moves:gameKey==='c4'?s.moves:null,phase:s.phase, ...(arcadeKeys.includes(gameKey)?{arcade:match.saved()}:{})}:null,over:!!(s&&s.phase==='over'),...(gameKey==='rps'&&opponent?{trainingHistory:opponent.dump()}:{})};}
function persistLive(){if(linked())return;const s=match?match.snapshot():null;if(!s||s.phase!=='over')store(livePatch(s));}
const localeDate=()=>GameI18n.locale==='en'?'en':'ar';
function modalFocus(to){if(to)to.focus({preventScroll:true});}
function when(ts){if(ts===null)return t('previous');const d=new Date(ts),now=new Date();const day=x=>Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/86400000;
 if(day(d)===day(now))return t('today');if(day(d)===day(now)-1)return t('yesterday');
 try{return d.toLocaleDateString(localeDate(),{day:'numeric',month:'short'});}catch(e){return d.getDate()+'/'+(d.getMonth()+1);}}
function gameName(key){return Object.prototype.hasOwnProperty.call(GroupRules.catalog,key)?GroupUI.title(key):t(gameKeyOf(key));}
// ---- menu ----
function scoreText(one,two){return '\u2066'+digits(one)+' - '+digits(two)+'\u2069';}
function viewName(last,slot){const k=last.defaults&&last.defaults[slot];return k?t(k):last.names[slot===0?'one':'two'];}
function refreshMenu(){const s=loadSave();const canResume=!!(s&&s.live&&(typeof s.over==='boolean'));
 resume.hidden=!canResume;resume.querySelector('.mode-tx b').textContent=t(s&&s.over?'viewResult':'resume');
 if(canResume){const g=gameKeyOf(s.game),unit=g==='memory'?'pairs':boardKeys.includes(g)?'board':'round';
  const n=g==='memory'?s.live.one+s.live.two:s.live.round;
  resumeInfo.textContent=gameName(g)+' · '+(s.over?t('completed'):t(unit,{n:digits(n)})+(s.limit?t('of',{n:digits(s.limit)}):''))+' · '+scoreText(s.live.one,s.live.two);}
 const last=results.list()[0]||(s&&s.last);
 lastResult.hidden=!last;
 if(last)lastResult.textContent=t('last')+' · '+gameName(last.game||'rps')+': '+(last.mode==='group'?groupOutcome(last):viewName(last,0)+' '+scoreText(last.one,last.two)+' '+viewName(last,1));
 groups?.refresh();
}
function bluetoothPreferred(){return !!(roomUI?.state.ready.length||bt?.state.online);}
function arrangeModes(){const b=id('btMode'),preferred=bluetoothPreferred(),local=id('standardLocal'),label=id('standardLocalLabel');
 local.hidden=!preferred;b.classList.toggle('cta',preferred);b.classList.toggle('secondary',!preferred);
 if(preferred){label.textContent=RoomUI.copy('localModes');if(passMode.parentElement!==local){local.before(b);local.append(passMode,trainMode);}}else if(passMode.parentElement===local){local.after(passMode,trainMode);trainMode.after(b);}
}
function chooseMode(nextGame){openFocus=document.activeElement;selectedGame=nextGame;menu.hidden=true;setup.hidden=true;modeView.hidden=false;
 id('modeArt').src=art(nextGame);id('modeTitle').textContent=gameName(nextGame);id('modeDesc').textContent=t(nextGame+'Desc');
 trainMode.hidden=!['c4','xo','rps'].includes(nextGame);arrangeModes();modalFocus(id('modeTitle'));}
const difficultyTip=id('difficultyTip');
function selectLevel(value){difficulty=ArcadeRules.level(value);for(const r of document.querySelectorAll('input[name="difficulty"]'))r.checked=r.value===difficulty;difficultyTip.textContent=t(difficulty+'Tip');}
function setupMatch(nextGame,nextMode){gameKey=nextGame;mode=nextMode;menu.hidden=true;resultsView.hidden=true;modeView.hidden=true;setup.hidden=false;matchEnd.hidden=true;
 id('player2Field').hidden=mode!=='pass';
 const boards=boardKeys.includes(gameKey), fixed=gameKey==='memory'||gameKey==='race';
 id('setupMode').textContent=gameName(gameKey)+' · '+t(mode==='pass'?'twoLocal':'training');
 id('setupTitle').textContent=t(mode==='pass'?'names':'soloName');
 id('setupBlurb').textContent=t(mode==='pass'?'nameHelp':'soloHelp');
 id('roundsLegend').textContent=t(boards?'boards':'rounds');id('roundsField').hidden=fixed;
 const [ra,rb]=document.querySelectorAll('input[name="rounds"]');
 ra.value=boards?'3':'5';rb.value=boards?'5':'10';ra.checked=true;
 id('roundsA').textContent=t(boards?'countBoards':'countRounds',{n:digits(ra.value)});id('roundsB').textContent=t(boards?'countBoards':'countRounds',{n:digits(rb.value)});
 id('difficulty').hidden=difficultyTip.hidden=mode!=='training'||!boards;
 const s=loadSave();selectLevel(s&&s.levels&&s.levels[gameKey]);
 id('memLevelRow').hidden=gameKey!=='memory';id('memLevel').value=MemoryDeck.difficulty(s?.levels?.memory);
 field1.setAttribute('enterkeyhint',mode==='pass'?'next':'go');
 if(s&&s.names){if(!field1.value&&s.names.one)field1.value=s.names.one;if(mode==='pass'&&!field2.value&&s.names.two)field2.value=s.names.two;}
 modalFocus(id('setupTitle'));}
function readLimit(){if(gameKey==='memory')return MemoryDeck.levels[MemoryDeck.difficulty(difficulty)];if(gameKey==='race')return 5;
 const picked=document.querySelector('input[name="rounds"]:checked');const v=picked?Number(picked.value):5;return v===10||v===5||v===3?v:5;}
function startMatch(initial,fixedLimit){clearTimeout(timer);clearTimeout(aiTimer);clearTimeout(arcadeTimer);matchEnd.hidden=true;if(gameKey==='memory'&&!initial)difficulty=MemoryDeck.difficulty(id('memLevel').value);limit=fixedLimit||readLimit();recorded=false;
 const raw=[clean(field1.value,''),mode==='pass'?clean(field2.value,''):''];defaultLabels=[raw[0]?null:mode==='pass'?'one':'you',raw[1]?null:mode==='pass'?'two':'computer'];
 labels=raw.map((name,i)=>name||t(defaultLabels[i]));
 const saved=loadSave();
 const built=GameCatalog[gameKey].newMatch(mode,{limit,initial:initial||null,difficulty,opponentHistory:saved&&saved.trainingHistory});
 match=built.match;opponent=built.opponent;if(gameKey==='memory'){const m=match.snapshot();limit=m.limit;difficulty=m.memLevel;}
 audio.unlock();audio.startMusic();model.show();lastFallKey='';
 setup.hidden=true;menu.hidden=true;modeView.hidden=true;resultsView.hidden=true;game.classList.remove('menu-open');
 persistLive();draw();if(matchEnd.hidden)modalFocus(chooseFocus());}
function playMode(){if(gameKey==='memory'||mode==='training'&&boardKeys.includes(gameKey)){const s=loadSave()||{};store({levels:{...(s.levels||{}),[gameKey]:gameKey==='memory'?id('memLevel').value:difficulty}});}startMatch(null);}
function resumeSaved(){const s=loadSave();if(!s||!s.live)return;
 gameKey=gameKeyOf(s.game);mode=s.mode==='training'?'training':'pass';limit=gameKey==='memory'?(s.limit===8?8:6):gameKey==='race'?5:boardKeys.includes(gameKey)?(s.limit===5?5:3):(s.limit===10?10:5);
 difficulty=s.difficulty?ArcadeRules.level(s.difficulty):gameKey==='c4'?'medium':'easy';
 field1.value=s.names&&s.names.one||'';field2.value=s.names&&s.names.two||'';
 if(s.over&&s.last){labels=[viewName(s.last,0),viewName(s.last,1)];menu.hidden=true;showEnd(s.last);return;}
 const initial={...s.live};if(gameKey==='rps'&&initial.phase==='result')initial.round++;
 startMatch(initial,limit);}
function blocked(on){home.disabled=on;}
function showEnd(last){matchEnd.hidden=false;game.classList.add('menu-open');
 const tied=last.winner===0,display=[viewName(last,0),viewName(last,1)];
 endRibbon.textContent=t(tied?'tie':'complete');endRibbon.classList.toggle('tie',tied);
 if(tied)endHeadline.textContent=t('tied');else named(endHeadline,display[last.winner-1],t('winner'));
 id('endName1').textContent=display[0];id('endName2').textContent=display[1];
 id('endScore1').textContent=digits(last.one);id('endScore2').textContent=digits(last.two);
 const st=results.standing(last.names.one,last.names.two);
 if(st&&(st.total.mine+st.total.theirs+st.total.draws)>1){
  const lead=st.total.mine===st.total.theirs?null:st.total.mine>st.total.theirs?display[0]:display[1];
  endStanding.hidden=false;
  endStanding.textContent=t('standing')+scoreText(st.total.mine,st.total.theirs)+(st.total.draws?' · '+t('drawCount',{n:digits(st.total.draws)}):'')+' · '+(lead?t('lead')+lead:t('even'));
 }else endStanding.hidden=true;
 for(const el of content)el.setAttribute('aria-hidden','true');blocked(true);for(const b of cards){b.disabled=true;b.setAttribute('aria-pressed','false');}
 modalFocus(id('endTitle'));}
function finishMatch(s){
 if(linked()){const row=results.list().find(e=>e.matchId===shownSession);if(row&&matchEnd.hidden)showEnd(row);return;}
 const canonical={one:'اللاعب الأول',two:'اللاعب الثاني',you:'أنت',computer:'الكمبيوتر'};
 const last={winner:s.one===s.two?0:s.one>s.two?1:2,one:s.one,two:s.two,names:{one:canonical[defaultLabels[0]]||labels[0],two:canonical[defaultLabels[1]]||labels[1]},defaults:defaultLabels.slice(),game:gameKey,mode};
 if(!recorded){recorded=true;results.record(last,{...livePatch(s),last});
  if(last.winner===0)audio.finish(0);else{audio.fanfare();buzz([70,50,70]);}}
 showEnd(last);}
// ---- rock paper scissors ----
function drawRps(){if(!match)return;const s=match.snapshot(),locked=!linked()&&s.phase==='handoff',showResult=s.phase==='result';
 score1.textContent=digits(s.one);score2.textContent=digits(s.two);id('name1').textContent=labels[0];id('name2').textContent=labels[1];id('round').textContent=t('round',{n:digits(s.round)})+(s.limit?t('of',{n:digits(s.limit)}):'');
 blocked(locked||s.phase==='reveal');handoff.hidden=!locked;for(const el of content)el.setAttribute('aria-hidden',String(locked));again.hidden=!showResult;if(showResult)id('nextText').textContent=t('nextR');roundScore.hidden=!showResult;actions.hidden=showResult;status.className='status';
 for(const b of cards){b.disabled=locked||s.phase==='reveal'||showResult||(linked()&&(!bt.state.online||bt.state.played));b.setAttribute('aria-pressed',String(s.phase==='reveal'&&b.dataset.pick===s.first));}
 if(s.phase==='first'||s.phase==='second'||locked){const player=linked()?bt.state.role-1:s.phase==='second'?1:0;named(tag,labels[player],t(s.solo?'trainingP':'turn'));headline.textContent=t(linked()&&bt.state.played?'btLocked':'pick');hint.textContent=t(s.solo?'adaptive':'privatePick');model.show();if(locked){named(id('passTitle'),labels[1],t('handover'));ready.textContent=t('ready');modalFocus(ready);}return;}
 if(s.phase==='reveal'){tag.textContent=t('clash');headline.textContent=piece(s.first)+t('versus')+piece(s.second);hint.textContent=t(s.first===s.second?'same':'revealed');return;}
 if(s.phase==='over'){finishMatch(s);return;}
 status.classList.add('result');tag.textContent=t('rResult',{n:digits(s.round)});
 id('resultName1').textContent=labels[0];id('resultName2').textContent=labels[1];id('resultScore1').textContent=digits(s.one);id('resultScore2').textContent=digits(s.two);
 if(s.winner===0){headline.textContent=t('roundDraw');hint.textContent=t('noPoint');return;}
 status.classList.add(s.winner===1?'win':'loss');named(headline,labels[s.winner-1],t('won'));hint.textContent=t('winMove',{move:piece(s.winner===1?s.first:s.second)});
}
function choose(move){if(linked()){bt.user('pick',move);return;}if(!match||!match.pick(move))return;audio.select();const s=match.snapshot();draw();if(s.phase!=='reveal')return;
 model.play(s.first,s.second,s.winner,()=>{flash.classList.remove('on');void flash.offsetWidth;flash.classList.add('on');audio.hit(s.first,s.second);buzz(s.winner===0?25:45);});
 timer=setTimeout(()=>{if(match&&match.finish()){persistLive();draw();if(match.snapshot().phase!=='over')audio.finish(s.winner);}},ArenaEffects.revealMs);
}
// ---- connect four ----
const colBtns=[];
for(let c=0;c<7;c++){const b=document.createElement('button');b.type='button';b.className='col';b.setAttribute('aria-label',t('col',{n:digits(c+1)}));
 for(let r=5;r>=0;r--){const cell=document.createElement('span');cell.className='cell';const d=document.createElement('span');d.className='disc';d.hidden=true;cell.appendChild(d);b.appendChild(cell);}
 b.addEventListener('click',()=>c4play(c));c4board.appendChild(b);colBtns.push(b);}
const cellAt=(c,r)=>colBtns[c].children[5-r];
function drawC4(){if(!match)return;const s=match.snapshot();
 score1.textContent=digits(s.one);score2.textContent=digits(s.two);id('name1').textContent=labels[0];id('name2').textContent=labels[1];
 id('round').textContent=t('board',{n:digits(s.round)})+(s.limit?t('of',{n:digits(s.limit)}):'');
 const playing=s.phase==='play',aiTurn=playing&&s.solo&&s.turn===2;
 const winSet=new Set(s.winLine||[]);
 for(let c=0;c<7;c++)for(let r=0;r<6;r++){const v=s.board[r*7+c],cell=cellAt(c,r),disc=cell.firstChild;
  const i=r*7+c;
  cell.classList.toggle('p1',v===1);cell.classList.toggle('p2',v===2);
  cell.classList.toggle('win',winSet.has(i));
  cell.classList.toggle('last',!!s.last&&s.last.col===c&&s.last.row===r);
  disc.hidden=!v;
  if(v&&s.last&&s.last.col===c&&s.last.row===r){const key=s.moves.length+':'+c+':'+r;
   if(key!==lastFallKey){lastFallKey=key;const per=(c4board.clientHeight||300)/6;disc.style.setProperty('--fall','-'+Math.round((6-r)*per)+'px');}}}
 for(let c=0;c<7;c++){const full=!C4Domain.validCol(s.board,c);colBtns[c].classList.toggle('full',full);colBtns[c].disabled=!playing||full||aiTurn||!btAllows(s.turn);}
 undoBtn.disabled=linked()||!playing||aiTurn||s.moves.length<=(s.solo&&s.starter===2?1:0);
 blocked(false);status.className='status';handoff.hidden=true;for(const el of content)el.setAttribute('aria-hidden','false');
 showTopTurn(playing?s.turn:null);
 if(playing){
  named(tag,labels[s.turn-1],t(s.solo?'trainingTurn':'turn'));
  headline.textContent=t(aiTurn?'aiTurn':'chooseCol');
  hint.textContent=t(aiTurn?'thinking':'c4Hint');
  again.hidden=true;roundScore.hidden=true;return;}
 for(const b of colBtns)b.disabled=true;undoBtn.disabled=true;
 if(s.phase==='over'){finishMatch(s);return;}
 // boardOver
 status.classList.add('result');tag.textContent=t('bResult',{n:digits(s.round)});
 id('resultName1').textContent=labels[0];id('resultName2').textContent=labels[1];id('resultScore1').textContent=digits(s.one);id('resultScore2').textContent=digits(s.two);
 roundScore.hidden=false;again.hidden=false;id('nextText').textContent=t('nextB');
 const boardWinner=s.winLine?(s.last?s.last.player:0):0;
 if(boardWinner===0){headline.textContent=t('boardDraw');hint.textContent=t('full');}
 else{status.classList.add(boardWinner===1?'win':'loss');named(headline,labels[boardWinner-1],t('boardWinner'));hint.textContent=t('four');}
}
function afterC4Move(){persistLive();drawC4();
 const s=match?match.snapshot():null;
 if(s&&s.phase==='boardOver'){audio.finish(s.winLine?(s.last?s.last.player:0):0);if(s.winLine)buzz([40,40,60]);}
 maybeAi();}
function maybeAi(){if(!match||gameKey!=='c4')return;const s=match.snapshot();
 if(s.phase==='play'&&s.solo&&s.turn===2){clearTimeout(aiTimer);
  aiTimer=setTimeout(()=>{if(match&&match.aiMove()){audio.disc();buzz(20);afterC4Move();}},650);}}
function c4play(col){if(linked()){bt.user('play',col);return;}if(gameKey!=='c4'||!match||!match.play(col))return;audio.select();audio.disc();buzz(20);afterC4Move();}
// ---- shared-screen arcade ----
const faces=['◆','☾','☀','✦','ϟ','♛'], faceKeys=['gem','moon','sun','star','spark','crown'];
let stageGame=null,arcCells=[],racePanel=null;
function createArcadeStage(state){
 const identity=gameKey==='memory'?gameKey+'-'+state.limit:gameKey;
 if(stageGame===identity)return;stageGame=identity;arcadeStage.textContent='';arcCells=[];racePanel=null;
 const el=(tag,cls,parent)=>{const n=document.createElement(tag);n.className=cls;parent.appendChild(n);return n;};
 if(gameKey==='race'){
  const p=el('div','race-stage',arcadeStage);const signal=el('div','race-signal',p);signal.setAttribute('aria-hidden','true');
  const lanes=el('div','race-lanes',p);const taps=[];
  for(let i=1;i<=2;i++){
   const b=el('button','race-lane',lanes);b.type='button';b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();raceTap(i,e.timeStamp);});
   b.addEventListener('click',e=>{if(e.detail===0)raceTap(i,e.timeStamp);});taps.push(b);}
  const arm=el('button','cta',p);arm.type='button';arm.addEventListener('click',armRace);
  racePanel={signal,taps,arm};return;
 }
 const grid=el('div','arc-grid '+gameKey,arcadeStage);grid.setAttribute('role','group');
 for(let i=0;i<(gameKey==='xo'?9:state.limit*2);i++){
  const b=el('button','',grid);b.type='button';b.addEventListener('click',()=>arcadePlay(i));arcCells.push(b);}
}
function armRace(){if(linked()){bt.user('arm');return;}if(!match||!match.arm())return;audio.select();persistLive();drawArcade();modalFocus(racePanel.taps[0]);
 arcadeTimer=setTimeout(()=>{
  if(gameKey==='race'&&match&&match.signal(performance.now())){persistLive();drawArcade();audio.arcade('signal');buzz(30);}
 },1350+Math.floor(Math.random()*1850));}
function raceTap(player,at){if(linked()){if(bt.state.role===player)bt.user('tap');return;}if(gameKey!=='race'||!match||!match.tap(player,at))return;clearTimeout(arcadeTimer);
 const s=match.snapshot();audio.arcade(s.elapsed===null?'miss':'point');persistLive();drawArcade();if(s.phase==='boardOver')modalFocus(again);}
function arcadePlay(i){if(linked()){bt.user('play',i);return;}if(!match||!match.play(i))return;const s=match.snapshot();
 const captured=gameKey==='memory'&&s.found.includes(i);
 if(captured)audio.arcade('point');else if(s.phase==='mismatch')audio.arcade('miss');else audio.arcade('tap');
 persistLive();drawArcade();if(s.phase==='boardOver')modalFocus(again);
 if(s.phase==='mismatch'){clearTimeout(arcadeTimer);arcadeTimer=setTimeout(()=>{if(match&&gameKey==='memory'&&match.clearCards()){persistLive();drawArcade();modalFocus(arcadeStage.querySelector('button:not(:disabled)'));}},850);}}
function drawArcade(){if(!match)return;const s=match.snapshot(),isRace=gameKey==='race',isXO=gameKey==='xo';createArcadeStage(s);
 const key=isXO?'board':isRace?'round':'pairs',n=isXO||isRace?s.round:s.one+s.two;
 id('round').textContent=t(key,{n:digits(n)})+t('of',{n:digits(s.limit)});
 score1.textContent=digits(s.one);score2.textContent=digits(s.two);id('name1').textContent=labels[0];id('name2').textContent=labels[1];
 for(const el of content)el.setAttribute('aria-hidden','false');blocked(false);handoff.hidden=true;status.className='status';roundScore.hidden=true;
 const ai=isXO&&s.solo&&s.turn===2&&s.phase==='play';
 const next=s.phase==='boardOver';again.hidden=!next;id('nextText').textContent=t(isRace?'nextR':'nextB');
 showTopTurn(!isRace&&s.phase==='play'?s.turn:null);
 if(isRace){const {signal,taps,arm}=racePanel;const early=(next||s.phase==='over')&&s.elapsed===null;
  signal.textContent=t(early?'raceEarly':s.phase==='go'?'raceGo':s.phase==='waiting'?'raceWait':next?'rResult':'raceReady',{n:digits(s.round)});
  signal.className='race-signal '+(early?'early':s.phase);
  arm.textContent=t('raceArm');arm.hidden=s.phase!=='ready'||(linked()&&!btAllows(1));
  taps[0].parentElement.classList.toggle('bt-race',linked());
  taps.forEach((b,i)=>{b.textContent=labels[i];b.hidden=linked()&&i+1!==bt.state.role;b.disabled=!['waiting','go'].includes(s.phase)||(linked()&&(!btAllows(i+1)||bt.state.played));});
  tag.textContent=gameName(gameKey);
  if(next){named(headline,labels[s.winner-1],t('won'));hint.textContent=early?t('raceEarlyInfo'):t('raceTime',{n:digits(s.elapsed)});}
  else {headline.textContent=t(s.phase==='go'?'raceTap':s.phase==='waiting'?'raceWait':'raceReady');hint.textContent=t('raceEarlyInfo');}
 }else{
  arcadeStage.firstChild.setAttribute('aria-label',gameName(gameKey));
  arcadeStage.firstChild.classList.toggle('hard-memory',!isXO&&s.memLevel==='hard');
  arcCells.forEach((b,i)=>{
   if(isXO){const v=s.board[i];b.textContent=v===1?'×':v===2?'○':'';b.className=(v===1?'x':v===2?'o':'')+(s.winning&&s.winning.includes(i)?' winning':'');
    b.disabled=!!v||s.phase!=='play'||ai||!btAllows(s.turn);b.setAttribute('aria-label',t('square',{n:digits(i+1)})+(v===1?', X':v===2?', O':''));}
   else {const face=s.faces[i],exposed=face!==null,found=s.found.includes(i),legacy=s.theme==='legacy';
    const marker=exposed?(found?'f-':'v-')+face:'hidden';
    if(b.dataset.face!==marker||b.dataset.theme!==s.theme){b.dataset.face=marker;b.dataset.theme=s.theme;
     b.textContent=exposed?(legacy?faces[face]:''):'◇';
     if(exposed&&!legacy){const img=document.createElement('img');img.src='art/memory/'+face+(s.theme==='planets'?'.svg':'.webp');img.alt='';b.append(img);}}
    const faceLabel=exposed?(legacy?t(faceKeys[face]):MemoryDeck.label(face,GameI18n.locale)):'';
    b.className=(exposed?'face-up'+(legacy?' face-'+face:' picture'):'')+(found?' matched':'');
    b.disabled=exposed||s.phase!=='play'||!btAllows(s.turn);b.setAttribute('aria-label',t('card',{n:digits(i+1)})+' · '+(found?t('cardFound')+' · '+faceLabel:exposed?faceLabel:t('cardDown')));}
  });
  if(next){tag.textContent=t('bResult',{n:digits(s.round)});
   if(s.winner){named(headline,labels[s.winner-1],t('boardWinner'));hint.textContent=t('xoWin');status.classList.add(s.winner===1?'win':'loss');}
   else {headline.textContent=t('boardDraw');hint.textContent=t('full');}}
  else{named(tag,labels[s.turn-1],t(s.solo?'trainingTurn':'turn'));
   headline.textContent=t(isXO?(ai?'aiTurn':'xoPick'):s.phase==='mismatch'?'memMiss':s.shown.length?'memSecond':'memPick');
   hint.textContent=isXO?(ai?t('thinking'):t('xoDesc')):t(s.phase==='mismatch'?'memSwap':'memHint')+(s.theme&&s.theme!=='legacy'?' · '+t('memTheme_'+s.theme):s.theme==='legacy'?' · '+t('memLegacy'):'');}
 }
 if(s.phase==='over'){finishMatch(s);return;}
 if(ai){clearTimeout(aiTimer);aiTimer=setTimeout(()=>{if(match&&gameKey==='xo'&&match.aiMove()){audio.arcade('tap');persistLive();drawArcade();modalFocus(again.hidden?chooseFocus():again);}},430);}
}
// ---- shared draw ----
function draw(){
 const c4=gameKey==='c4', arcade=arcadeKeys.includes(gameKey);
 c4stage.hidden=!c4;arcadeStage.hidden=!arcade;stage.style.visibility=gameKey==='rps'?'':'hidden';actions.hidden=gameKey!=='rps';c4ctl.hidden=!c4;
 id('titleArt').src=art(gameKey);id('titleText').textContent=gameName(gameKey);stageName.textContent=gameName(gameKey);
 showTopTurn(null);
 if(c4){drawC4();maybeAi();}else if(arcade)drawArcade();else drawRps();
 if(linked()){c4ctl.hidden=true;again.disabled=!btAllows(1);if(!again.hidden&&!btAllows(1))id('nextText').textContent=t('btHostNext');
  if(gameKey==='race'&&match.snapshot().phase!=='over')hint.textContent=t('btRaceNote');
  if(!bt.state.online&&match.snapshot().phase!=='over'){headline.textContent=t('btPaused');hint.textContent=bt.state.via==='online'?OnlineUI.text('wait'):t('btLost');}
  rematch.hidden=bt.state.role!==1||!bt.state.online;
 }else{again.disabled=false;rematch.hidden=false;}}
// ---- results screen ----
function groupOutcome(e){const tt=GroupText.t;return tt(e.winners.length===1?'winner':'shared',{p:e.winners.map(i=>GroupText.b(GroupUI.name(e.roster[i],i))).join(tt('sep'))});}
let resultsReturn='menu';
function showResults(from){resultsReturn=from;menu.hidden=true;matchEnd.hidden=true;setup.hidden=true;resultsView.hidden=false;game.classList.add('menu-open');
 const last=results.list().find(e=>e.mode!=='group')||(loadSave()||{}).last;
 const pairNames=last?[last.names.one,last.names.two]:null;
 pairBox.hidden=true;pairBox.innerHTML='';
 if(pairNames){const st=results.standing(pairNames[0],pairNames[1]);
  if(st){pairBox.hidden=false;
   const h=document.createElement('h3'),a=document.createElement('bdi'),b=document.createElement('bdi');a.textContent=viewName(last,0);b.textContent=viewName(last,1);h.append(a,document.createTextNode(t('versus')),b);pairBox.appendChild(h);
   const lines=[[t('all'),st.total]];
   for(const g in st.games)lines.push([gameName(g),st.games[g]]);
   for(const [name,v] of lines){const row=document.createElement('div');row.className='line';
    const n=document.createElement('span');n.textContent=name;
    const val=document.createElement('b');val.textContent=scoreText(v.mine,v.theirs)+(v.draws?' · '+t('drawCount',{n:digits(v.draws)}):'');
    row.append(n,val);pairBox.appendChild(row);}}}
 resultsList.innerHTML='';
 const items=results.list();resultsEmpty.hidden=items.length>0;
 for(const e of items){const div=document.createElement('div');div.className='item';
  const row1=document.createElement('div');row1.className='row1';
  const g=document.createElement('span');g.className='gname';g.textContent=gameName(e.game);
  const w=document.createElement('span');w.className='when';w.textContent=when(e.ts);
  row1.append(g,w);
  const sc=document.createElement('div');sc.className='score-line';
  if(e.mode==='group'){const line=document.createElement('span');line.className='group-history';line.textContent=groupOutcome(e)+' · '+e.roster.map((x,i)=>GroupText.b(GroupUI.name(x,i))+' '+digits(e.scores[i])).join(GroupText.t('sep'));
   sc.append(line);div.append(row1,sc);resultsList.appendChild(div);continue;}
  const bEl=document.createElement('b');bEl.textContent=scoreText(e.one,e.two);
  const winnerName=e.winner?viewName(e,e.winner-1):null;
  const a=document.createElement('bdi'),b=document.createElement('bdi'),w2=document.createElement('bdi');a.textContent=viewName(e,0);b.textContent=viewName(e,1);w2.textContent=winnerName||'';
  sc.append(a,document.createTextNode(' '),bEl,document.createTextNode(' '),b,document.createTextNode(' · '+(winnerName?t('won'):t('tie'))),w2);
  div.append(row1,sc);resultsList.appendChild(div);}
 modalFocus(id('resultsTitle'));}
function hideResults(){resultsView.hidden=true;
 if(resultsReturn==='end'){matchEnd.hidden=false;modalFocus(id('endTitle'));return;}
 goMenu();}
// ---- navigation & events ----
function goMenu(){const was=linked();mode='pass';shownSession=null;clearTimeout(timer);clearTimeout(aiTimer);clearTimeout(arcadeTimer);match=null;opponent=null;model.show();
 handoff.hidden=true;setup.hidden=true;modeView.hidden=true;settings.hidden=true;matchEnd.hidden=true;resultsView.hidden=true;menu.hidden=false;game.classList.add('menu-open');
 c4stage.hidden=true;arcadeStage.hidden=true;stage.style.visibility='';actions.hidden=false;c4ctl.hidden=true;
 for(const el of content)el.setAttribute('aria-hidden','true');blocked(true);for(const b of cards){b.disabled=true;b.setAttribute('aria-pressed','false');}again.hidden=true;refreshMenu();menu.scrollTop=0;if(openFocus){modalFocus(openFocus.getClientRects().length?openFocus:id('game-rps'));}if(was){bt.exit();if(onlineUI?.room?.snapshot().pairActive)onlineUI.room.closePair();else if(roomUI?.state.pairActive)roomUI.closePair();}else bt?.render();}
const rulesDialog=id('rulesDialog'),backDialog=id('backDialog');
let confirmAction=null;
function showRules(key){
 if(rulesDialog.open||backDialog.open)return;
 const group=Object.prototype.hasOwnProperty.call(GroupRules.catalog,key);
 id('rulesTitle').textContent=gameName(key);
 id('rulesArt').src=group?'art/home/'+key+'.svg':art(key);
 id('rulesText').textContent=group?GroupText.t(key+'R'):t(key+'Rules');
 id('rulesTimer').hidden=!['race','potato','categories','charades'].includes(key)||(!groups?.isPlaying()&&!(match&&menu.hidden&&setup.hidden&&modeView.hidden));
 rulesDialog.showModal();id('rulesTitle').focus({preventScroll:true});rulesDialog.scrollTop=0;
}
function askBack({title,body,yes,no,label,action}){
 if(backDialog.open)return;
 id('backTitle').textContent=t(title);id('backText').textContent=body?t(body):RoomUI.copy('leave');
 id('backConfirm').textContent=t(yes);id('backCancel').textContent=t(no);
 id('backContext').textContent=label;
 confirmAction=action;backDialog.showModal();
}
function confirmLeave(action,key,overBluetooth=false){
 askBack({title:'leaveTitle',body:overBluetooth==='room'?null:overBluetooth?'leaveLinked':'leaveLocal',yes:'leaveYes',no:'leaveNo',label:gameName(key),action});
}
function leaveStandard(){confirmLeave(()=>{
 if(!match)return;
 if(!linked()&&gameKey==='rps'&&match.snapshot().phase==='reveal'&&match.finish()){persistLive();if(match.snapshot().phase==='over')finishMatch(match.snapshot());}
 if(!linked()&&gameKey==='race'&&match.resetSignal())persistLive();
 goMenu();
},gameKey,linked());}
function backToMode(){const from=openFocus;chooseMode(selectedGame);openFocus=from;}
function androidBack(){
 // One press changes only the topmost visible layer; another press on a warning cancels it.
 if(id('onlineGroupInvite').open){id('onlineGroupDecline').click();return;}
 if(id('onlineRoom').open){id('onlineClose').click();return;}
 if(id('roomInvite').open){id('roomDecline').click();return;}
 if(id('roomPanel').open){id('roomClose').click();return;}
 if(id('btInvite').open){id('btDecline').click();return;}
 if(backDialog.open){backDialog.close();return;}
 if(rulesDialog.open){rulesDialog.close();return;}
 if(id('btPanel').open){id('btClose').click();return;}
 if(!menu.hidden){askBack({title:'exitTitle',body:'exitText',yes:'exitYes',no:'exitNo',label:t('app'),action:()=>{if(onlineUI?.active()){onlineUI.close();setTimeout(()=>window.AlQannasNavigation?.finish(),350);}else if(roomUI.state.phase!=='idle'){roomUI.stop();setTimeout(()=>window.AlQannasNavigation?.finish(),350);}else window.AlQannasNavigation?.finish();}});return;}
 if(!resultsView.hidden){hideResults();return;}
 if(!id('groupView').hidden){if(groups.isPlaying())confirmLeave(groups.back,groups.key,groups.connected?'room':false);else groups.back();return;}
 if(!setup.hidden){backToMode();return;}
 if(!matchEnd.hidden||!settings.hidden||!modeView.hidden){goMenu();return;}
 if(match)leaveStandard();else goMenu();
}
id('rulesClose').addEventListener('click',()=>rulesDialog.close());
id('backCancel').addEventListener('click',()=>backDialog.close());
id('backConfirm').addEventListener('click',()=>{
 const action=confirmAction;confirmAction=null;backDialog.close();action?.();
});
id('playRules').addEventListener('click',()=>showRules(gameKey));
id('modeRules').addEventListener('click',()=>showRules(selectedGame));
id('setupRules').addEventListener('click',()=>showRules(gameKey));
function applyLocale(locale){GameI18n.set(locale);GameI18n.apply();refreshMenu();
 for(let c=0;c<colBtns.length;c++)colBtns[c].setAttribute('aria-label',t('col',{n:digits(c+1)}));
 for(const b of document.querySelectorAll('input[name="locale"]'))b.checked=b.value===GameI18n.locale;
 toggle.setAttribute('aria-label',t(muted?'soundOn':'soundOff'));
 musicToggle.setAttribute('aria-label',t(musicMuted?'musicOn':'musicOff'));
 bt?.render();roomUI?.render();onlineUI?.render();
}
for(const b of cards)b.addEventListener('click',()=>choose(b.dataset.pick));
ready.addEventListener('click',()=>{if(match&&match.ready()){audio.select();draw();modalFocus(cards[0]);}});
again.addEventListener('click',()=>{if(linked()){bt.user('next');return;}if(!match)return;audio.select();
 if(arcadeKeys.includes(gameKey)){if(match.next()){persistLive();draw();modalFocus(chooseFocus());}return;}
 if(gameKey==='c4'){if(match.next()){persistLive();draw();modalFocus(colBtns[3]);}return;}
 if(match.next()){persistLive();draw();modalFocus(cards[0]);}});
undoBtn.addEventListener('click',()=>{if(match&&match.undo()){audio.select();persistLive();drawC4();maybeAi();}});
rematch.addEventListener('click',()=>{audio.select();if(linked()){bt.rematch(gameKey);return;}startMatch(null,limit);});
endMenu.addEventListener('click',()=>{audio.select();goMenu();});
endResults.addEventListener('click',()=>{audio.select();showResults('end');});
resultsBtn.addEventListener('click',()=>{audio.select();showResults('menu');});
resultsBack.addEventListener('click',()=>{audio.select();hideResults();});
resume.addEventListener('click',()=>{audio.select();resumeSaved();});
for(const btn of document.querySelectorAll('[data-game]'))btn.addEventListener('click',()=>{audio.select();chooseMode(btn.dataset.game);});
passMode.addEventListener('click',()=>setupMatch(selectedGame,'pass'));
trainMode.addEventListener('click',()=>setupMatch(selectedGame,'training'));
id('modeBack').addEventListener('click',goMenu);
home.addEventListener('click',()=>{if(match)leaveStandard();else goMenu();});id('back').addEventListener('click',backToMode);
id('settingsBtn').addEventListener('click',()=>{openFocus=id('settingsBtn');menu.hidden=true;settings.hidden=false;modalFocus(id('settingsTitle'));});
id('settingsBack').addEventListener('click',goMenu);
for(const el of document.querySelectorAll('input[name="locale"]'))el.addEventListener('change',()=>{if(el.checked){applyLocale(el.value);store({locale:GameI18n.locale});}});
for(const el of document.querySelectorAll('input[name="difficulty"]'))el.addEventListener('change',()=>{if(el.checked)selectLevel(el.value);});
id('namesForm').addEventListener('submit',e=>{e.preventDefault();playMode();});
field1.addEventListener('keydown',e=>{if(e.key==='Enter'&&mode==='pass'&&!e.isComposing){e.preventDefault();field2.focus();}});
toggle.addEventListener('click',()=>{muted=!muted;audio.setMuted(muted);toggle.setAttribute('aria-pressed',String(muted));toggle.setAttribute('aria-label',t(muted?'soundOn':'soundOff'));store({muted});if(!muted)audio.select();});
musicToggle.addEventListener('click',()=>{musicMuted=!musicMuted;audio.setMusicMuted(musicMuted);musicToggle.setAttribute('aria-pressed',String(musicMuted));musicToggle.setAttribute('aria-label',t(musicMuted?'musicOn':'musicOff'));store({musicMuted});if(!musicMuted)audio.startMusic();});
// Android permits playback for the bundled page; browser previews may need a gesture.
document.addEventListener('click',()=>{audio.unlock();if(!document.hidden)audio.startMusic();},{capture:true});
let resumeAfterHidden=false;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(!linked()&&match&&gameKey==='race'&&match.resetSignal()){clearTimeout(arcadeTimer);persistLive();drawArcade();}resumeAfterHidden=!!(audio.pauseMusic&&audio.pauseMusic());}
 else if(resumeAfterHidden){resumeAfterHidden=false;audio.resumeMusic();}});
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;if(document.querySelector('dialog[open]'))return;const active=!matchEnd.hidden?matchEnd:!resultsView.hidden?resultsView:!menu.hidden?menu:!setup.hidden?setup:!modeView.hidden?modeView:!settings.hidden?settings:!handoff.hidden?handoff:!id('groupView').hidden?id('groupView'):null;if(!active)return;const items=[...ctl.querySelectorAll('button'),...active.querySelectorAll('button,input,select,summary')].filter(x=>!x.disabled&&x.getClientRects().length);const first=items[0],last=items[items.length-1];if((!active.contains(document.activeElement)&&!ctl.contains(document.activeElement))||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();modalFocus(e.shiftKey?last:first);}});
{const s=loadSave();if(s&&s.last&&!s.results){results.record({...s.last,game:s.last.game||'rps',mode:'',ts:null});}
 if(s&&s.names){if(s.names.one)field1.value=s.names.one;if(s.names.two)field2.value=s.names.two;}
 if(s){if(s.muted){muted=true;audio.setMuted(true);toggle.setAttribute('aria-pressed','true');toggle.setAttribute('aria-label',t('soundOn'));}
 if(s.musicMuted){musicMuted=true;audio.setMusicMuted(true);musicToggle.setAttribute('aria-pressed','true');musicToggle.setAttribute('aria-label',t('musicOn'));}}}
function recordBluetooth(session){
 const s=session.m.snapshot(), defaults=[session.n[0]?null:'one',session.n[1]?null:'two'];
 results.record({matchId:session.id,game:session.g,mode:bt.state.via==='online'?'online':'bluetooth',names:{one:session.n[0]||'اللاعب الأول',two:session.n[1]||'اللاعب الثاني'},one:s.one,two:s.two,winner:s.one===s.two?0:s.one>s.two?1:2,defaults});
}
function paintBluetooth(state){
 const session=state.session;
 if(!session){if(linked())goMenu();return;}
 const first=shownSession!==session.id;
 if(first){
  if(backDialog.open)backDialog.close();
  if(rulesDialog.open)rulesDialog.close();
  roomUI?.hide();onlineUI?.hide();groups?.hide();
  clearTimeout(timer);clearTimeout(aiTimer);clearTimeout(arcadeTimer);
  shownSession=session.id;shownStep=0;mode='bluetooth';opponent=null;lastFallKey='';gameKey=session.g;
  for(const el of [setup,settings,menu,modeView,resultsView,matchEnd,handoff])el.hidden=true;
  game.classList.remove('menu-open');model.show();audio.unlock();audio.startMusic();
 }
 if(!first&&session.log.length===shownStep+1){const e=session.log[shownStep],type=e[0];
  if(type==='g'){audio.arcade('signal');buzz(30);}else if(type==='w')audio.arcade(e[2]===null?'miss':'point');
  else if(type==='p'){if(session.g==='c4')audio.disc();else audio.arcade('tap');}
  else if(type==='r'){model.play(e[1],e[2],RpsDomain.settle(e[1],e[2]),()=>audio.hit(e[1],e[2]));}
 }
 shownStep=session.log.length;match=session.m;labels=session.n.map((n,i)=>n||t(i===0?'one':'two'));
 if(!first&&!resultsView.hidden)return;
 draw();if(first&&matchEnd.hidden)modalFocus(chooseFocus()||home);
}
groups=GroupUI.create({read:()=>loadSave()?.group||null,store:group=>store({group}),record:group=>results.recordGroup({matchId:group.id,game:group.key,roster:group.names,scores:group.state.scores,winners:group.state.winners},{group}),exit:goMenu,leave:confirmLeave,showRules,audio,focus:modalFocus,openRoom:k=>onlineUI?.active()?onlineUI.show(k):roomUI.show(k),openOnline:k=>onlineUI.show(k),sendRoom:(a,v)=>onlineGroup?onlineUI.room.move(a,v):roomUI.move(a,v),leaveRoom:()=>onlineGroup?onlineUI.room.end():roomUI.end(),replayRoom:()=>onlineGroup?onlineUI.room.replay():roomUI.replay(),preferRoom:bluetoothPreferred});
bt=LinkUI.create({paint:paintBluetooth,finish:recordBluetooth,name:()=>ArenaLink.clean(field1.value),current:()=>!modeView.hidden?selectedGame:gameKey,memoryLevel:()=>loadSave()?.levels?.memory,sendPair:s=>onlineUI?.room?.snapshot().pairActive?onlineUI.room.pairSend(s):roomUI.sendPair(s),closePair:()=>onlineUI?.room?.snapshot().pairActive?onlineUI.room.closePair():roomUI.closePair(),onlineRoom:()=>onlineUI.show(),isRoom:()=>roomUI?.state.phase!=='idle'&&!!roomUI,saveMemoryLevel:v=>{const s=loadSave()||{};store({levels:{...(s.levels||{}),memory:v}});}});
function paintGroup(m,ctx,viaOnline){
 if(m===null&&onlineGroup!==viaOnline)return;
 if(m)onlineGroup=viaOnline;
 if(m&&!groups.connected){
  if(linked())bt.exit();clearTimeout(timer);clearTimeout(aiTimer);clearTimeout(arcadeTimer);
  mode='pass';match=null;opponent=null;for(const el of [setup,settings,menu,modeView,resultsView,matchEnd,handoff])el.hidden=true;
  if(backDialog.open)backDialog.close();if(rulesDialog.open)rulesDialog.close();game.classList.add('menu-open');
 }
 groups.showRemote(m,ctx?{...ctx,online:viaOnline}:ctx);
}
const saveGroup=m=>results.recordGroup({matchId:m.id,game:m.key,roster:m.names,scores:m.state.scores,winners:m.state.winners});
roomUI=RoomUI.create({paint:(m,ctx)=>paintGroup(m,ctx,false),finish:saveGroup,name:()=>ArenaLink.clean(field1.value),onChange:()=>{bt.render();if(!modeView.hidden)arrangeModes();},pair:(e,p,a)=>{if(e==='choose')bt.open(a);else bt.roomEvent(e,p,a);}});
onlineUI=OnlineUI.create({adapter:OnlineWire.supabaseAdapter(window.AlQannasOnlineConfig)||window.AlQannasLocalTestAdapter,available:()=>roomUI.state.phase==='idle'&&(!bt.state.online||bt.state.via==='online'),paint:(m,ctx)=>paintGroup(m,ctx,true),finish:saveGroup,name:()=>ArenaLink.clean(field1.value),pair:(e,p,a)=>{if(e==='choose')bt.open(a);else bt.roomEvent(e,p,a,'online');}});
id('onlineMode').onclick=()=>onlineUI.show(selectedGame);
const nativeRoom=typeof window.AlQannasLink?.hostRoom==='function';
function useRoom(e,key){if(onlineUI.active()){e.stopImmediatePropagation();onlineUI.show(key);return;}if(nativeRoom&&(roomUI.state.phase!=='idle'||!bt.state.online)){e.stopImmediatePropagation();roomUI.show(key);}}
id('btMode').addEventListener('click',e=>useRoom(e,selectedGame),true);
id('btLink').addEventListener('click',e=>useRoom(e,''),true);
const oldDispatch=window.AlQannasLinkEvents.dispatch;
window.AlQannasLinkEvents.dispatch=(event,data)=>{if(event==='room')roomUI.event(data);else{oldDispatch(event,data);roomUI.render();if(!modeView.hidden)arrangeModes();}};
applyLocale((loadSave()||{}).locale);
goMenu();
window.AlQannasBack=androidBack;
window.AlQannasNavigation?.ready();
audio.startMusic();
})();
