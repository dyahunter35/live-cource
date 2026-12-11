(function(root){'use strict';
const themes=Object.freeze({animals:Object.freeze(['elephant','lion','zebra','giraffe','rhino','buffalo','antelope','camel','fox','wolf','cat','leopard','cheetah','tiger','rabbit','bear']),objects:Object.freeze(['cup','lamp','chair','clock','book','key','umbrella','shoe','jug','bottle','kettle','watering','mug','vase','lantern','thermos']),planets:Object.freeze(['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'])});
const names={elephant:['فيل','Elephant'],lion:['أسد','Lion'],zebra:['حمار وحشي','Zebra'],giraffe:['زرافة','Giraffe'],rhino:['وحيد القرن','Rhino'],buffalo:['جاموس','Buffalo'],antelope:['ظبي','Antelope'],camel:['جمل','Camel'],fox:['ثعلب','Fox'],wolf:['ذئب','Wolf'],cat:['قطة','Cat'],leopard:['نمر مرقّط','Leopard'],cheetah:['فهد','Cheetah'],tiger:['ببر','Tiger'],rabbit:['أرنب','Rabbit'],bear:['دب','Bear'],cup:['كباية','Cup','كوب'],lamp:['لمبة','Lamp','مصباح'],chair:['كرسي','Chair'],clock:['ساعة','Clock'],book:['كتاب','Book'],key:['مفتاح','Key'],umbrella:['مظلة','Umbrella'],shoe:['جزمة','Shoe','حذاء'],jug:['إبريق','Pitcher'],bottle:['قزازة','Bottle','زجاجة'],kettle:['غلاية','Kettle'],watering:['سقاية','Watering can','مرشّ ماء'],mug:['كوب بعروة','Mug'],vase:['مزهرية','Vase'],lantern:['فانوس','Lantern'],thermos:['ترمس','Thermos', 'حافظة حرارية'],mercury:['عطارد','Mercury'],venus:['الزهرة','Venus'],earth:['الأرض','Earth'],mars:['المريخ','Mars'],jupiter:['المشتري','Jupiter'],saturn:['زحل','Saturn'],uranus:['أورانوس','Uranus'],neptune:['نبتون','Neptune']};
const levels=Object.freeze({easy:6,hard:8});
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const difficulty=k=>k==='hard'?'hard':'easy';
const validLevel=k=>has(levels,k);
const label=(id,locale)=>{const m=names[id];return locale==='en'?m[1]:locale==='ar'&&m[2]?m[2]:m[0];};
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function generate(k,r=Math.random){const level=difficulty(k),keys=Object.keys(themes),theme=keys[Math.floor(r()*keys.length)],all=themes[theme];
 const pool=theme==='planets'?all:level==='hard'?all.slice(8):all.slice(0,8);
 const pics=shuffle(pool.slice(),r).slice(0,levels[level]);return {theme,level,cards:shuffle([...pics,...pics],r)};}
function valid(x){if(!x||!has(themes,x.theme)||!validLevel(x.level)||!Array.isArray(x.cards)||x.cards.length!==levels[x.level]*2)return false;
 return x.cards.every(id=>themes[x.theme].includes(id)&&x.cards.filter(j=>j===id).length===2);}
function legacy(x){return Array.isArray(x)&&x.length===12&&[0,1,2,3,4,5].every(id=>x.filter(j=>j===id).length===2);}
root.MemoryDeck=Object.freeze({themes,generate,valid,legacy,levels,difficulty,validLevel,label});
})(typeof window==='undefined'?globalThis:window);
