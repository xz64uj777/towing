// Registry for the extra dispatches (Night Repo Grab, Flooded Underpass, Low Bridge Box Truck,
// Trench Excavator). The game only needs to know these few entry points; each level's own
// scene, rules and readout live in its own level*.js file.
import {modelRollHull} from './rollContact.js';
import {nightRepoLevel} from './levelNightRepo.js';
import {floodedUnderpassLevel,floodProgress} from './levelFloodedUnderpass.js';
import {lowBridgeLevel} from './levelLowBridge.js';
import {trenchExcavatorLevel} from './levelTrenchExcavator.js';
import {urbanAlleyLevel} from './levelUrbanAlley.js';
import {parkadeRecoveryLevel} from './levelParkadeRecovery.js';
import {lunarRecoveryLevel} from './levelLunarRecovery.js';

export const EXTRA_LEVELS=Object.freeze([nightRepoLevel,floodedUnderpassLevel,lowBridgeLevel,trenchExcavatorLevel,urbanAlleyLevel,parkadeRecoveryLevel,lunarRecoveryLevel]);
let base=-1;

// Appends the extra dispatches to the game's job list (once) and remembers where they landed,
// so the levels keep working whatever number of dispatches come before them.
export function registerExtraLevels(jobs){
 if(base>=0)return;
 base=jobs.length;
 for(const level of EXTRA_LEVELS)jobs.push(level.job);
}
export const extraLevelAt=index=>base>=0&&index>=base&&index<base+EXTRA_LEVELS.length?EXTRA_LEVELS[index-base]:null;
export const extraSiteConfig=index=>extraLevelAt(index)?.site??null;
export const createExtraSite=(T,scene,index)=>extraLevelAt(index).buildSite(T,scene);
export function prepareExtraSite(index,career){
 const saved=career.floodDispatch;
 floodProgress.stage=extraLevelAt(index)===floodedUnderpassLevel&&saved?.job===career.job&&
  Number.isInteger(saved.stage)&&saved.stage>=0&&saved.stage<=2?saved.stage:0;
}
// Called once per scene build for every level. Returns the level's live rules, or null for ordinary levels.
export function extraRuntime(T,scene,host,index,s,ctx){
 const level=extraLevelAt(index);
 if(!level)return null;
 return level.createRuntime(T,scene,host,s,{...ctx,rollHull:modelRollHull});
}
