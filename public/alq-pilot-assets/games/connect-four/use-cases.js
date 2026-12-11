(function(root){'use strict';
// A Connect Four match: a series of boards up to a limit, pass-and-play or
// against a computer opponent. Player 1 and 2 alternate who starts each
// board; a drawn board leaves the score unchanged.
function createMatch(rules,options){
 let opponent=null,limit=null;
 if(options&&typeof options==='object'){
  opponent=options.opponent||null;
  if(Number.isInteger(options.limit)&&options.limit>0)limit=options.limit;
 }
 const solo=opponent!==null;
 let board=rules.createBoard(),turn=1,starter=1,round=1,one=0,two=0;
 let phase='play',winLine=null,last=null;const moves=[];
 const initial=options&&typeof options==='object'?options.initial:null;
 if(initial){
  const r=Number(initial.round),a=Number(initial.one),b=Number(initial.two);
  if(Number.isInteger(r)&&r>0)round=r;
  if(Number.isInteger(a)&&a>=0)one=a;
  if(Number.isInteger(b)&&b>=0)two=b;
  if(limit===null&&Number.isInteger(initial.limit)&&initial.limit>0)limit=initial.limit;
  starter=round%2===1?1:2;turn=starter;
  if(Array.isArray(initial.moves))for(const c of initial.moves){
   const row=rules.drop(board,c,turn);
   if(row<0)break;
   moves.push(c);last={col:c,row,player:turn};
   // Restored scores already count a finished board; only rebuild state.
   const w=rules.line(board,turn);
   if(w){phase='boardOver';winLine=w;break;}
   else if(rules.full(board)){phase='boardOver';winLine=null;break;}
   else turn=turn===1?2:1;
  }
  if(phase==='boardOver'&&limit!==null&&round>=limit)phase='over';
 }
 function isOver(){return limit!==null&&round>=limit;}
 function snapshot(){return Object.freeze({phase,round,one,two,solo,limit,turn,starter,board:board.slice(),winLine:winLine?winLine.slice():null,last:last?{...last}:null,moves:moves.slice()});}
 function settle(player){
  const w=rules.line(board,player);
  if(w){winLine=w;phase='boardOver';if(player===1)one++;else two++;if(isOver())phase='over';return true;}
  if(rules.full(board)){winLine=null;phase='boardOver';if(isOver())phase='over';return true;}
  return false;
 }
 function place(col){
  if(phase!=='play')return false;
  const row=rules.drop(board,col,turn);
  if(row<0)return false;
  moves.push(col);last={col,row,player:turn};
  if(!settle(turn))turn=turn===1?2:1;
  return true;
 }
 return Object.freeze({snapshot,
  // Human move. In solo mode the computer's turn is refused here.
  play(col){
   if(phase!=='play')return false;
   if(solo&&turn===2)return false;
   return place(col);
  },
  // Computer move; only valid in solo mode on the computer's turn.
  aiMove(){
   if(phase!=='play'||!solo||turn!==2)return false;
   return place(opponent.choose(board.slice(),2));
  },
  // Takes back the last move. In solo mode it takes back the computer's
  // reply too, returning to the player's previous decision. Only while the
  // board is still in play.
  undo(){
   if(phase!=='play'||moves.length<=(solo&&starter===2?1:0))return false;
   rules.lift(board,moves.pop());
   if(solo&&turn===1){rules.lift(board,moves.pop());}
   turn=solo?1:(turn===1?2:1);
   // Recompute the last-move marker from the remaining moves.
   last=null;
   if(moves.length){
    const replay=rules.createBoard();let t=starter;
    for(const c of moves){const row=rules.drop(replay,c,t);last={col:c,row,player:t};t=t===1?2:1;}
   }
   winLine=null;return true;
  },
  next(){
   if(phase!=='boardOver')return false;
   round++;starter=starter===1?2:1;turn=starter;
   board=rules.createBoard();moves.length=0;winLine=null;last=null;phase='play';return true;
  }});
}
root.C4UseCases=Object.freeze({createMatch});
})(typeof window==='undefined'?globalThis:window);
