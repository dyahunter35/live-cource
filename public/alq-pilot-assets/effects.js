(function(root){'use strict';
const REVEAL_MS=2350, IMPACT=1.22;
function render3d(host){
 const T=root.THREE;let r;try{r=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});}catch(e){return fallback(host);}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.5,3.5,3,-3,.1,40);
 camera.position.set(0,4.1,10);camera.lookAt(0,.55,0);r.setPixelRatio(Math.min(devicePixelRatio,1.55));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.38;r.setClearColor(0,0);host.appendChild(r.domElement);host.dataset.render='3d';
 const light=(C,N,x,y,z)=>{const l=new T.DirectionalLight(C,N);l.position.set(x,y,z);scene.add(l);};scene.add(new T.HemisphereLight(0xcce3ff,0x876753,1.48));light(0xffdc99,2.35,-3,7,4);light(0xadf0fa,1.8,4,0,-2);light(0xffcc90,1.5,-5,1,-4);
 const mat=(color,roughness=.62,metalness=.05,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more});
 const mesh=(g,m,parent,x=0,y=0,z=0)=>{const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;};
 const texture=(type)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),image=ctx.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const offset=(y*128+x)*4;const n=Math.sin(x*78.23+y*9.17)*45381.35;const grain=n-Math.floor(n);const vein=Math.sin(x*.11+Math.sin(y*.07)*3)+Math.sin(y*.27+x*.05)*.45;const value=(type==='stone'?148+vein*25:218+vein*4)+(grain-.5)*(type==='stone'?54:27);image.data.set([value,value,value,255],offset);}ctx.putImageData(image,0,0);const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping;return t;};
 const stones=texture('stone'),fiber=texture('paper');
 const steel=mat(0xb7c3ca,.28,.55),steelEdge=mat(0xe1e9e8,.19,.35),brass=mat(0x92633e,.37,.45),hilite=mat(0xc09b6e,.29,.39),dark=mat(0x554331,.35,.38),pale=mat(0xeed6a3,.81,0,{side:T.DoubleSide,bumpMap:fiber,bumpScale:.025});
 const c=new T.Color();const g=new T.IcosahedronGeometry(1.01,3);const pos=g.attributes.position;const cols=[];
 for(let j=0;j<pos.count;j++){const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);const wave=Math.sin(x*4.5+y*3)*Math.cos(z*4)+.24*Math.sin(x*11+z*12)*Math.sin(y*8);const h=1+.14*wave;pos.setXYZ(j,h*x*.92,Math.max(-.60,h*y*.75),h*z*.78);c.setHSL(.085+.035*wave,.13,.365+.105*wave);cols.push(c.r,c.g,c.b);}
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();const rockMat=mat(0xa1a8b1,.92,.04,{vertexColors:true,flatShading:true,bumpMap:stones,bumpScale:.065});
 function rock(model){mesh(g,rockMat,model);}
 function scissors(model){
  const arm=()=>{const o=new T.Group();model.add(o);const shape=new T.Shape();shape.moveTo(-.57,.16);shape.lineTo(.41,.13);shape.quadraticCurveTo(1.28,.087,1.56,.007);shape.quadraticCurveTo(1.54,-.11,1.41,-.132);shape.lineTo(-.54,-.132);shape.quadraticCurveTo(-.7,-.07,-.57,.16);const geo=new T.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:true,bevelSize:.035,bevelThickness:.027,bevelSegments:2,steps:1});mesh(geo,steel,o);const bevel=new T.Shape();bevel.moveTo(.09,-.117);bevel.lineTo(1.47,-.069);bevel.lineTo(1.36,-.012);bevel.lineTo(.10,-.036);bevel.closePath();mesh(new T.ShapeGeometry(bevel),steelEdge,o,0,0,.122);const loop=mesh(new T.TorusGeometry(.31,.075,9,35),brass,o,-.86,.025,.04);loop.scale.x=1.25;const thin=mesh(new T.TorusGeometry(.31,.026,7,35),hilite,o,-.86,.025,.102);thin.scale.x=1.25;return o;};
  const a=arm(),b=arm();a.position.z=.09;b.position.z=-.07;b.rotation.order='ZYX';b.rotation.x=Math.PI;
  const screw=mesh(new T.CylinderGeometry(.135,.135,.25,20),dark,model,0,0,.14);screw.rotation.x=Math.PI/2;
  const cap=mesh(new T.CylinderGeometry(.088,.088,.035,20),hilite,model,0,0,.277);cap.rotation.x=Math.PI/2;
  const notch=mesh(new T.BoxGeometry(.092,.018,.012),dark,model,0,0,.299);notch.rotation.z=.4;
  return (angle,broken=0)=>{
   a.rotation.z=angle;b.rotation.z=-angle;
   if(broken>0){const e=broken;
    a.position.set(.95*e,.55*e-1.35*e*e,.09+.6*e);a.rotation.x=-2.4*e;
    b.position.set(-.95*e,.45*e-1.2*e*e,-.07-.6*e);b.rotation.x=Math.PI+2.7*e;
    screw.position.set(.1*e,-1.5*e*e,.14);screw.rotation.z=3.1*e;
    cap.position.set(-.08*e,-1.75*e*e,.277);cap.rotation.z=4.2*e;
    notch.position.set(0,-1.9*e*e,.299);
   }else{
    a.position.set(0,0,.09);a.rotation.x=0;
    b.position.set(0,0,-.07);b.rotation.x=Math.PI;
    screw.position.set(0,0,.14);screw.rotation.z=0;
    cap.position.set(0,0,.277);cap.rotation.z=0;
    notch.position.set(0,0,.299);
   }
  };
 }
 function paper(model){
  const halves=[];for(const sign of [-1,1]){const geo=new T.PlaneGeometry(.83,1.83,10,16), attr=geo.attributes.position;const original=Float32Array.from(attr.array);const leaf=mesh(geo,pale,model);halves.push({sign,geo,attr,original,leaf});}
  return (bend,split,t)=>{for(const {sign,geo,attr,original,leaf} of halves){const drop=split*split;leaf.position.set(sign*.61*split,-drop*(sign<0?.75:1.12),sign*.19*split);leaf.rotation.set(sign*drop*.72,sign*drop*.40,sign*split*.88);for(let i=0;i<attr.count;i++){const x=original[3*i]+sign*.415,y=original[3*i+1],flutter=.042*Math.sin(y*4+t*10+x*6)*(1-bend)+split*.068*Math.sin(y*2+t*12);const angle=x*3.35,yAngle=y*.87;attr.setXYZ(i,lerp(x,.75*Math.sin(angle),bend),lerp(y,.73*Math.sin(yAngle),bend),lerp(flutter+.06*x*x,.74*Math.cos(angle)*Math.cos(yAngle),bend));}attr.needsUpdate=true;geo.computeVertexNormals();}};
 }
 function base(x,z,color){const group=new T.Group();group.position.set(x,-.62,z);scene.add(group);const stone=mat(0x6c493a,.89,.08),rim=mat(0x896144,.64,.24),plate=mat(0x203a44,.51,.22),glow=new T.MeshBasicMaterial({color});
   mesh(new T.CylinderGeometry(1.04,1.12,.15,32),stone,group);mesh(new T.CylinderGeometry(.91,.99,.25,32),rim,group,0,.17);mesh(new T.CylinderGeometry(.86,.87,.071,32),plate,group,0,.327);let ring=mesh(new T.TorusGeometry(.79,.029,9,40),glow,group,0,.365);ring.rotation.x=Math.PI/2;ring=mesh(new T.TorusGeometry(.64,.012,6,40),glow,group,0,.363);ring.rotation.x=Math.PI/2;
   for(let i=0;i<12;i++){const a=i/12*2*Math.PI;const jewel=mesh(new T.BoxGeometry(.096,.096,.03),glow,group,.931*Math.cos(a),.175,.931*Math.sin(a));jewel.rotation.y=Math.PI/2-a;jewel.rotation.z=Math.PI/4;}
   const p=new T.PointLight(color,9,4,2);p.position.set(0,.75,.1);group.add(p);return p;
 }
 const p1=base(1.67,.17,0x62edd1),p2=base(-1.67,-.17,0xffb955);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const ctx=shadowCanvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,3,32,32,32);fade.addColorStop(0,'rgba(12,8,6,.9)');fade.addColorStop(.54,'rgba(12,8,6,.46)');fade.addColorStop(1,'rgba(12,8,6,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);const shadowTex=new T.CanvasTexture(shadowCanvas);
 const slots=[];for(let i=0;i<2;i++){const group=new T.Group();scene.add(group);const shadow=mesh(new T.PlaneGeometry(2.2,1.3),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),scene,0,-.22,0);shadow.rotation.x=-Math.PI/2;slots.push({group,shadow,model:null,kind:null,arms:null,sheet:null});}
 function equip(slot,kind){if(slot.kind===kind)return;if(slot.model){slot.model.traverse(obj=>{if(obj.geometry&&obj.geometry!==g)obj.geometry.dispose();if(obj.material&&[steel,steelEdge,brass,hilite,dark,pale,rockMat].indexOf(obj.material)===-1)obj.material.dispose();});slot.group.remove(slot.model);}slot.kind=kind;slot.model=new T.Group();slot.group.add(slot.model);slot.arms=slot.sheet=null;if(kind==='rock')rock(slot.model);if(kind==='paper')slot.sheet=paper(slot.model);if(kind==='scissors')slot.arms=scissors(slot.model);slot.model.scale.setScalar(kind==='scissors'?.91:.92);}
 const rays=34;const trailGeo=new T.BufferGeometry();const xyz=new Float32Array(rays*6),trailColors=new Float32Array(rays*6);const pa=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage);trailGeo.setAttribute('position',pa);trailGeo.setAttribute('color',new T.BufferAttribute(trailColors,3));const sparks=new T.LineSegments(trailGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));sparks.frustumCulled=false;scene.add(sparks);
 const vectors=[];for(let i=0;i<rays;i++){const a=i*2.39996;const z=.3+.75*Math.sin(i*1.74);vectors.push([Math.cos(a)*(1.8+(i%7)*.18),Math.sin(a)*(1.38+(i%8)*.19),z]);c.set(i%3===0?0x72ffe8:i%3===1?0xffbb63:0xffedb8);const offset=i*6;trailColors.set([c.r,c.g,c.b,c.r*.5,c.g*.5,c.b*.5],offset);}
 let start=-1,hit=null,winner=0,mutedDraw=false;
 const clip=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clip(v);return v*v*(3-2*v);},lerp=(a,b,t)=>a+(b-a)*t;
 const reduced=root.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function partial(){const b=host.getBoundingClientRect(),w=Math.max(1,b.width),h=Math.max(1,b.height);camera.left=-3.46;camera.right=3.46;camera.top=3.46*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();r.setSize(w,h,false);}
 root.addEventListener('resize',partial);if(root.ResizeObserver)new ResizeObserver(partial).observe(host);partial();
 function show(){start=-1;hit=null;for(const s of slots){s.group.visible=s.shadow.visible=false;}p1.intensity=p2.intensity=7;}
 function play(first,second,win,onHit){equip(slots[0],first);equip(slots[1],second);for(const s of slots){s.group.visible=s.shadow.visible=true;}winner=win;hit=onHit;start=performance.now();}
 function tick(now){requestAnimationFrame(tick);if(document.hidden||mutedDraw||host.style.visibility==='hidden'||host.closest('.menu-open'))return;const t=start<0?-1:(now-start)/1000;
  if(t>=0){
   const post=t-IMPACT,fromStart=ease(t/.50),wind=ease((t-.44)/.38)*(1-ease((t-.87)/.34)),charge=ease((t-.76)/.46),back=ease(post/.72),settle=ease((post-.22)/.74);
   const wrap=slots.some(s=>s.kind==='paper')&&slots.some(s=>s.kind==='rock');
   const cut=slots.some(s=>s.kind==='paper')&&slots.some(s=>s.kind==='scissors');
   const clang=slots.some(s=>s.kind==='rock')&&slots.some(s=>s.kind==='scissors');
   const tied=winner===0;
   for(let i=0;i<2;i++){
    const s=slots[i],side=i===0?1:-1,lose=!tied&&winner!==i+1,kind=s.kind;
    const push=kind==='scissors'?1.27:kind==='rock'?.75:.81;
    const bounce=post>0?Math.sin(Math.PI*clip(post/(lose?.64:.48)))*(lose?.55:.17):0;
    let x=side*(lerp(1.67,push,charge*(1-back))+.24*wind+bounce),y=lerp(-.27,.88,fromStart)+wind*.28+.20*charge*(1-back)+bounce*.32;
    let z=kind==='scissors'?.28:0, roll=side*(wind*.31-charge*.11+bounce*.91), yaw=(kind==='scissors'&&side===1?Math.PI:0)+side*(.20*wind-.19*charge),pitch=wind*.18+bounce*.27;
    if(kind==='rock'){roll+=side*(-.46*charge*(1-back)+bounce*.45);y-=lose&&wrap?.13*back:0;}
    if(kind==='scissors'&&clang&&lose){roll+=side*.77*Math.sin(Math.PI*clip(post/.78));yaw+=side*.60*bounce;}
    let bent=0,split=0;
    if(kind==='paper'){
     yaw*=.63;roll+=Math.sin(t*7)*.13*(1-settle);
     if(cut&&lose){split=ease(post/.79);x=side*lerp(lerp(1.67,.54,charge),1.16,ease(post/.7));y-=settle*.13;}
     if(wrap&&!lose){bent=ease((post+.09)/.33);const rx=-side*(lerp(1.67,.75,charge*(1-back))+.24*wind+(.55*Math.sin(Math.PI*clip(post/.64))));x=lerp(x,rx,bent);y=lerp(y,.91+.18*charge*(1-back)-.06*back,bent);z=lerp(z,.26,bent);yaw*=1-bent;roll*=1-bent;pitch*=1-bent;}
    }
    if(reduced){x=side*1.52;y=.83;z=0;roll=yaw=pitch=0;if(kind==='scissors'&&side===1)yaw=Math.PI;bent=0;}
    s.group.position.set(x,y,z);s.group.scale.setScalar(reduced?1:lerp(.64,1,fromStart));s.group.rotation.set(pitch,yaw,roll);
    if(s.arms)s.arms(reduced?.29:.29+.13*wind-.34*ease((t-1.035)/.185)*(1-ease(post/.35))+.16*bounce,!reduced&&clang&&lose?ease((post-.14)/.55):0);
    if(s.sheet)s.sheet(bent,reduced?0:split,reduced?0:t);
    s.shadow.position.set(x,-.235,z);s.shadow.material.opacity=fromStart*(.57-y*.23);s.shadow.scale.setScalar(.79+y*.23);
   }
   if(post>=0&&hit){const onHit=hit;hit=null;onHit();}
   const fire=clip(post/(clang?.63:.49)), active=!reduced&&post>=0&&fire<1;const reach=clang?2.40:cut?1.04:.71;
   if(active){for(let i=0;i<rays;i++){const [dx,dy,dz]=vectors[i],at=i*6,tip=.04+reach*fire,tail=Math.max(0,tip-(clang?.37:.11)*(1-fire));xyz.set([dx*tip,1.04+dy*tip-fire*fire*1.25,.3+dz*tip,dx*tail,1.04+dy*tail-fire*fire*1.25,.3+dz*tail],at);}pa.needsUpdate=true;}
   sparks.material.opacity=active?(clang?.92:.44)*Math.pow(1-fire,1.62):0;
   const shake=!reduced&&clang&&post>=0?.057*Math.sin(post*63)*Math.exp(-post*16):0;camera.position.x=shake;
   p1.intensity=7+(tied?0:winner===1?7:-3)*settle;p2.intensity=7+(tied?0:winner===2?7:-3)*settle;
  }else{sparks.material.opacity=0;camera.position.x=0;}
  r.render(scene,camera);
 }
 show();requestAnimationFrame(tick);r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();mutedDraw=true;});r.domElement.addEventListener('webglcontextrestored',()=>{mutedDraw=false;partial();});return {show,play};
}
function fallback(host){host.dataset.render='fallback';host.classList.add('flat');let timer;const icons={rock:'◆',paper:'▱',scissors:'✂'};const a=document.createElement('div'),b=document.createElement('div');a.className=b.className='flaticon';host.append(a,b);return {show(){clearTimeout(timer);a.textContent=b.textContent='';a.classList.remove('snap');b.classList.remove('snap');host.classList.remove('bump');},play(first,second,win,hit){clearTimeout(timer);a.textContent=icons[first];b.textContent=icons[second];a.classList.remove('snap');b.classList.remove('snap');host.classList.remove('bump');timer=setTimeout(()=>{host.classList.add('bump');const duel=[first,second],loserEl=win===1?b:a,loserKind=win===1?second:first;if(win!==0&&duel.includes('rock')&&duel.includes('scissors')&&loserKind==='scissors'){loserEl.classList.add('snap');loserEl.innerHTML='<span class="half l" aria-hidden="true">✂</span><span class="half r" aria-hidden="true">✂</span>';}hit();},IMPACT*1000);}};}
function createAudio(){let ctx=null,muted=false;const music=ArcadeMusic.create(),pools={};
 const SAMPLES={wrap:'audio/paper-crumple.mp3',cut:'audio/scissors-snip.mp3',smash:'audio/rock-smash.mp3',tierock:'audio/tie-rock.mp3',tiescissors:'audio/tie-scissors.mp3',tiepaper:'audio/tie-paper.mp3',fanfare:'audio/fanfare.mp3',disc:'audio/disc-drop.mp3',tap:'audio/arcade-tap.wav',point:'audio/arcade-point.wav',miss:'audio/arcade-miss.wav',signal:'audio/arcade-signal.wav'};
 function unlock(){if(muted)return;if(!ctx){const A=root.AudioContext||root.webkitAudioContext;if(!A)return;try{ctx=new A();}catch(e){return;}}if(ctx.state==='suspended')ctx.resume().catch(()=>{});for(const k in SAMPLES)base(k);}
 function base(key){if(pools[key])return pools[key];let el=null;try{el=new Audio(SAMPLES[key]);el.preload='auto';}catch(e){el=null;}pools[key]=el;return el;}
 function sample(key,volume){if(muted)return false;const b=base(key);if(!b)return false;try{const n=b.cloneNode();n.volume=volume;const p=n.play();if(p&&p.catch)p.catch(()=>{});return true;}catch(e){return false;}}
 function tone(type,hz,end,volume,duration,delay=0){if(muted||!ctx)return;const t=ctx.currentTime+delay+.005;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration*.82);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+duration+.01);}
 function noise(filter,hz,volume,duration){if(muted||!ctx)return;const t=ctx.currentTime+.005,len=Math.floor(ctx.sampleRate*duration);const buf=ctx.createBuffer(1,len,ctx.sampleRate),dst=buf.getChannelData(0);for(let i=0;i<len;i++)dst[i]=(Math.random()*2-1)*(1-i/len)**2;const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;bp.type=filter;bp.frequency.value=hz;bp.Q.value=.85;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);src.connect(bp);bp.connect(g);g.connect(ctx.destination);src.start(t);}
 return {unlock,setMuted(v){muted=v;if(!muted)unlock();},setMusicMuted:music.mute,startMusic:music.start,stopMusic:music.pause,pauseMusic:music.pause,resumeMusic:music.start,arcade(k){unlock();if(['tap','point','miss','signal'].includes(k)&&!sample(k,.75))tone('sine',k==='signal'?1000:600,450,.12,.16);},select(){unlock();tone('sine',511,380,.09,.08);},hit(first,second){unlock();const duel=[first,second];if(duel.includes('rock')&&duel.includes('scissors')){if(sample('smash',.95))return;tone('sine',136,45,.32,.26);tone('triangle',1540,860,.13,.34);tone('sine',2430,1410,.10,.31,.012);noise('bandpass',2580,.28,.19);}else if(duel.includes('scissors')&&duel.includes('paper')){if(sample('cut',.95))return;noise('highpass',1780,.38,.19);tone('triangle',1020,300,.09,.18);}else if(duel.includes('paper')&&duel.includes('rock')){if(sample('wrap',.95))return;noise('bandpass',810,.37,.28);tone('sine',110,55,.15,.21);}else if(first==='rock'){if(sample('tierock',.95))return;tone('sine',150,52,.30,.22);noise('bandpass',940,.30,.16);}else if(first==='scissors'){if(sample('tiescissors',.95))return;tone('triangle',1540,860,.13,.30);tone('sine',2430,1410,.09,.26,.012);noise('bandpass',2580,.22,.15);}else{if(sample('tiepaper',.95))return;noise('bandpass',810,.30,.22);tone('sine',110,55,.12,.18);}},finish(w){if(w===0){tone('triangle',390,340,.06,.28);return;}tone('sine',420,419,.075,.25);tone('sine',570,569,.08,.30,.10);tone('triangle',745,742,.07,.40,.22);},fanfare(){unlock();if(sample('fanfare',.9))return;tone('sine',420,419,.08,.25);tone('sine',570,569,.09,.30,.10);tone('triangle',745,742,.08,.40,.22);tone('sine',990,989,.08,.5,.34);},disc(){unlock();if(sample('disc',.9))return;noise('highpass',1450,.24,.09);tone('triangle',880,620,.07,.07);}};
}
root.ArenaEffects={render3d,createAudio,revealMs:REVEAL_MS};
})(window);
