(function(root){'use strict';
const beats=Object.freeze({rock:'scissors',scissors:'paper',paper:'rock'});
function valid(move){return Object.prototype.hasOwnProperty.call(beats,move);}
function settle(first,second){if(!valid(first)||!valid(second))throw new RangeError('Invalid move');return first===second?0:beats[first]===second?1:2;}
root.RpsDomain=Object.freeze({valid,settle});
})(typeof window==='undefined'?globalThis:window);
