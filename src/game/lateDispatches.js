// Levels 11+ register here by 1-based dispatch number.
// Append another pack to PACKS. Do not renumber earlier entries or insert ahead of them:
// job index is level - 1 while these stay after the original ten dispatches.
import * as interstateJackknife from './interstateJackknife.js';
import * as snowbankBus from './snowbankBus.js';
import * as garageHangOff from './garageHangOff.js';

const PACKS=[interstateJackknife,snowbankBus,garageHangOff];
const byLevel=new Map(PACKS.map(pack=>[pack.LEVEL,pack]));
export const lateJobs=()=>[...byLevel.entries()].sort((a,b)=>a[0]-b[0]).map(([,pack])=>pack.job);
export const lateByLevel=level=>byLevel.get(level)??null;
export const lateByIndex=index=>lateByLevel(index+1);
// The shared completion call does not receive this state. The frame binds it first.
let bound=null;
export const bindLate=state=>{bound=state;};
export const boundLate=()=>bound;
export function cableUpward(tip,eye,tension){
 if(!tip||!eye||!(tension>0))return 0;
 const dx=tip.x-eye.x,dy=tip.y-eye.y,dz=tip.z-eye.z,len=Math.hypot(dx,dy,dz)||1;
 return tension*Math.max(0,dy/len);
}
