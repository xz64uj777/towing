import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {terrainContactHeight} from "./rollContact.js";
import {lateJobs,lateByIndex,cableUpward} from './lateDispatches.js';
import {siteConfig,siteHeight,siteSlope,siteSurface,siteGravity,siteRecoveryReady,createDispatchSite,constrainSiteTruck} from './dispatchSites.js';
import {pointFrom,foldAngle,trailerSpawn,TRACTOR,TRAILER_YAW,TRAILER_NOSE,TRACTOR_REAR,GOALS,leftHighway,createState as jackknifeState,step as stepJackknife,recoveryReady as jackknifeReady,job as jackknifeJob,TRACTOR_MASS,TRAILER_MASS,FORCE_SCALE} from './interstateJackknife.js';
import {BUS,GOAL as BUS_GOAL,height as snowHeight,restingPitch,gradeAt,surface as snowSurface,createState as busState,step as stepBus,recoveryReady as busReady,job as busJob,FAIL_X} from './snowbankBus.js';
import {HANG_X,EDGE_FAIL,DECK_Y,DECK_EDGE_X,deckContactHeight,GOAL as GARAGE_GOAL,COLUMNS,createState as hangState,step as stepHang,boomStrikesStructure,carStrikesStructure,job as hangJob,mediumHookCounts,CAR_MASS} from './garageHangOff.js';

const bay=(pos,roll=0)=>({pos,roll});
function unit(x,z,yaw,roll=0){
 return {pickPos:{x,y:0,z},pickVel:{x:0,z:0,y:0},pickYaw:yaw,pickRoll:roll,
  secondary:{active:true,pos:{x,y:0,z},vel:{x:0,z:0,y:0},yaw,roll},late:jackknifeState()};
}
function jackknifeRig(){
 const trailer=trailerSpawn();
 const s=unit(TRACTOR.x,TRACTOR.z,TRACTOR.yaw,TRACTOR.roll);
 s.secondary.pos.x=trailer.x;s.secondary.pos.z=trailer.z;s.secondary.yaw=TRAILER_YAW;s.secondary.roll=1.42;
 return s;
}
function tug(s,newtons,dt){
 s.pickVel.x-=newtons/(TRACTOR_MASS*FORCE_SCALE)*dt;
 s.secondary.vel.x+=newtons/(TRAILER_MASS*FORCE_SCALE)*dt;
 const drag=Math.exp(-.4*dt);
 s.pickVel.x*=drag;s.pickVel.z*=drag;s.secondary.vel.x*=drag;s.secondary.vel.z*=drag;
 s.pickPos.x+=s.pickVel.x*dt;s.pickPos.z+=s.pickVel.z*dt;
 s.secondary.pos.x+=s.secondary.vel.x*dt;s.secondary.pos.z+=s.secondary.vel.z*dt;
 stepJackknife(s,dt);
}

test('levels 11-13 register by level number without disturbing earlier sites',()=>{
 assert.deepEqual(lateJobs().map(job=>job.level),[11,12,13]);
 assert.deepEqual(lateJobs().map(job=>job.pay),[6500,5200,4600]);
 assert.deepEqual(lateJobs().map(job=>job.truck),['rotator','rotator','rotator']);
 assert.equal(siteConfig(10).kind,'interstate');
 assert.equal(siteConfig(11).kind,'snowbank');
 assert.equal(siteConfig(12).kind,'garage');
 assert.equal(siteConfig(5).kind,'terminal');
 assert.equal(siteConfig(6).kind,'bridge');
 assert.equal(siteConfig(9).kind,'desert');
 assert.equal(hangJob.trucks.includes('medium')&&mediumHookCounts,true);
});

test('jackknifed semi starts pinned and only a firm opposing pull splits it',()=>{
 const trailer=trailerSpawn();
 const fifth=pointFrom(TRACTOR.x,TRACTOR.z,TRACTOR.yaw,-TRACTOR_REAR);
 const pin=pointFrom(trailer.x,trailer.z,TRAILER_YAW,TRAILER_NOSE);
 assert.ok(Math.hypot(fifth.x-pin.x,fifth.z-pin.z)<.02);
 assert.ok(foldAngle(TRACTOR.yaw,TRAILER_YAW)>1);
 assert.equal(jackknifeJob.second.x,trailer.x);
 const gentle=jackknifeRig();
 for(let i=0;i<120*5;i++)tug(gentle,5000,1/120);
 assert.equal(gentle.late.coupled,true);
 const hard=jackknifeRig();
 let released=null;
 for(let i=0;i<120*8&&hard.late.coupled;i++)released=stepAfter(hard,24000,1/120);
 assert.equal(hard.late.coupled,false);
 assert.match(released.notice,/FIFTH WHEEL/);
 const again=stepJackknife(hard,1/120);
 assert.equal(again.notice??null,null);
});
function stepAfter(s,newtons,dt){
 s.pickVel.x-=newtons/(TRACTOR_MASS*FORCE_SCALE)*dt;
 s.secondary.vel.x+=newtons/(TRAILER_MASS*FORCE_SCALE)*dt;
 const drag=Math.exp(-.4*dt);
 s.pickVel.x*=drag;s.pickVel.z*=drag;s.secondary.vel.x*=drag;s.secondary.vel.z*=drag;
 s.pickPos.x+=s.pickVel.x*dt;s.pickPos.z+=s.pickVel.z*dt;
 s.secondary.pos.x+=s.secondary.vel.x*dt;s.secondary.pos.z+=s.secondary.vel.z*dt;
 return stepJackknife(s,dt);
}

test('jackknife pays only when split, upright, and both units are on shoulders',()=>{
 const s=jackknifeRig();
 assert.equal(jackknifeReady(bay(s.pickPos,0),s.secondary,s.late),false);
 s.late.coupled=false;s.pickRoll=.1;s.secondary.roll=.1;
 s.pickPos.x=GOALS[0].x;s.pickPos.z=GOALS[0].z;
 s.secondary.pos.x=GOALS[1].x;s.secondary.pos.z=GOALS[1].z;
 assert.equal(siteRecoveryReady(10,bay(s.pickPos,s.pickRoll),s.secondary,false,s.late),true);
 s.pickRoll=1.2;
 assert.equal(siteRecoveryReady(10,bay(s.pickPos,s.pickRoll),s.secondary,false,s.late),false);
 s.pickRoll=.1;s.pickPos.x=0;
 assert.equal(jackknifeReady(bay(s.pickPos,s.pickRoll),s.secondary,s.late),false);
 s.pickPos.x=20;s.pickPos.z=-104;
 assert.equal(leftHighway(s.pickPos),true);
 assert.match(stepJackknife(s,1/120).fail,/highway/);
});

test('snowbank is slicker than the road and the bus needs both lines to come up',()=>{
 assert.equal(snowSurface(-1).name,'PAVEMENT');
 assert.equal(snowSurface(3.4).name,'PACKED SNOW');
 assert.equal(snowSurface(7).name,'SNOWBANK');
 assert.ok(snowSurface(-1).traction-snowSurface(7).traction>.4);
 const start=gradeAt(BUS.x,BUS.z);
 assert.ok(Math.abs(start.x)<.2,'the bus rests where the bank is still holdable');
 assert.ok(siteGravity(11,BUS.x,BUS.z,.36).x<.55);
 const held=busRig();
 for(let i=0;i<120*4;i++)stepBus(held,1/120,{loads:[{tension:0,motor:0},{tension:0,motor:0}]});
 assert.ok(held.late.pitch<-.08);
 assert.ok(Math.abs(held.late.pitch-restingPitch(BUS.x,BUS.z,BUS.yaw))<.01);
 assert.equal(held.late.lines[0]||held.late.lines[1],false);
 const lifted=busRig();
 for(let i=0;i<120*4;i++)stepBus(lifted,1/120,{upward:25000,loads:[{tension:18000,motor:1},{tension:18000,motor:1}]});
 assert.ok(lifted.late.pitch>held.late.pitch+.08);
 assert.equal(lifted.late.lines[0]&&lifted.late.lines[1],true);
 const one=busRig();one.pickPos.x=BUS_GOAL.x;one.pickPos.z=BUS_GOAL.z;one.pickRoll=0;one.late.pitch=0;one.late.lines=[true,false];
 assert.equal(busReady(bay(one.pickPos,0),null,one.late),false);
 assert.match(stepBus(one,1/120,{loads:[]}).notice,/BOTH LINES/);
 one.late.lines=[true,true];
 assert.equal(siteRecoveryReady(11,bay(one.pickPos,0),{active:false},false,one.late),true);
 one.pickPos.x=FAIL_X+.4;
 assert.match(stepBus(one,1/120,{loads:[]}).fail,/mountain road/);
 assert.ok(snowHeight(0,-100)>snowHeight(9,-100)+1.5);
});
function busRig(){
 return {pickPos:{x:BUS.x,y:snowHeight(BUS.x,BUS.z),z:BUS.z},pickVel:{x:0,z:0},pickYaw:BUS.yaw,pickRoll:BUS.roll,late:busState()};
}

test('garage parapet holds the car until the boom lifts, and structure contact fails',()=>{
 const hang=hangRig();
 for(let i=0;i<120*4;i++)stepHang(hang,1/120,{upward:2000,boomTip:{x:-4,y:8,z:-90}});
 assert.equal(hang.late.lifted,false);
 assert.ok(hang.late.pitch<-.4);
 hang.pickPos.x=-2;hang.pickVel.x=-1;
 stepHang(hang,1/120,{upward:0});
 assert.equal(hang.pickPos.x,HANG_X);
 assert.equal(hang.pickVel.x,0);
 const lift=hangRig();
 let note=null;
 for(let i=0;i<120*4;i++){const outcome=stepHang(lift,1/120,{upward:15000,boomTip:{x:-3,y:9,z:-90}});if(outcome.notice)note=outcome.notice;}
 assert.equal(lift.late.lifted,true);
 assert.match(note,/PARAPET/);
 lift.pickPos.x=GARAGE_GOAL.x;lift.pickPos.z=GARAGE_GOAL.z;lift.pickRoll=0;lift.late.pitch=0;
 assert.equal(siteRecoveryReady(12,bay(lift.pickPos,0),null,false,lift.late),true);
 const fell=hangRig();fell.pickPos.x=EDGE_FAIL+.1;
 assert.match(stepHang(fell,1/120,{upward:0}).fail,/deck/);
 const struck=hangRig();
 assert.equal(boomStrikesStructure({x:COLUMNS[0].x,y:DECK_Y+2,z:COLUMNS[0].z}),true);
 assert.equal(boomStrikesStructure({x:-3,y:9,z:-90}),false);
 assert.equal(boomStrikesStructure({x:-10.2,y:7.2,z:-96}),true);
 assert.match(stepHang(struck,1/120,{upward:0,boomTip:{x:-10.2,y:7.2,z:-96}}).fail,/garage/);
 assert.equal(carStrikesStructure({x:COLUMNS[1].x,z:COLUMNS[1].z}),true);
 assert.equal(cableUpward({x:0,y:8,z:0},{x:0,y:2,z:0},10000)>7000,true);
 assert.equal(cableUpward({x:0,y:2,z:0},{x:0,y:8,z:0},10000),0);
 assert.equal(siteHeight(12,0,-90),DECK_Y);
 assert.equal(siteSurface(12,-6,-90).name,'DECK');
 assert.ok(CAR_MASS<3);
});
function hangRig(){
 return {pickPos:{x:HANG_X,y:DECK_Y,z:GARAGE_GOAL.z},pickVel:{x:0,z:0},pickYaw:Math.PI/2,pickRoll:0,late:hangState()};
}

test('new scenes build finite geometry and leave the recovery path clear',()=>{
 for(const index of [10,11,12]){
  const scene=new THREE.Scene();
  const site=createDispatchSite(THREE,scene,index);
  assert.ok(site.ground);assert.ok(site.obstacles.length>0);
  scene.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
  for(const goal of siteConfig(index).goals){
   assert.ok(site.obstacles.every(o=>Math.hypot(goal.x-o.x,goal.z-o.z)>o.r+1.6),siteConfig(index).kind);
  }
  const truck=siteConfig(index).start,p={...truck},v={x:1,z:1};
  constrainSiteTruck(index,p,v);
  assert.equal(p.x,truck.x);assert.equal(p.z,truck.z);
 }
 assert.ok(new THREE.Scene()&&createDispatchSite(THREE,new THREE.Scene(),10).ground.name.includes('interstate'));
 const snow=new THREE.Scene();createDispatchSite(THREE,snow,11);
 assert.ok(snow.getObjectByName('snowy mountain road'));assert.ok(snow.getObjectByName('roadside pine trunk'));
 const garage=new THREE.Scene();createDispatchSite(THREE,garage,12);
 assert.ok(garage.getObjectByName('parking deck slab'));assert.ok(garage.getObjectByName('garage column'));
 const bus=new THREE.Group(),donor=new THREE.Group();
 bus.add(donor);bus.userData.body=donor;bus.userData.scale=1.05;
 bus.userData.wheels=[{position:{x:1.06,y:.651,z:-1.55}},{position:{x:1.06,y:.651,z:1.55}}];
 lateByIndex(11).dress(THREE,bus);
 assert.ok(bus.getObjectByName('school bus body'));
 assert.ok(bus.userData.wheels[0].position.z<-3);
 assert.equal(donor.visible,false);
 bus.updateMatrixWorld(true);
 const skirts=bus.children.filter(o=>o.name==='school bus wheel arch skirt');
 assert.equal(skirts.length,2);
 for(const wheel of bus.userData.wheels){
  const ray=new THREE.Raycaster(new THREE.Vector3(2,wheel.position.y,wheel.position.z),new THREE.Vector3(-1,0,0));
  assert.equal(ray.intersectObjects(skirts).length,0,'wheel center has a clear opening');
 }
 const betweenAxles=new THREE.Raycaster(new THREE.Vector3(2,.65,0),new THREE.Vector3(-1,0,0));
 assert.ok(betweenAxles.intersectObjects(skirts).length>0);
 const tractor=new THREE.Group(),trailer=new THREE.Group();
 tractor.userData.wheels=[];trailer.userData.wheels=[{position:{z:-1}},{position:{z:1}}];
 lateByIndex(10).dress(THREE,tractor,trailer);
 assert.ok(tractor.getObjectByName('fifth wheel plate'));
 assert.ok(trailer.getObjectByName('semi trailer body'));
 assert.equal(busJob.name,'Bus in a Snowbank');
 assert.equal(hangJob.name,'Parking Garage Hang-Off');
 assert.ok(Math.abs(siteSlope(11,0,-100).x)<.08);
});

test('pitched and rolled contacts clear the snowbank across both ends of the bus',()=>{
 const samples=[-4.35,-3.45,0,3.25,4.35].flatMap(z=>[-1.14,1.14].map(x=>({x,y:.14,z})));
 for(const yaw of [0,Math.PI/2,2.2])for(const pitch of [-.74,.36]){
  const roll=.28;
  const rootY=terrainContactHeight(samples,BUS.x,BUS.z,yaw,pitch,roll,snowHeight);
  const rotation=new THREE.Euler(pitch,-yaw,roll,'YXZ');
  const clearance=samples.map(p=>{
   const v=new THREE.Vector3(p.x,p.y,p.z).applyEuler(rotation);
   return rootY+v.y-snowHeight(BUS.x+v.x,BUS.z+v.z);
  });
  assert.ok(clearance.every(gap=>gap>=0));
  assert.ok(Math.min(...clearance)<.01);
 }
});

test('a steep pitch in an older snowbank save settles at the axle grade with slack lines',()=>{
 const bus=busRig();
 bus.late.pitch=-1.15;
 for(let i=0;i<720;i++)stepBus(bus,1/120);
 assert.ok(Math.abs(bus.late.pitch-restingPitch(BUS.x,BUS.z,BUS.yaw))<.01);
 assert.ok(Math.abs(bus.late.pitchVel)<.01);
});

test('garage deck ends at the contact lip and a hanging nose can sit below it outside',()=>{
 const scene=new THREE.Scene();
 createDispatchSite(THREE,scene,12);
 const deck=scene.getObjectByName('parking deck slab');
 assert.equal(deck.position.x+deck.geometry.parameters.width/2,DECK_EDGE_X);
 const samples=[{x:0,y:.15,z:-1.5},{x:0,y:.15,z:1.5}];
 const y=terrainContactHeight(samples,HANG_X,-90,Math.PI/2,-.78,0,deckContactHeight);
 const rotation=new THREE.Euler(-.78,-Math.PI/2,0,'YXZ');
 const [nose,tail]=samples.map(p=>new THREE.Vector3(p.x,p.y,p.z).applyEuler(rotation));
 assert.ok(HANG_X+nose.x>DECK_EDGE_X&&y+nose.y<DECK_Y);
 assert.ok(HANG_X+tail.x<DECK_EDGE_X&&y+tail.y>=DECK_Y);
});
