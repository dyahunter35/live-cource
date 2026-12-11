(function(root){'use strict';
const W=[];
for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
 const x=c+3*dx,y=r+3*dy;if(x>=0&&x<7&&y>=0&&y<6)W.push([0,1,2,3].map(i=>(r+dy*i)*7+c+dx*i));
}
function createOpponent(options={}){
 const rnd=options.random||Math.random,D=root.C4Domain,d=options.difficulty||'medium';
 const other=p=>3-p;
 const moves=b=>D.orderedCols().filter(c=>D.validCol(b,c));
 const wins=(b,c,p)=>{const r=D.drop(b,c,p),win=!!D.line(b,p);if(r>=0)b[r*7+c]=0;return win;};
 function choose(board,me){
  const b=board.slice(),them=other(me),open=moves(b);if(!open.length)return -1;
  const sample=a=>a[Math.floor(rnd()*a.length)];
  if(d==='easy'&&rnd()<.72)return sample(open);
  for(const c of open)if(wins(b,c,me))return c;
  if(d==='easy')return sample(open);
  if(d==='medium'){
   const blocks=open.filter(c=>wins(b,c,them));if(blocks.length)return sample(blocks);
   const safe=open.filter(c=>{const r=D.drop(b,c,me);const ok=!moves(b).some(o=>wins(b,o,them));b[r*7+c]=0;return ok;});
   const pool=safe.length?safe:open;
   const weighted=pool.flatMap(c=>Array(4-Math.abs(3-c)).fill(c));return sample(weighted);
  }
  // Bounded search. Center-first order and alpha/beta keep the UI responsive.
  function evalBoard(){let score=0;
   for(let r=0;r<6;r++){const p=b[r*7+3];if(p)score+=p===me?5:-5;}
   const weights=[0,1,10,60];
   for(const a of W){let own=0,opp=0;for(const i of a){own+=b[i]===me;opp+=b[i]===them;}
    if(!opp)score+=weights[own]||0;else if(!own)score-=weights[opp]||0;}
   return score;
  }
  function search(p,depth,alpha,beta){
   const possible=moves(b);if(!possible.length)return 0;if(!depth)return evalBoard();
   let best=p===me?-Infinity:Infinity;
   for(const c of possible){const r=D.drop(b,c,p),v=D.line(b,p)?(p===me?1:-1)*(100000+depth):search(other(p),depth-1,alpha,beta);b[r*7+c]=0;
    if(p===me){best=Math.max(best,v);alpha=Math.max(alpha,v);}else{best=Math.min(best,v);beta=Math.min(beta,v);}
    if(beta<=alpha)break;}
   return best;
  }
  let best=-Infinity,result=open[0];for(const c of open){const r=D.drop(b,c,me),v=search(them,4,best,Infinity);b[r*7+c]=0;if(v>best){best=v;result=c;}}
  return result;
 }
 return Object.freeze({choose});
}
root.C4Opponent=Object.freeze({createOpponent});
})(typeof window==='undefined'?globalThis:window);
