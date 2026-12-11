(function(root){'use strict';
const entries=Object.freeze({rps:Object.freeze({title:'حجر ورقة مقص',
 // Returns {match, opponent}; opponent is null for pass-and-play.
 // options: {limit, initial, opponentHistory}; training also accepts
 // options.opponent to inject a custom adapter (used by tests).
 newMatch:(mode,options)=>{
  const opts=options||{};
  const common={limit:Number.isInteger(opts.limit)?opts.limit:null,initial:opts.initial||null};
  if(mode==='pass')return Object.freeze({match:RpsUseCases.createMatch(RpsDomain,common),opponent:null});
  if(mode==='training'){
   const opponent=opts.opponent||RpsOpponent.createAdaptiveOpponent({history:Array.isArray(opts.opponentHistory)?opts.opponentHistory:[]});
   return Object.freeze({match:RpsUseCases.createMatch(RpsDomain,{...common,opponent}),opponent});
  }
  throw new RangeError('Unknown mode');}}),
 c4:Object.freeze({title:'الأربعة تربح',
 // Same shape as rps; options.initial.moves replays a saved board.
 newMatch:(mode,options)=>{
  const opts=options||{};
  const common={limit:Number.isInteger(opts.limit)?opts.limit:null,initial:opts.initial||null};
  if(mode==='pass')return Object.freeze({match:C4UseCases.createMatch(C4Domain,common),opponent:null});
  if(mode==='training'){
   const opponent=opts.opponent||C4Opponent.createOpponent({difficulty:opts.difficulty});
   return Object.freeze({match:C4UseCases.createMatch(C4Domain,{...common,opponent}),opponent});
  }
  throw new RangeError('Unknown mode');}}),
 ...Object.fromEntries(['xo','memory','race'].map(key=>[key,Object.freeze({newMatch:(mode,options)=>({match:ArcadeRules.create(key,mode,options),opponent:null})})]))});
root.GameCatalog=entries;
})(typeof window==='undefined'?globalThis:window);
