(function(root){'use strict';
const MOVES=Object.freeze(['rock','paper','scissors']);
const COUNTER=Object.freeze({rock:'paper',paper:'scissors',scissors:'rock'});
function valid(m){return m==='rock'||m==='paper'||m==='scissors';}
// Adaptive training opponent. It predicts the player's next move from the
// history of COMPLETED rounds only; the move being played right now is never
// passed to it. createMatch calls observe() only when a round is finished.
function createAdaptiveOpponent(options){
  const opts=options||{};
  const rnd=typeof opts.random==='function'?opts.random:Math.random;
  let history=[];
  if(Array.isArray(opts.history))history=opts.history.filter(valid).slice(-60);
  function predict(){
    if(history.length<2)return null;
    const score={rock:0,paper:0,scissors:0};
    // Recency-weighted frequency: players repeat favourite moves.
    for(let i=0;i<history.length;i++)score[history[i]]+=0.35*(i+1)/history.length;
    // First-order pattern: what the player usually plays after their last move.
    const last=history[history.length-1];
    for(let i=0;i<history.length-1;i++)if(history[i]===last)score[history[i+1]]+=1;
    let best=null,bestScore=-Infinity,tie=false;
    for(const m of MOVES){
      if(score[m]>bestScore){best=m;bestScore=score[m];tie=false;}
      else if(score[m]===bestScore)tie=true;
    }
    return tie?null:best;
  }
  function next(){
    const expected=predict();
    // No confident read yet, or a small exploration factor so the opponent
    // never becomes a fixed pattern itself.
    if(expected===null||rnd()<0.12)return MOVES[Math.floor(rnd()*3)];
    return COUNTER[expected];
  }
  function observe(move){if(!valid(move))return;history.push(move);if(history.length>60)history.shift();}
  function dump(){return history.slice();}
  return Object.freeze({next,observe,dump});
}
root.RpsOpponent=Object.freeze({createAdaptiveOpponent});
})(typeof window==='undefined'?globalThis:window);
