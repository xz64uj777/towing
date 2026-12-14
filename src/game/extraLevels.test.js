import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {nightNoiseRate,nightAlertStep,nightBump,NIGHT_WAKE_TIME,NIGHT_BUMP_TIME,NIGHT_BUMP_ALERT,NIGHT_QUIET_SPEED,NIGHT_TIME_LIMIT} from './levelNightRepo.js';
import {FLOOD_STAGES,nextFloodStage,floodProgress,floodStage,floodedUnderpassLevel} from './levelFloodedUnderpass.js';
import {roofOverlap,isWedged,deflateStep,wedgeStep,BRIDGE_WEDGE_Z,BRIDGE_SLACK,BRIDGE_PULL_START} from './levelLowBridge.js';
import {trenchDepth,uprightFraction,isUpright,TRENCH_DEPTH,TRENCH_START_ROLL} from './levelTrenchExcavator.js';
import {registerExtraLevels,extraLevelAt,extraSiteConfig,prepareExtraSite,EXTRA_LEVELS} from './extraLevels.js';
import {siteHeight,siteSurface,siteSlope,siteGravity,createDispatchSite} from './dispatchSites.js';
import {lunarStormIntensityAt,lunarWinchLoad,setLunarStormIntensity,lunarCraterDrop,craterEscapePoint,CRATER_EXTRACT_FEE,lunarStormGust,SAMPLE,SAMPLE_BONUS,sampleReached} from './levelLunarRecovery.js';
import {fallImpactDamage,FALL_DAMAGE_MIN_SPEED} from './siteHazards.js';

test('night repo: quiet driving calms the owner, speeding near the house raises the alert',()=>{
 assert.ok(nightNoiseRate({speed:1,throttle:.2,hydraulic:false,distanceToHouse:10})<0);
 assert.ok(nightNoiseRate({speed:NIGHT_QUIET_SPEED+3,throttle:.2,hydraulic:false,distanceToHouse:10})>0);
 assert.ok(nightNoiseRate({speed:9,throttle:1,hydraulic:true,distanceToHouse:60})<0,'far from the house is always quiet');
 assert.ok(nightNoiseRate({speed:0,throttle:0,hydraulic:true,distanceToHouse:10})>0,'hydraulics near the house are noisy');
});
test('night repo: first wake-up costs time, second loses the job',()=>{
 let state={time:NIGHT_TIME_LIMIT,alert:99,strikes:0,failed:false};
 state=nightAlertStep(state,10,.5);
 assert.equal(state.strikes,1);assert.equal(state.failed,false);
 assert.equal(state.time,NIGHT_TIME_LIMIT-NIGHT_WAKE_TIME);assert.ok(state.alert<100);
 state=nightAlertStep({...state,alert:99},10,.5);
 assert.equal(state.strikes,2);assert.ok(state.failed);
});
test('night repo: bumping costs time and adds noise',()=>{
 const state=nightBump({time:100,alert:10,strikes:0,failed:false});
 assert.equal(state.time,100-NIGHT_BUMP_TIME);assert.equal(state.alert,10+NIGHT_BUMP_ALERT);
});
test('flooded underpass: three cars, rollback / wrecker / rollback, then done',()=>{
 assert.deepEqual(FLOOD_STAGES.map(s=>s.truck),['flatbed','medium','flatbed']);
 assert.deepEqual(FLOOD_STAGES.map(s=>s.kind),['flatbed','recovery','flatbed']);
 assert.equal(nextFloodStage(0),1);assert.equal(nextFloodStage(1),2);assert.equal(nextFloodStage(2),null);
 floodProgress.stage=1;
 assert.equal(floodedUnderpassLevel.job.kind,'recovery');assert.equal(floodedUnderpassLevel.job.truck,'medium');
 assert.equal(floodedUnderpassLevel.site.goals[0].z,-28);
 floodProgress.stage=0;
 assert.equal(floodedUnderpassLevel.job.kind,'flatbed');assert.equal(floodStage().truck,'flatbed');
 assert.equal(floodedUnderpassLevel.site.goals[0].z,23);
});
test('low bridge: all four tires are needed to clear the roof',()=>{
 assert.ok(isWedged([0,0,0,0]));
 assert.ok(isWedged([1,1,1,0]),'three flat tires is not enough');
 assert.ok(!isWedged([1,1,1,1]));
 let tires=[0,0,0,0];for(let i=0;i<400;i++)tires=deflateStep(tires,[true,true,true,true],.01);
 assert.ok(!isWedged(tires));assert.equal(roofOverlap(tires),0);
 assert.deepEqual(deflateStep([0,0,0,0],[false,true,false,false],1).map(v=>+v.toFixed(2)),[0,.38,0,0]);
});
test('low bridge: wedged truck is held in place and only scrapes under a hard pull',()=>{
 const held=wedgeStep({z:BRIDGE_WEDGE_Z+3,pull:0,wedged:true,dt:1});
 assert.equal(held.z,BRIDGE_WEDGE_Z+BRIDGE_SLACK);assert.equal(held.damage,0);
 assert.ok(wedgeStep({z:BRIDGE_WEDGE_Z,pull:BRIDGE_PULL_START+30000,wedged:true,dt:1}).damage>0);
 assert.equal(wedgeStep({z:BRIDGE_WEDGE_Z,pull:BRIDGE_PULL_START-1,wedged:true,dt:1}).damage,0);
 const free=wedgeStep({z:BRIDGE_WEDGE_Z+20,pull:60000,wedged:false,dt:1});
 assert.equal(free.z,BRIDGE_WEDGE_Z+20);assert.equal(free.damage,0);
});
test('trench: the excavator sinks inside the trench and comes level on the ramp',()=>{
 assert.equal(trenchDepth(0,-78),TRENCH_DEPTH);
 assert.equal(trenchDepth(0,-40),0);assert.equal(trenchDepth(9,-78),0);
 const ramp=trenchDepth(0,-61);assert.ok(ramp>0&&ramp<TRENCH_DEPTH);
 assert.equal(uprightFraction(TRENCH_START_ROLL),0);assert.equal(uprightFraction(0),1);
 assert.ok(isUpright(.1));assert.ok(!isUpright(1.2));
});
test('registry appends all extra levels after whatever jobs already exist',()=>{
 const jobs=Array.from({length:13},(_,i)=>({name:'Dispatch '+(i+1)}));
 registerExtraLevels(jobs);registerExtraLevels(jobs);
 assert.equal(jobs.length,13+EXTRA_LEVELS.length,'registering twice must not duplicate');
 assert.deepEqual(jobs.slice(13).map(j=>j.name),['Night Repo Grab','Flooded Underpass','Low Bridge Box Truck','Trench Excavator','Back-Alley Shuttle','Parkade Pillar Run','Lunar Rover Recovery']);
 assert.equal(extraLevelAt(12),null);assert.equal(extraLevelAt(13).job.name,'Night Repo Grab');
 assert.equal(extraSiteConfig(0),null);assert.equal(extraSiteConfig(16).kind,'trench');
 assert.equal(extraSiteConfig(17).kind,'urban_alley');assert.equal(extraSiteConfig(18).kind,'urban_parkade');assert.equal(extraSiteConfig(19).kind,'lunar_recovery');assert.equal(extraSiteConfig(20),null);
 assert.deepEqual(jobs.slice(13).map(j=>j.kind),['tow','flatbed','heavy','heavy','tow','tow','tow']);
});

test('Lunar Rover Recovery is appended at dispatch 20 with lunar terrain and a clear recovery route',()=>{
 const lunar=extraLevelAt(19);
 assert.equal(lunar.job.name,'Lunar Rover Recovery');assert.equal(lunar.job.truck,'urban');assert.equal(lunar.job.kind,'tow');
 assert.equal(extraSiteConfig(19).goals[0].z,23);
 assert.ok(siteHeight(19,-11,-17)<siteHeight(19,0,-17),'cratered terrain sits below the route');
 assert.equal(siteSurface(19,0,-20).name,'COMPACTED REGOLITH');
 assert.ok(siteSurface(19,10,-20).traction<siteSurface(19,0,-20).traction,'loose regolith has lower traction');
 assert.equal(lunar.site.gravityScale,.165,'lunar gravity is one sixth of Earth gravity');
 const slope=siteSlope(19,6,-20),g=siteGravity(19,6,-20,1);
 const expected=-9.81*.165*slope.x/(1+slope.x*slope.x+slope.z*slope.z);
 assert.ok(Math.abs(g.x-expected)<1e-10,'lunar gravity scales the slope-driven forces for this site only');
 assert.ok(Math.abs(g.x)<Math.abs(-9.81*slope.x/(1+slope.x*slope.x+slope.z*slope.z)),'lunar slope force is lower than Earth-normal force on the same slope');
 const scene=new THREE.Scene(),site=createDispatchSite(THREE,scene,19);
 assert.ok(site.ground);assert.ok(site.obstacles.length>=28);assert.ok(site.obstacles.filter(o=>o.label==='crater rim').length>=20,'crater rims are collision hazards distinct from scattered rocks');
 assert.ok(scene.getObjectByName('Earth above the lunar horizon'));
 assert.equal(scene.getObjectByName('disabled lunar rover at pickup'),undefined,'the pickup is one rover, not an old car with a shell under it');
 scene.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);});
 assert.ok(site.obstacles.every(o=>Math.hypot(o.x,o.z-23)>o.r+1.6),'rocks stay clear of the depot goal');
});

test('lunar craters are deep holes with a rocky lip, not smooth rings',()=>{
 assert.ok(lunarCraterDrop(-11,-17)>2.5,'a crater centre drops several metres below the route');
 assert.ok(lunarCraterDrop(10,-28)>2.5);
 assert.equal(lunarCraterDrop(-11+5.2+3,-17),0,'the ground is flat outside the crater');
 assert.ok(siteHeight(19,-11,-17)<-2,'the truck drops into the crater floor');
 assert.ok(siteHeight(19,-11,-17)<siteHeight(19,-11,-17+5.3),'the crater floor sits below its rim');
 assert.equal(lunarCraterDrop(0,-17),0,'no crater cuts the marked route');
 assert.ok(lunarCraterDrop(-11.6,-17)>.95*3.4-1e-9,'the crater centre reaches its full depth');
 assert.ok(siteHeight(19,-6.4,-17)-siteHeight(19,-11.6,-17)>2.6,'the wall is a real drop, not a shallow dish');
 const scene=new THREE.Scene();createDispatchSite(THREE,scene,19);
 assert.equal(scene.getObjectByName('low crater rim'),undefined,'the smooth torus ring around each crater is gone');
 let stones=0;scene.traverse(o=>{if(o.name==='crater rim stone')stones++;});
 assert.ok(stones>=60,'broken stone lines the crater lip');
});

test('a rig in a lunar crater can be winched back to firm ground, and hard landings cost damage',()=>{
 const spot=craterEscapePoint(-11.6,-17);
 assert.ok(spot,'a rig on the crater floor has a firm spot to pull to');
 assert.equal(lunarCraterDrop(spot.x,spot.z),0,'the escape point is outside every crater');
 assert.ok(Math.abs(spot.x)<3.4&&spot.z<7&&spot.z>-50,'the escape point returns the rig to the marked route');
 assert.equal(craterEscapePoint(0,-20),null,'the compacted route needs no escape');
 assert.equal(craterEscapePoint(-11.6,-17,[{x:-2.6,z:-17,r:.6}]).x,2.6,'a blocked route side is avoided');
 assert.ok(CRATER_EXTRACT_FEE>0);
 assert.equal(fallImpactDamage(1),0,'a slow drift over a bump is free');
 assert.equal(fallImpactDamage(FALL_DAMAGE_MIN_SPEED),0);
 assert.ok(fallImpactDamage(3.8)>0&&fallImpactDamage(3.8)<=480,'a 4 m lunar fall costs damage');
 assert.ok(fallImpactDamage(3.8)<fallImpactDamage(6),'faster landings cost more');
});

test('the lunar storm shoves the rig and the crater sample pays a bonus',()=>{
 assert.equal(lunarStormGust(8).strength,0,'the clear window has no gust');
 const peak=lunarStormGust(25);
 assert.ok(peak.strength>0,'the peak storm pushes the rig');
 assert.ok(Math.abs(peak.x)<=peak.strength+1e-9&&Math.abs(peak.z)<=peak.strength*.5,'the gust stays inside its strength');
 assert.ok(peak.strength<2,'the gust is a shove, not a launch');
 assert.ok(lunarStormGust(43).strength===0,'the storm clears');
 const lunar=extraLevelAt(19);
 assert.equal(lunar.job.pay,4200,'the lunar dispatch pays more than the earlier jobs');
 assert.ok(lunarCraterDrop(SAMPLE.x,SAMPLE.z)>3,'the sample sits on a crater floor');
 assert.equal(sampleReached(SAMPLE.x,SAMPLE.z),true);
 assert.equal(sampleReached(0,-17),false,'the marked route stays clear of the sample');
 assert.ok(SAMPLE_BONUS>0);
 const scene=new THREE.Scene();createDispatchSite(THREE,scene,19);
 assert.ok(scene.getObjectByName('lunar survey sample'),'the sample beacon is in the scene');
});

test('Lunar Rover Recovery adds cable-strain feedback and timed dust that only affects lunar traction',()=>{
 assert.equal(lunarStormIntensityAt(8),0,'mission starts with a clear window');
 assert.equal(lunarStormIntensityAt(19),1,'storm reaches full intensity');
 assert.equal(lunarStormIntensityAt(31),1,'storm has a sustained peak');
 assert.equal(lunarStormIntensityAt(44),0,'storm clears');
 assert.deepEqual(lunarWinchLoad(42),{percent:42,level:'NOMINAL'});
 assert.deepEqual(lunarWinchLoad(72),{percent:72,level:'CAUTION'});
 assert.deepEqual(lunarWinchLoad(92),{percent:92,level:'OVERLOAD'});
 try{
  setLunarStormIntensity(0);const clear=siteSurface(19,0,-20),clearEarth=siteSurface(7,0,0);
  setLunarStormIntensity(1);const storm=siteSurface(19,0,-20),stormEarth=siteSurface(7,0,0);
  assert.ok(storm.traction<clear.traction&&storm.drag>clear.drag,'peak dust reduces lunar grip and increases rolling resistance');
  assert.deepEqual(stormEarth,clearEarth,'other dispatch traction remains unchanged');
 }finally{setLunarStormIntensity(0);}
});

test('Flooded Underpass restores the active car for its dispatch only',()=>{
 const flood=Array.from({length:32},(_,i)=>i).find(i=>extraLevelAt(i)===floodedUnderpassLevel);
 assert.notEqual(flood,undefined);
 prepareExtraSite(flood,{job:flood,floodDispatch:{job:flood,stage:1}});
 assert.equal(floodStage().truck,'medium');
 prepareExtraSite(flood,{job:flood+17,floodDispatch:{job:flood,stage:1}});
 assert.equal(floodStage().truck,'flatbed');
});

test('excavator terrain has a physical floor and downhill gravity on the ramp',async()=>{
 const {siteHeight,siteGravity}=await import('./dispatchSites.js');
 const trench=Array.from({length:32},(_,i)=>i).find(i=>extraSiteConfig(i)?.kind==='trench');
 assert.equal(siteHeight(trench,0,-77),-TRENCH_DEPTH);
 assert.ok(siteGravity(trench,0,-62).z<0);
 assert.equal(Math.abs(siteHeight(trench,0,-47)),0);
});

import {floodHeight,floodSurface} from './levelFloodedUnderpass.js';
test('flood surface follows road and pond footprints with reduced traction',()=>{
 const dry=floodSurface(0,23),road=floodSurface(3,-42),pond=floodSurface(11,-28);
 assert.equal(dry.depth,0);assert.ok(road.depth>0);assert.ok(pond.depth>road.depth);
 assert.ok(pond.traction<road.traction&&road.traction<dry.traction);
 assert.ok(pond.drag>road.drag);assert.ok(floodHeight(11,-28)<floodHeight(2,-28));
 assert.equal(floodSurface(30,-28).depth,0);
});
