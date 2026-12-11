(function(root){'use strict';
const COLS=7,ROWS=6;
function idx(col,row){return row*COLS+col;}
function createBoard(){return new Array(COLS*ROWS).fill(0);}
function validCol(board,col){return Number.isInteger(col)&&col>=0&&col<COLS&&board[idx(col,ROWS-1)]===0;}
function height(board,col){let n=0;for(let r=0;r<ROWS;r++)if(board[idx(col,r)]!==0)n++;return n;}
// Drops the player's disc in a column. Returns the landing row, or -1.
function drop(board,col,player){
 if(!validCol(board,col)||(player!==1&&player!==2))return -1;
 for(let r=0;r<ROWS;r++){const i=idx(col,r);if(board[i]===0){board[i]=player;return r;}}
 return -1;
}
// Removes the top disc of a column (undo). Returns the freed row, or -1.
function lift(board,col){
 if(!Number.isInteger(col)||col<0||col>=COLS)return -1;
 for(let r=ROWS-1;r>=0;r--){const i=idx(col,r);if(board[i]!==0){board[i]=0;return r;}}
 return -1;
}
function full(board){for(let c=0;c<COLS;c++)if(board[idx(c,ROWS-1)]===0)return false;return true;}
// Indices of a winning line of four for the player, or null.
function line(board,player){
 if(player!==1&&player!==2)return null;
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
  if(board[idx(c,r)]!==player)continue;
  for(const [dc,dr] of [[1,0],[0,1],[1,1],[1,-1]]){
   const cells=[[c,r]];
   for(let k=1;k<4;k++){const cc=c+dc*k,rr=r+dr*k;if(cc<0||cc>=COLS||rr<0||rr>=ROWS){cells.length=0;break;}if(board[idx(cc,rr)]!==player){cells.length=0;break;}cells.push([cc,rr]);}
   if(cells.length===4)return cells.map(([cc,rr])=>idx(cc,rr));
  }
 }
 return null;
}
// 1 or 2 for a win, 0 for a full-board draw, -1 while play continues.
function state(board){if(line(board,1))return 1;if(line(board,2))return 2;return full(board)?0:-1;}
// Columns that do not lose on the spot ordering helper for UIs/AI: center first.
function orderedCols(){return [3,2,4,1,5,0,6];}
root.C4Domain=Object.freeze({COLS,ROWS,idx,createBoard,validCol,height,drop,lift,full,line,state,orderedCols});
})(typeof window==='undefined'?globalThis:window);
