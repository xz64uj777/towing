// Registry for the extra dispatches (Night Repo Grab, Flooded Underpass, Low Bridge Box Truck,
// Trench Excavator). The game only needs to know these few entry points; each level's own
// scene, rules and readout live in its own level*.js file.
import {modelRollHull} from './rollContact.js';
import {nightRepoLevel} from './levelNightRepo.js';
import {floodedUnderpassLevel,floodProgress} from './levelFloodedUnderpass.js';
import {lowBridgeLevel} from './levelLowBridge.js';
import {trenchExcavatorLevel} from './levelTrenchExcavator.js';

export const EXTRA_LEVELS=Object.freeze([nightRepoLevel,floodedUnderpassLevel,lowBridgeLevel,trenchExcavatorLevel]);
let base=-1,active=-1;

// Appends the extra dispatches to the game's job list (once) and remembers where they landed,
// so the levels keep working whatever number of dispatches come before them.
export function registerExtraLevels(jobs){
 if(base>=0)return;
 base=jobs.length;
 for(const level of EXTRA_LEVELS)jobs.push(level.job);
}
export const extraLevelAt=index=>base>=0&&index>=base&&index<base+EXTRA_LEVELS.length?EXTRA_LEVELS[index-base]:null;
export const extraSiteConfig=index=>extraLevelAt(index)?.site??null;
export function createExtraSite(T,scene,index){
 // Picking a different dispatch starts the multi-car level from its first car again.
 if(active!==index){active=index;floodProgress.stage=0;}
 return extraLevelAt(index).buildSite(T,scene);
}
// Called once per scene build for every level. Returns the level's live rules, or null for ordinary levels.
export function extraRuntime(T,scene,host,index,s,ctx){
 const level=extraLevelAt(index);
 if(!level){active=-1;floodProgress.stage=0;return null;}
 return level.createRuntime(T,scene,host,s,{...ctx,rollHull:modelRollHull});
}
