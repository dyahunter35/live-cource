(function(root){'use strict';
function createMatch(rules,options){
 let opponent=null,limit=null;
 if(typeof options==='function')opponent=options;
 else if(options&&typeof options==='object'){
  opponent=options.opponent||null;
  if(Number.isInteger(options.limit)&&options.limit>0)limit=options.limit;
 }
 const solo=opponent!==null;
 const callNext=()=>typeof opponent==='function'?opponent():opponent.next();
 const observe=move=>{if(opponent&&typeof opponent.observe==='function')opponent.observe(move);};
 let phase='first', first=null, second=null, winner=null, round=1, one=0, two=0;
 const initial=options&&typeof options==='object'?options.initial:null;
 if(initial){
  const r=Number(initial.round),a=Number(initial.one),b=Number(initial.two);
  if(Number.isInteger(r)&&r>0)round=r;
  if(Number.isInteger(a)&&a>=0)one=a;
  if(Number.isInteger(b)&&b>=0)two=b;
  if(limit===null&&Number.isInteger(initial.limit)&&initial.limit>0)limit=initial.limit;
 }
 function isOver(){return limit!==null&&round>=limit;}
 function snapshot(){const visible=phase==='reveal'||phase==='result'||phase==='over';return Object.freeze({phase,round,one,two,solo,limit,first:visible?first:null,second:visible?second:null,winner:visible?winner:null});}
 function resolve(){winner=rules.settle(first,second);phase='reveal';}
 return Object.freeze({snapshot,
  pick(move){if(!rules.valid(move))return false;
   if(phase==='first'){first=move;if(solo){second=callNext();resolve();}else phase='handoff';return true;}
   if(phase==='second'){second=move;resolve();return true;}
   return false;},
  ready(){if(phase!=='handoff')return false;phase='second';return true;},
  finish(){if(phase!=='reveal')return false;
   if(winner===1)one++;if(winner===2)two++;
   // The opponent may learn the player's move only once the round is complete.
   if(solo)observe(first);
   phase=isOver()?'over':'result';return true;},
  next(){if(phase!=='result')return false;first=second=winner=null;round++;phase='first';return true;}});
}
root.RpsUseCases=Object.freeze({createMatch});
})(typeof window==='undefined'?globalThis:window);
