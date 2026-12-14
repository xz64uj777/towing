import test from 'node:test';
import assert from 'node:assert/strict';
import {canCompleteJob,minimapX,minimapY,wheelLiftCaptureReady,winchLoadBand,poweredWinchForce,stopWinchCoast,recoveryCableTension,canPowerBothRecoveryLines,parkingBrakeForRiggers,cameraPresetPose} from './gameRules.js';
import {LEVEL_FOUR_DEPTH_METRES,LEVEL_FOUR_STAGING,levelFourHeight,levelFourSlope,levelFourDownhillAcceleration} from './levelFourTerrain.js';

test('no job finishes before reaching its destination',()=>{
 for(const kind of ['tow','flatbed','recovery','heavy'])
  assert.equal(canCompleteJob(kind,{reached:false,loaded:true,strapped:true,hook:true,recoveryConnected:true}),false);
});
test('light wheel-lift pays only after completed depot unloading',()=>{
 assert.equal(canCompleteJob('tow',{reached:true,loaded:true,strapped:true,delivered:false}),false);
 assert.equal(canCompleteJob('tow',{reached:true,loaded:true,strapped:false,delivered:true}),false);
 assert.equal(canCompleteJob('tow',{reached:true,loaded:false,strapped:false,delivered:false}),false);
 assert.equal(canCompleteJob('tow',{reached:true,loaded:false,strapped:false,delivered:true}),true);
});
test('rollback pays only after unloading and disconnecting at depot',()=>{
 const done={reached:true,delivered:true,loaded:false,strapped:false,hook:false};
 assert.equal(canCompleteJob('flatbed',{reached:true,loaded:true,strapped:true}),false);
 for(const change of [{reached:false},{delivered:false},{loaded:true},{strapped:true},{hook:true}])assert.equal(canCompleteJob('flatbed',{...done,...change}),false);
 assert.equal(canCompleteJob('flatbed',done),true);
});
test('medium recovery permits original winch route or completed wheel-lift unloading',()=>{
 assert.equal(canCompleteJob('recovery',{reached:true,hook:false}),false);
 assert.equal(canCompleteJob('recovery',{reached:true,hook:true}),true);
 assert.equal(canCompleteJob('recovery',{reached:true,hook:true,loaded:true}),false);
 assert.equal(canCompleteJob('recovery',{reached:true,delivered:true,loaded:true,strapped:true}),false);
 assert.equal(canCompleteJob('recovery',{reached:true,delivered:true,loaded:false,strapped:false}),true);
});
test('heavy recovery uses its independent winch lines, not legacy hook',()=>{
 assert.equal(canCompleteJob('heavy',{reached:true,recoveryConnected:false,hook:true}),false);
 assert.equal(canCompleteJob('heavy',{reached:true,recoveryConnected:true,hook:false}),true);
});
test('map covers all seven missions including last ravine and depot',()=>{
 for(const x of [-24,0,12])assert.ok(minimapX(x)>=0&&minimapX(x)<=140);
 for(const z of [-106,-100,-88,-63,-42,-18,7,23])assert.ok(minimapY(z)>=0&&minimapY(z)<=140);
 assert.ok(minimapY(-106)<minimapY(23));
});

test('wheel lift captures front tires only when both sides are lined up and lowered',()=>{
 const good={leftError:.55,rightError:.7,facing:.9,height:.05};
 assert.equal(wheelLiftCaptureReady(good),true);
 assert.equal(wheelLiftCaptureReady({...good,leftError:1.4}),false);
 assert.equal(wheelLiftCaptureReady({...good,rightError:1.4}),false);
 assert.equal(wheelLiftCaptureReady({...good,facing:.2}),false);
 assert.equal(wheelLiftCaptureReady({...good,height:.5}),false);
 assert.equal(wheelLiftCaptureReady({...good,rightError:NaN}),false);
});

test('line-load indicators warn before standard and heavy winch limits',()=>{
 assert.equal(winchLoadBand(0,42).level,'normal');
 assert.equal(winchLoadBand(24,42).level,'normal');
 assert.equal(winchLoadBand(26,42).level,'warning');
 assert.equal(winchLoadBand(36,42).level,'danger');
 assert.equal(winchLoadBand(20,32).level,'warning');
 assert.equal(winchLoadBand(28,32).level,'danger');
 assert.equal(winchLoadBand(100,42).fraction,1);
});
test('releasing motor eliminates pulling force and rolling coast',()=>{
 assert.equal(poweredWinchForce(false,40000),0);
 assert.equal(poweredWinchForce(true,28000),28000);
 assert.equal(stopWinchCoast(3,.25),0);
 assert.equal(stopWinchCoast(-2,.25),0);
 assert.ok(stopWinchCoast(3,1/60)<3);
});

test('an idle taut recovery cable carries opposing load without powered reeling',()=>{
 assert.equal(recoveryCableTension(10,10,0),0);
 assert.equal(recoveryCableTension(10,12,-4),0); // slack never pushes a car
 assert.equal(recoveryCableTension(12,10,0),14400); // fixed idle spool
 assert.equal(recoveryCableTension(12,10,-2),16400); // pulling away increases load
 assert.equal(recoveryCableTension(12,10,2),12400); // moving toward guide reduces load
 assert.equal(recoveryCableTension(100,10,0),42000); // simulated rating
});
test('dual-winch motor command requires two connected lines and secured truck',()=>{
 const lines=[{connected:true},{connected:true}];
 assert.equal(canPowerBothRecoveryLines(lines,true),true);
 assert.equal(canPowerBothRecoveryLines([{connected:true},{connected:false}],true),false);
 assert.equal(canPowerBothRecoveryLines(lines,false),false);
});

test('camera angles are relative to the truck and the overhead camera is higher',()=>{
 const truck={x:0,z:0},vehicle={x:8,z:-12};
 assert.ok(cameraPresetPose('chase',truck,0,vehicle).position.z>0);
 assert.ok(cameraPresetPose('front',truck,0,vehicle).position.z<0);
 assert.ok(cameraPresetPose('left',truck,0,vehicle).position.x<0);
 assert.ok(cameraPresetPose('right',truck,0,vehicle).position.x>0);
 assert.ok(cameraPresetPose('top',truck,0,vehicle).position.y>cameraPresetPose('chase',truck,0,vehicle).position.y);
});
test('hook camera focuses vehicle and wide camera frames recovery center; zoom increases distance',()=>{
 const truck={x:10,z:-20},vehicle={x:-5,z:-50};
 const hook=cameraPresetPose('hook',truck,.4,vehicle),wide=cameraPresetPose('wide',truck,.4,vehicle);
 assert.equal(hook.target.x,vehicle.x);assert.equal(hook.target.z,vehicle.z);
 assert.equal(wide.target.x,(truck.x+vehicle.x)/2);assert.equal(wide.target.z,(truck.z+vehicle.z)/2);
 const large=cameraPresetPose('chase',truck,.4,vehicle,20),normal=cameraPresetPose('chase',truck,.4,vehicle,13);
 assert.ok(Math.hypot(large.position.x-truck.x,large.position.z-truck.z)>Math.hypot(normal.position.x-truck.x,normal.position.z-truck.z));
 for(const mode of ['chase','reverse','front','left','right','top','hook','wide']){
  const pose=cameraPresetPose(mode,truck,.7,vehicle);
  assert.ok([...Object.values(pose.position),...Object.values(pose.target)].every(Number.isFinite),mode);
 }
});

test('level 4 has a steep, visibly deep canyon cut directly beside road',()=>{
 const road=levelFourHeight(0,-63),bottom=levelFourHeight(-22,-63);
 assert.ok(Math.abs(road+.12)<.01,'road must stay flat at grade');
 assert.ok(road-bottom>17,'channel must drop over 17 metres under roadside');
 assert.ok(road-bottom<19,'channel is approximately 60 feet deep');
 assert.equal(LEVEL_FOUR_DEPTH_METRES,18);
 assert.ok(road-levelFourHeight(-11,-63)>7,'near road edge should descend sharply');
 assert.ok(Math.abs(levelFourHeight(-22,-63)-levelFourHeight(-27,-63))<2,'bottom is a narrow channel');
 assert.ok(levelFourHeight(-55,-63)>road+3,'far canyon wall must rise above road');
 assert.ok(levelFourHeight(-22,-128)>bottom+15,'ravine must taper away outside accident area');
 assert.equal(LEVEL_FOUR_STAGING.z,-49,'truck should spawn near canyon');
});
test('level 4 downslope acceleration pushes stranded truck toward the bottom',()=>{
 const bank=levelFourSlope(-9,-63),gravity=levelFourDownhillAcceleration(-9,-63);
 assert.ok(bank.x>1.0,'bank must have a substantial grade');
 assert.ok(gravity.x<-.1,'vehicle must accelerate downhill toward the west');
 assert.ok(Number.isFinite(gravity.z));
 for(const x of [-80,-35,-22,-18,-11,-5,0,8])
  for(const z of [-130,-100,-75,-63,-45,0])
   assert.ok(Number.isFinite(levelFourHeight(x,z)),'terrain must have no holes');
});

test('deep ravine recovery slope and road approach remain physically distinct',()=>{
 const road=levelFourHeight(-4,-76),lip=levelFourHeight(-8,-76),wall=levelFourHeight(-12,-76),floor=levelFourHeight(-22,-76);
 assert.ok(road-lip>0.3,'road shoulder must break into a drop');
 assert.ok(lip-wall>5,'near wall must have a steep fall');
 assert.ok(road-floor>17,'wreck rests at least 17 metres below the road');
 const gravity=levelFourDownhillAcceleration(-10,-76,.36);
 assert.ok(gravity.x<-.5,'gravity must resist uphill winching');
});


import {captureRecoverySave,parseRecoverySave,restoreRecoverySave} from './progressSave.js';
const checkpointVector=(x,y,z)=>({x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;}});
function checkpointFixture(){
 const marker=()=>({visible:false,position:checkpointVector(0,0,0)});
 return {jobIndex:4,type:{id:'rotator'},pos:checkpointVector(0,0,-61),vel:checkpointVector(0,0,0),yaw:0,
 pickPos:checkpointVector(-19,-.7,-76),pickVel:checkpointVector(0,0,0),pickYaw:-.18,pickRoll:1.2,
 secondary:{pos:checkpointVector(-22,-.4,-100),vel:checkpointVector(0,0,0),yaw:0,roll:0,active:false,mesh:{visible:false}},
 parkingBrake:true,riggersDeployed:true,boomDeployed:true,boomAngle:.5,boomSwing:0,boomExtension:1.2,
 liftDeployed:false,liftHeight:0,liftExtension:0,gridWidth:0,armsClosed:false,loaded:false,strapsOn:false,
 bedTilt:false,hook:false,hookPoint:0,hookRedirect:0,cableLength:14,autoLoad:false,autoUnload:false,
 dropoffArrived:false,dropoffComplete:false,winchSpeed:'fine',
 riggingAnchors:[{pos:null},{pos:null},{pos:null},{pos:checkpointVector(-9,.7,-69),marker:marker()},{pos:checkpointVector(-11,.8,-70),marker:marker()}],
 recoveryLines:[{connected:true,point:6,customPoint:{id:'custom',label:'CUSTOM HOOK',x:.8,y:.73,z:-1.6},redirect:3,secondRedirect:4,target:0,spool:28,motor:1,tension:3000},
 {connected:true,point:7,redirect:0,secondRedirect:0,target:0,spool:22,motor:-1,tension:900}],
 cameraMode:'orbit',cameraYaw:.5,cameraPitch:.3,presetYaw:0,presetPitch:0,zoom:15};
}
test('save preserves player placed anchors, custom tow point, and both cables',()=>{
 const save=captureRecoverySave({job:4,cash:1000},checkpointFixture());
 const fromStorage=parseRecoverySave(JSON.stringify(save),7);
 assert.ok(fromStorage);assert.equal(fromStorage.jobIndex,4);
 assert.equal(fromStorage.lines[0].customPoint.x,.8);
 assert.deepEqual(fromStorage.anchors[1],{x:-11,y:.8,z:-70});
 assert.equal(fromStorage.lines[0].secondRedirect,4);
 assert.equal(fromStorage.lines[1].connected,true);
});
test('resume restores positions, line tension settings, brakes without restarting motors',()=>{
 const saved=captureRecoverySave({job:4},checkpointFixture()),fresh=checkpointFixture();
 fresh.pos.set(5,0,5);fresh.pickPos.set(0,0,0);fresh.parkingBrake=false;
 fresh.recoveryLines[0].connected=false;fresh.riggingAnchors[3].pos=null;
 restoreRecoverySave(fresh,saved,checkpointVector);
 assert.deepEqual([fresh.pickPos.x,fresh.pickPos.z],[-19,-76]);
 assert.equal(fresh.parkingBrake,true);assert.equal(fresh.recoveryLines[0].connected,true);
 assert.equal(fresh.recoveryLines[0].motor,0);assert.equal(fresh.recoveryLines[1].motor,0);
 assert.equal(fresh.riggingAnchors[3].marker.visible,true);
 assert.ok(Math.abs(fresh.riggingAnchors[3].marker.position.y-.15)<1e-8);
});
test('invalid saved games are ignored rather than crashing startup',()=>{
 assert.equal(parseRecoverySave('{',7),null);
 const saved=captureRecoverySave({job:4},checkpointFixture());
 assert.equal(parseRecoverySave({...saved,version:2},7),null);
 assert.equal(parseRecoverySave({...saved,lines:[{...saved.lines[0],redirect:99},saved.lines[1]]},7),null);
});

test('deploying riggers engages parking brake automatically',()=>{
 assert.equal(parkingBrakeForRiggers(false,true),true);
 assert.equal(parkingBrakeForRiggers(true,true),true);
});
test('retracting riggers leaves parking brake engaged until manually released',()=>{
 assert.equal(parkingBrakeForRiggers(true,false),true);
 assert.equal(parkingBrakeForRiggers(false,false),false);
});
test('restoring a saved rigged recovery always engages parking brake',()=>{
 const saved=captureRecoverySave({job:4},checkpointFixture());
 saved.equipment.parkingBrake=false;
 saved.equipment.riggersDeployed=true;
 const fresh=checkpointFixture();
 fresh.parkingBrake=false;fresh.riggersDeployed=false;
 restoreRecoverySave(fresh,saved,checkpointVector);
 assert.equal(fresh.riggersDeployed,true);
 assert.equal(fresh.parkingBrake,true);
});

import {recoveryYawMoment,recoveryEyeSpeed,recoveryYawStep,recoveryGroundVelocity} from './gameRules.js';

test("front and rear eyes pivot oppositely; centered pull has no yaw",()=>{
 assert.ok(recoveryYawMoment({x:0,z:-1.85},{x:1,z:0},10000)>0);
 assert.ok(recoveryYawMoment({x:0,z:1.83},{x:1,z:0},10000)<0);
 assert.equal(recoveryYawMoment({x:0,z:-1.85},{x:0,z:-1},10000),0);
});

test("mirror corner hooks balance; unequal dual pulls rotate",()=>{
 const a=recoveryYawMoment({x:-.86,z:-1.65},{x:0,z:-1},24000),b=recoveryYawMoment({x:.86,z:-1.65},{x:0,z:-1},24000);
 assert.ok(a>0&&b<0&&Math.abs(a+b)<1e-8);
 assert.equal(recoveryYawStep(0,a+b,14,1/120,true),0);
 assert.ok(recoveryYawStep(0,a+b/2,14,1/120,true)>0);
});

test("rolled and rotated world-space eyes respond to the final redirect",()=>{
 const rolled={x:-.73,z:-1.85};
 assert.ok(recoveryYawMoment(rolled,{x:0,z:-1},10000)>0);
 assert.ok(recoveryYawMoment({x:1.85,z:0},{x:0,z:1},10000)>0);
 assert.ok(recoveryYawMoment(rolled,{x:0,z:1},10000)<0);
});

test("yaw and roll eye velocity change cable approach speed",()=>{
 const zero={x:0,y:0,z:0},front={x:0,y:0,z:-2},right={x:1,y:0,z:0};
 assert.equal(recoveryEyeSpeed(zero,front,right,.5),1);
 assert.equal(recoveryEyeSpeed(zero,front,right,-.5),-1);
 assert.equal(recoveryEyeSpeed(zero,{x:0,y:1,z:0},right,0,.5,0),-.5);
});

test("upright tires scrub sideways but preserve longitudinal motion",()=>{
 const u=recoveryGroundVelocity(2,3,0,0,.2),r=recoveryGroundVelocity(2,3,0,Math.PI/2,.2);
 assert.ok(u.x>0&&u.x<r.x&&r.x<2&&u.z===3);
 const t=recoveryGroundVelocity(3,2,Math.PI/2,0,.2);
 assert.ok(Math.abs(t.x-3)<1e-8&&t.z<2);
});

test("yaw response is mass-sensitive, time-step stable and bounded",()=>{
 const torque=30000,light=recoveryYawStep(0,torque,4,.1,true),heavy=recoveryYawStep(0,torque,14,.1,true);
 assert.ok(light>heavy&&heavy>0);
 let rate=0;for(let i=0;i<12;i++)rate=recoveryYawStep(rate,torque,14,1/120,true);
 assert.ok(Math.abs(rate-heavy)<1e-10);
 assert.equal(recoveryYawStep(0,1e9,1,.1,true),1.8);
 assert.ok(recoveryYawStep(.8,0,14,.2,false)<recoveryYawStep(.8,0,14,.2,true));
});

test("a sustained side pull aligns the front with the guide",()=>{
 let yaw=0,rate=0,x=0,z=0,vx=0,vz=0;const h=1/120;
 for(let i=0;i<1200;i++){
  const eye={x:1.85*Math.sin(yaw),z:-1.85*Math.cos(yaw)};
  const dx=20-x-eye.x,dz=-z-eye.z,d=Math.hypot(dx,dz),dir={x:dx/d,z:dz/d};
  rate=recoveryYawStep(rate,recoveryYawMoment(eye,dir,15000),12,h,true);
  yaw+=rate*h;vx+=dir.x*h;vz+=dir.z*h;
  const ground=recoveryGroundVelocity(vx,vz,yaw,0,h);
  vx=ground.x*Math.exp(-h);vz=ground.z*Math.exp(-h);x+=vx*h;z+=vz*h;
 }
 assert.ok(yaw>1.3&&yaw<2&&x>3&&Math.abs(rate)<.08);
});

import {sampleSurface,recoverySurfaceVelocity} from './terrainPhysics.js';

test("surface follows actual road, parking lot, gravel bay and grass footprints",()=>{
 assert.equal(sampleSurface(0,0,-19).name,'PAVEMENT');
 assert.equal(sampleSurface(0,9,-19).name,'PAVEMENT');
 assert.equal(sampleSurface(1,6,-42).name,'GRAVEL');
 assert.equal(sampleSurface(1,20,-42).name,'GRASS');
 assert.equal(sampleSurface(4,2,-76).name,'PAVEMENT');
});

test("ditch mud replaces gravel only inside the cut",()=>{
 assert.equal(sampleSurface(2,11,-28).name,'MUD');
 assert.equal(sampleSurface(2,7,-28).name,'GRAVEL');
 assert.equal(sampleSurface(2,11,0).name,'GRASS');
});

test("lake depth comes from the visible basin and not the entire mission",()=>{
 const deep=sampleSurface(4,-19,-76),shore=sampleSurface(4,-9,-76);
 assert.equal(deep.name,'SUBMERGED');
 assert.ok(deep.depth>1.2);
 assert.equal(shore.name,'MUD');
 assert.equal(shore.depth,0);
 assert.equal(sampleSurface(4,-19,-25).depth,0);
 assert.equal(sampleSurface(3,-18,-63).depth,0);
});

test("traction decreases and longitudinal drag increases from road to grass to mud to lake",()=>{
 const surfaces=[sampleSurface(4,0,-76),sampleSurface(4,20,-76),sampleSurface(4,-9,-76),sampleSurface(4,-19,-76)];
 const speeds=surfaces.map(s=>recoverySurfaceVelocity(0,3,0,0,1,s).z);
 for(let i=1;i<surfaces.length;i++){
  assert.ok(surfaces[i].traction<surfaces[i-1].traction);
  assert.ok(surfaces[i].drag>surfaces[i-1].drag);
  assert.ok(speeds[i]>0&&speeds[i]<speeds[i-1]);
 }
});

test("pavement to shoulder blends continuously without a speed discontinuity",()=>{
 const a=sampleSurface(3,4.99,-63),b=sampleSurface(3,5.01,-63);
 assert.ok(Math.abs(a.traction-b.traction)<.05);
 assert.ok(Math.abs(a.drag-b.drag)<.05);
});

test("submerged vehicles remain movable; opposite velocities damp symmetrically",()=>{
 const s=sampleSurface(4,-19,-76),h=1/120;
 let v=0,x=0;
 for(let i=0;i<1200;i++){v+=1.5*h;v=recoverySurfaceVelocity(v,0,Math.PI/2,0,h,s).x;x+=v*h;}
 assert.ok(x>4&&v>0&&v<1);
 const a=recoverySurfaceVelocity(2,3,.2,.9,.1,s),b=recoverySurfaceVelocity(-2,-3,.2,.9,.1,s);
 assert.ok(Math.abs(a.x+b.x)<1e-10&&Math.abs(a.z+b.z)<1e-10);
});

test("terrain drag is frame-rate independent and never creates motion",()=>{
 const s=sampleSurface(4,-19,-76);
 const a=recoverySurfaceVelocity(2,3,.5,0,.2,s);
 let b={x:2,z:3};
 for(let i=0;i<24;i++)b=recoverySurfaceVelocity(b.x,b.z,.5,0,1/120,s);
 assert.ok(Math.abs(a.x-b.x)<1e-10&&Math.abs(a.z-b.z)<1e-10);
 assert.deepEqual(recoverySurfaceVelocity(0,0,0,0,.2,s),{x:0,z:0});
});

test("each recovery target samples its own location and improves as it exits the lake",()=>{
 const deep=sampleSurface(4,-19,-76),bank=sampleSurface(4,-9,-76),road=sampleSurface(4,0,-76);
 assert.ok(deep.drag>bank.drag&&bank.drag>road.drag);
 assert.ok(deep.lateralGrip<bank.lateralGrip&&bank.lateralGrip<road.lateralGrip);
});

import {cableGeometry,cablePathSpeed,cableLoad,cableReelStep} from './cablePhysics.js';
const cp=(x,y=0,z=0)=>({x,y,z});
test('fixed redirects change direction and path length but not mechanical advantage',()=>{
 const g=cableGeometry([cp(0),cp(0,0,10),cp(10,0,10)]);
 assert.equal(g.distance,20);assert.equal(g.advantage,1);
 assert.deepEqual(g.force,{x:-1,y:0,z:0});
});
test('moving block has two supporting legs and uses twice the straight cable length',()=>{
 const g=cableGeometry([cp(0),cp(10),cp(0)],true);
 assert.equal(g.distance,20);assert.equal(g.advantage,1.9);
 assert.equal(g.force.x,-1.9);
});
test('moving block advantage falls with opposing leg angles',()=>{
 const g=cableGeometry([cp(-10),cp(0),cp(10)],true);
 assert.ok(Math.abs(g.advantage-.1)<1e-9);
 const angled=cableGeometry([cp(0),cp(10),cp(10,0,10)],true);
 assert.ok(angled.advantage>1&&angled.advantage<1.9);
});
test('two redirects and a moving block count every cable segment',()=>{
 const g=cableGeometry([cp(0),cp(3),cp(3,0,4),cp(6,0,4),cp(6,0,0)],true);
 assert.equal(g.distance,14);assert.ok(g.advantage>1);
});
test('slack cable has no tensile load; stretching and separation increase tension',()=>{
 assert.equal(cableLoad(19,20,10,42000).tension,0);
 const a=cableLoad(21,20,0,42000),b=cableLoad(21,20,2,42000),c=cableLoad(21,20,-2,42000);
 assert.equal(a.strain,5);assert.ok(b.tension>a.tension&&a.tension>c.tension);
 assert.equal(cableLoad(100,20,12,42000).tension,42000);
 assert.equal(cableLoad(100,20,12,42000).stalled,true);
});
test('long cable is more compliant than short cable under equal extension',()=>{
 assert.ok(cableLoad(11,10,0,42000).tension>cableLoad(41,40,0,42000).tension);
});
test('drum slows with load, stalls at rating, allows payout and resumes below rating',()=>{
 const reel=t=>cableReelStep(20,1,2,1,t,42000);
 assert.ok(reel(0)<reel(21000)&&reel(21000)<reel(41000));
 assert.equal(reel(42000),20);
 assert.ok(cableReelStep(20,-1,2,1,42000,42000)>20);
 assert.equal(cableReelStep(20,0,2,1,0,42000),20);
 assert.ok(reel(41000)<20);
});
test('reel bounds do not jump a connected cable and path speed is bounded on resume',()=>{
 assert.equal(cableReelStep(2,1,2,1,0,42000),2);
 assert.equal(cableReelStep(95,-1,2,1,0,42000),95);
 assert.equal(cablePathSpeed(20,null,1/120),0);
 assert.equal(cablePathSpeed(20,19,0),0);
 assert.equal(cablePathSpeed(20,19,.01),12);
 assert.equal(cablePathSpeed(20,21,.01),-12);
});
test('moving block trades cable travel for reduced target travel',()=>{
 const single=cableGeometry([cp(0),cp(9)]),doubled=cableGeometry([cp(0),cp(9),cp(0)],true);
 assert.equal(10-single.distance,1);assert.equal(20-doubled.distance,2);
});
test('moving block survives save and resume; old saves default to single line',()=>{
 const fixture=checkpointFixture();fixture.recoveryLines[0].doubled=true;
 const saved=captureRecoverySave({job:4},fixture);
 assert.equal(parseRecoverySave(JSON.stringify(saved),7).lines[0].doubled,true);
 const fresh=checkpointFixture();restoreRecoverySave(fresh,saved,checkpointVector);
 assert.equal(fresh.recoveryLines[0].doubled,true);assert.equal(fresh.recoveryLines[0].motor,0);
 assert.equal(fresh.recoveryLines[0].previousDistance,null);
 delete saved.lines[0].doubled;assert.ok(parseRecoverySave(saved,7));
 restoreRecoverySave(fresh,saved,checkpointVector);assert.equal(fresh.recoveryLines[0].doubled,false);
 saved.lines[0].doubled='yes';assert.equal(parseRecoverySave(saved,7),null);
});

import {firingFrequency,makeSoundWave,soundState,createGameAudio} from './gameAudio.js';
const soundFixture=()=>({type:{id:'rotator'},tools:['winch','boom','riggers'],vel:{x:0,z:0},pos:{x:0,z:0},yaw:0,throttle:0,
 parkingBrake:false,riggersDeployed:false,boomDeployed:false,boomAngle:.36,boomExtension:0,boomSwing:0,liftHeight:0,liftExtension:0,
 secondary:{active:false,roll:0},pickRoll:1.5,recoveryLines:[{connected:false,motor:0,tension:0,spool:20},{connected:false,motor:0,tension:0,spool:20}],
 cableLength:14,tension:0});
test('an airless lunar surface removes wind noise and marks the vacuum',()=>{
 const s=soundFixture();s.vel.x=9;s.vel.z=-9;
 const earth=soundState(s,null,.03,{drag:.36});
 s.airless=true;const moon=soundState(s,null,.03,{drag:.36});
 assert.ok(earth.wind>0&&earth.airless===false);
 assert.equal(moon.wind,0,'no air carries wind noise on the moon');assert.equal(moon.airless,true);
 assert.equal(moon.rpm,earth.rpm,'the engine note itself is unchanged');
});

test('diesel firing frequency follows engine rpm and cylinder count',()=>{
 assert.equal(firingFrequency(720,6),36);assert.equal(firingFrequency(1200,8),80);
 const s=soundFixture(),idle=soundState(s,null,.03,{drag:.36});
 s.throttle=1;s.vel.z=-9;const moving=soundState(s,idle.current,.03,{drag:.36});
 assert.ok(moving.rpm>idle.rpm&&moving.engineLoad>idle.engineLoad);
});
test('winch sound responds to real reel motion and load while parked',()=>{
 const s=soundFixture();s.parkingBrake=true;s.riggersDeployed=true;s.boomDeployed=true;s.recoveryLines[0].connected=true;
 const idle=soundState(s,null,.03,{drag:.36});s.recoveryLines[0].motor=1;s.recoveryLines[0].spool-=.06;s.recoveryLines[0].tension=35000;
 const moving=soundState(s,idle.current,.03,{drag:.36});
 assert.ok(moving.winchOn&&moving.reelSpeed>1&&moving.load>.8&&moving.rpm>idle.rpm);
 s.recoveryLines[0].stalled=true;s.recoveryLines[0].tension=42000;
 const stall=soundState(s,moving.current,.03,{drag:.36});
 assert.ok(stall.stalled&&stall.events.includes('strain')&&stall.reelSpeed===0);
});
test('hydraulic noise requires actual equipment motion and parking brake produces air event',()=>{
 const s=soundFixture();const before=soundState(s,null,.03,{drag:.36});
 s.parkingBrake=true;s.boomDeployed=true;s.boomAngle+=.02;
 const moving=soundState(s,before.current,.03,{drag:.36});
 assert.ok(moving.hydraulic>0&&moving.events.includes('air'));
 assert.equal(soundState(s,moving.current,.03,{drag:.36}).hydraulic,0);
});
test('terrain, reversing and metal engagement trigger appropriate audio state',()=>{
 const s=soundFixture();const initial=soundState(s,null,.03,{drag:.36});
 s.throttle=-.55;s.vel.z=2;s.recoveryLines[0].connected=true;
 const state=soundState(s,initial.current,.03,{name:'MUD',drag:1.8});
 assert.ok(state.reverse&&state.wet&&state.rough>initial.rough&&state.events.includes('metal'));
 assert.equal(soundState(s,state.current,.03,{drag:.36}).events.length,0);
});
test('a resumed or replaced simulation does not produce spurious hydraulic or engagement sounds',()=>{
 const s=soundFixture();const old=soundState(s,null,.03,{drag:.36});const replacement=soundFixture();
 replacement.riggersDeployed=true;replacement.boomAngle=.9;
 const next=soundState(replacement,old.current,.03,{drag:.36});
 assert.equal(next.hydraulic,0);assert.deepEqual(next.events,[]);
});
test('original sound waveforms are finite, bounded and deterministic',()=>{
 for(const name of ['diesel','noise','gravel','metal','heavy','air','strain']){
  const a=makeSoundWave(name,8000,.5),b=makeSoundWave(name,8000,.5);
  assert.equal(a.length,4000);assert.deepEqual(a,b);
  assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
  assert.ok(a.some(v=>Math.abs(v)>.1));
  assert.ok(Math.abs(a[0])<1e-9);assert.ok(Math.abs(a.at(-1))<1e-9);
 }
});
test('audio controller safely handles environments without Web Audio',()=>{
 const audio=createGameAudio();audio.unlock();audio.update(soundFixture(),.04,{drag:.36},.7,false,false);
 audio.silence();audio.close();audio.close();
});

test('audio graph initializes on unlock, mutes smoothly and closes its context',()=>{
 const prev=globalThis.AudioContext;
 let created=0,closed=0,starts=0;const params=[];
 const param=()=>({value:0,setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),threshold:param(),knee:param(),ratio:param(),connect(){},disconnect(){},start(){starts++;},stop(){}});
 class FakeAudio {
  constructor(){created++;this.state='suspended';this.sampleRate=8000;this.currentTime=0;this.destination=node();}
  createGain(){const n=node();params.push(n.gain);return n;}
  createDynamicsCompressor(){return node();}
  createBiquadFilter(){return node();}
  createBufferSource(){return node();}
  createOscillator(){return node();}
  createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData(){return data;}};}
  resume(){this.state='running';return Promise.resolve();}
  close(){closed++;this.state='closed';return Promise.resolve();}
 }
 globalThis.AudioContext=FakeAudio;
 try{
  const a=createGameAudio(),s=soundFixture();
  a.update(s,.04,{drag:.36},.7,false,false);assert.equal(created,0);
  a.unlock();assert.equal(created,1);assert.ok(starts>=10);
  a.update(s,.04,{drag:.36},.7,false,false);assert.ok(params[0].value>0);
  a.update(s,.04,{drag:.36},.7,true,false);assert.equal(params[0].value,0);
  a.update(s,.04,{drag:.36},.7,false,true);assert.equal(params[0].value,0);
  a.close();assert.equal(closed,1);
 }finally{if(prev===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=prev;}
});

import {rollbackDeck,rollbackPose,rollbackHeight,rollbackCanConnect,rollbackReady,rollbackStop,rollbackTravel} from './rollbackPhysics.js';
test('rollback slides rearward and lowers rear edge to ground',()=>{
 const a=rollbackDeck(0),b=rollbackDeck(1);
 assert.equal(a.angle,0);assert.ok(b.angle>0&&b.frontZ>a.frontZ&&b.rearZ>a.rearZ);
 assert.ok(b.rearY<.05&&b.frontY>b.rearY);
});
test('front axle climbs first and rear axle follows; reverse pitch mirrors',()=>{
 const d=rollbackDeck(1),z=d.rearZ,a=rollbackPose(d,z,.92),b=rollbackPose(d,z-2,.92);
 assert.ok(a.height>0&&a.pitch>0&&b.height>a.height);
 assert.equal(rollbackPose(d,z,.92,true).pitch,-a.pitch);
 assert.equal(rollbackHeight(d,d.rearZ+1),0);
});
test('rollback connection excludes side approaches and premature capture',()=>{
 const d=rollbackDeck(1),z=d.rearZ+2;
 assert.ok(rollbackCanConnect(d,0,z,0,.92));assert.ok(!rollbackCanConnect(d,2,z,0,.92));
 assert.ok(!rollbackCanConnect(d,0,z,1,.92));assert.ok(!rollbackCanConnect(d,0,d.rearZ-1,0,.92));
 assert.ok(!rollbackReady(d,0,z,0,.92));assert.ok(rollbackReady(d,0,rollbackStop(d),0,.92));
});
test('winch cannot pull a car beyond the deck stop into the cab',()=>{
 for(const t of [0,.5,1]){const d=rollbackDeck(t),z=rollbackTravel(d,d.rearZ+3,100);assert.equal(z,rollbackStop(d));assert.ok(z-d.frontZ>=3.18-1e-10);}
});
test('secured load follows deck during leveling',()=>{
 const a=rollbackDeck(1),b=rollbackDeck(0);
 const p=rollbackPose(a,rollbackStop(a),.92),q=rollbackPose(b,rollbackStop(b),.92);
 assert.ok(p.pitch>0);assert.equal(q.pitch,0);assert.equal(q.height,1.56);
});

import {supportReaction,supportState} from './supportPhysics.js';
test('truck reaction follows the first segment of a redirected line',()=>{const r=supportReaction([{x:0,y:0,z:0},{x:3,y:0,z:0},{x:3,y:0,z:4}],10000);assert.equal(r.x,10000);assert.equal(r.z,0);});
test('moving block return leg also loads truck',()=>{const r=supportReaction([{x:0,y:0,z:0},{x:5,y:0,z:0},{x:0,y:0,z:0}],10000,true);assert.equal(r.x,19000);});
test('opposed pulls cancel truck translation',()=>{const a=supportReaction([{x:0,y:0,z:0},{x:5,y:0,z:0}],10000),b=supportReaction([{x:0,y:0,z:0},{x:-5,y:0,z:0}],10000);assert.equal(supportState({x:a.x+b.x,y:0,z:0},1,true).ratio,0);});
test('riggers and dry terrain increase holding capacity',()=>{const f={x:80000,y:0,z:0};assert.equal(supportState(f,1,true).ax,0);assert.ok(supportState(f,.48,true).ax>0);assert.ok(supportState(f,1,false).ratio>supportState(f,1,true).ratio);});
test('upward reaction reduces grip and creep is bounded',()=>{const f={x:1e6,y:90000,z:0};assert.ok(supportState(f,1,true).ratio>supportState({...f,y:0},1,true).ratio);assert.equal(supportState(f,1,true).ax,.8);});

import {rollbackAligned,rollbackGroundLimit,rollbackApproachStep,rollbackCanUnhook} from './rollbackPhysics.js';
test('rollback approach uses actual lateral velocity, not automatic centering',()=>{
 const d=rollbackDeck(1),z=rollbackGroundLimit(d,.92)+4;
 const a=rollbackApproachStep(d,.6,z,.2,.92,0,-1,.1);
 assert.equal(a.x,.6);assert.equal(a.z,z-.1);
 const b=rollbackApproachStep(d,.6,z,.2,.92,-.2,-1,.1);
 assert.ok(Math.abs(b.x-.58)<1e-9);
});
test('misaligned wheels stop at ramp toe without snapping sideways; can unhook to reposition',()=>{
 const d=rollbackDeck(1),edge=rollbackGroundLimit(d,.92);
 const a=rollbackApproachStep(d,.6,edge+.05,.2,.92,0,-1,.1);
 assert.deepEqual(a,{x:.6,z:edge,blocked:true});
 assert.ok(!rollbackAligned(.1,.3,.92));assert.ok(rollbackAligned(.1,.05,.92));
 assert.ok(rollbackCanUnhook(d,edge,.92,true,true));
});
test('aligned wheels cross to ramp constraint and unhook requires all tires down and parked',()=>{
 const d=rollbackDeck(1),edge=rollbackGroundLimit(d,.92);
 assert.deepEqual(rollbackApproachStep(d,.1,edge+.05,0,.92,0,-1,.1),{x:.1,z:edge,blocked:false});
 assert.ok(!rollbackCanUnhook(d,edge-.01,.92,true,true));
 assert.ok(!rollbackCanUnhook(d,edge+1,.92,false,true));
 assert.ok(!rollbackCanUnhook(d,edge+1,.92,true,false));
 assert.ok(rollbackCanUnhook(d,edge+1,.92,true,true));
});
test('rollback captured offset persists in saves; old checkpoints default to centered',()=>{
 const f=checkpointFixture();Object.assign(f,{rollbackLoadX:.1,rollbackLoadYaw:.04,rollbackLoadZ:.08});
 const snapshot=captureRecoverySave({job:4},f),fresh=checkpointFixture();
 Object.assign(fresh,{rollbackLoadX:0,rollbackLoadYaw:0,rollbackLoadZ:0});
 restoreRecoverySave(fresh,snapshot,checkpointVector);
 assert.deepEqual([fresh.rollbackLoadX,fresh.rollbackLoadYaw,fresh.rollbackLoadZ],[.1,.04,.08]);
 delete snapshot.equipment.rollbackLoadX;delete snapshot.equipment.rollbackLoadYaw;delete snapshot.equipment.rollbackLoadZ;
 const older=checkpointFixture();restoreRecoverySave(older,snapshot,checkpointVector);
 assert.deepEqual([older.rollbackLoadX,older.rollbackLoadYaw,older.rollbackLoadZ],[0,0,0]);
});

import * as THREE from 'three';
import {BODY_PROFILES,loftGeometry,addVehicleShell,surfaceMap,waterNormalMap,reflectionSky,addRoadsideDetails} from './visualQuality.js';
test('sculpted shell profiles preserve original vehicle width and longitudinal attachment envelope',()=>{
 for(const kind of Object.keys(BODY_PROFILES)){
  const root=new THREE.Group();addVehicleShell(THREE,root,{kind,scale:1,color:0x335577});root.updateMatrixWorld(true);
  const hood=root.getObjectByName('sculpted hood'),cab=root.getObjectByName('tapered cabin');
  for(const part of [hood,cab]){
   const g=part.geometry,b=g.boundingBox;
   assert.ok(g.attributes.position.array.every(Number.isFinite));
   assert.ok(g.attributes.normal.array.every(Number.isFinite));
   assert.ok(b.min.x>=-1.01&&b.max.x<=1.01&&b.min.z>=-3.21&&b.max.z<=2.25,kind);
  }
  assert.ok(root.getObjectByName('raked windshield'));
 }
});
test('loft is closed and uses outward facing triangles',()=>{
 const g=loftGeometry(THREE,[[0,1,0,.8,1,.8],[1,1,0,.8,1,.8]]);
 const pos=g.attributes.position,index=g.index.array;
 const v=i=>new THREE.Vector3().fromBufferAttribute(pos,i);
 let signed=0;for(let j=0;j<index.length;j+=3)signed+=v(index[j]).dot(v(index[j+1]).cross(v(index[j+2])))/6;
 assert.ok(signed>0);
});
test('crossover has independent rear quarters and rear glazing, commercial cab retains lightbar',()=>{
 const suv=new THREE.Group(),rotator=new THREE.Group();
 addVehicleShell(THREE,suv,{kind:'suv',scale:.92,color:0xb8c6ce});
 addVehicleShell(THREE,rotator,{kind:'rotator',scale:1.13,color:0x5e68b0});
 assert.ok(suv.getObjectByName('crossover rear quarters'));assert.ok(suv.getObjectByName('sloping rear window'));
 assert.ok(rotator.getObjectByName('amber warning light'));assert.ok(!rotator.getObjectByName('crossover rear quarters'));
});
test('procedural material textures are deterministic and do not require a DOM',()=>{
 for(const kind of ['ground','steel','tire']){
  const a=surfaceMap(THREE,2,3,70,kind),b=surfaceMap(THREE,2,3,70,kind);
  assert.deepEqual(a.image.data,b.image.data);assert.equal(a.repeat.x,2);assert.ok(new Set(a.image.data).size>3);a.dispose();b.dispose();
 }
 const normal=waterNormalMap(THREE),sky=reflectionSky(THREE);assert.equal(normal.image.width,64);assert.equal(sky.mapping,THREE.EquirectangularReflectionMapping);normal.dispose();sky.dispose();
});
test('roadside detail uses three bounded instanced draw batches and deterministic placement',()=>{
 const scene=new THREE.Scene(),batch=addRoadsideDetails(THREE,scene,()=>0);
 assert.deepEqual(batch.map(o=>o.count),[56,168,320]);assert.ok(batch.every(o=>o.isInstancedMesh&&Number.isFinite(o.boundingSphere.radius)));
 const next=addRoadsideDetails(THREE,new THREE.Scene(),()=>0);
 assert.deepEqual(batch[0].instanceMatrix.array,next[0].instanceMatrix.array);
});

import {ditchGroundHeight,ditchContactPose,ditchGroundStep,groundCableDelta} from './ditchPhysics.js';
test('medium winch upward pull contributes only horizontal acceleration',()=>{
 const d=groundCableDelta({x:.6,y:.8,z:0},23500,2350,.1);
 assert.deepEqual(d,{x:.6,y:0,z:0});
 assert.deepEqual(groundCableDelta({x:0,y:1,z:0},32000,2350,.1),{x:0,y:0,z:0});
});
test('ditch extraction stays grounded even after sustained elevated winch pulls',()=>{
 let p={x:11,y:0,z:-28},v={x:0,y:0,z:0};const h=1/120,scale=1.06;
 for(let i=0;i<2400;i++){
  const delta=groundCableDelta({x:-.6,y:.8,z:0},16000,2350,h);
  v.x=(v.x+delta.x)*Math.exp(-2*h);v.y+=delta.y;
  p=ditchGroundStep(p,v,Math.PI/2,scale,h);
  assert.ok(Math.abs(p.y-ditchContactPose(p.x,p.z,Math.PI/2,scale).height)<1e-9);
  assert.ok(p.y<.05&&p.y>-.30);
 }
 assert.ok(p.x<5);
});
test('old floating checkpoint height and residual vertical speed cannot survive ground contact',()=>{
 const pose=ditchGroundStep({x:2,y:15,z:-28},{x:0,y:30,z:0},0,1.06,1/120);
 assert.ok(Math.abs(pose.y-(.04-.14*1.06))<1e-9);
 assert.equal(pose.pitch,0);assert.equal(pose.roll,0);
});
test('tire contact transitions continuously from ditch to shoulder and flat pavement',()=>{
 assert.ok(Math.abs(ditchGroundHeight(0,-28)-.04)<1e-9);
 assert.ok(Math.abs(ditchGroundHeight(7,-28)-.01)<1e-9);
 assert.ok(Math.abs(ditchGroundHeight(11,-28)+.105)<1e-9);
 const onRoad=ditchContactPose(0,-28,.5,1.06);
 assert.equal(onRoad.pitch,0);assert.equal(onRoad.roll,0);
 const a=ditchContactPose(5.01,-28,Math.PI/2,1.06),b=ditchContactPose(4.99,-28,Math.PI/2,1.06);
 assert.ok(Math.abs(a.height-b.height)<.01&&Math.abs(a.pitch-b.pitch)<.02);
});

import {wheelLiftMotionReady,wheelLiftLockReady} from './gameRules.js';
test('unloaded light and medium lift positioning works without parking brake while reversing slowly',()=>{
 for(const speed of [0,.1,1,2.3])assert.equal(wheelLiftMotionReady({speed,loaded:false,parkingBrake:false}),true);
 assert.equal(wheelLiftMotionReady({speed:2.31,loaded:false,parkingBrake:false}),false);
 assert.equal(wheelLiftMotionReady({speed:NaN,loaded:false,parkingBrake:false}),false);
});
test('captured lift requires parking brake and a stopped truck',()=>{
 assert.equal(wheelLiftMotionReady({speed:0,loaded:true,parkingBrake:false}),false);
 assert.equal(wheelLiftMotionReady({speed:.24,loaded:true,parkingBrake:true}),true);
 assert.equal(wheelLiftMotionReady({speed:.25,loaded:true,parkingBrake:true}),false);
});
test('closing or opening L-arms requires stationary parked truck',()=>{
 assert.equal(wheelLiftLockReady({speed:0,parkingBrake:false}),false);
 assert.equal(wheelLiftLockReady({speed:1,parkingBrake:true}),false);
 assert.equal(wheelLiftLockReady({speed:0,parkingBrake:true}),true);
});

import {standardWinchStep} from './cablePhysics.js';

test('a parked standard winch holds tension until the drum pays out',()=>{
 const line={distance:12,spool:11,pathSpeed:0,hold:true,motor:0,speed:2,seconds:.1,min:3};
 const holding=standardWinchStep(line);
 assert.equal(holding.spool,11);
 assert.ok(holding.tension>0);
 const payout=standardWinchStep({...line,motor:-1});
 assert.ok(payout.spool>11&&payout.tension<holding.tension);
 assert.deepEqual(standardWinchStep({...line,hold:false}),{spool:12,tension:0,strain:0,stalled:false});
});

import {wheelLiftStrapReady,wheelLiftTransportReady} from './gameRules.js';

test('wheel-lift transport requires a raised and strapped captured axle',()=>{
 const captured={loaded:true,armsClosed:true,strapped:true,height:.7};
 assert.equal(wheelLiftTransportReady({loaded:false}),true);
 assert.equal(wheelLiftTransportReady(captured),true);
 for(const change of [{armsClosed:false},{strapped:false},{height:.44}])
  assert.equal(wheelLiftTransportReady({...captured,...change}),false);
});

test('wheel-lift straps require captured tires, raised lift, and stationary parked truck',()=>{
 const ready={hasLift:true,deployed:true,loaded:true,armsClosed:true,height:.7,speed:0,parkingBrake:true};
 assert.equal(wheelLiftStrapReady(ready),true);
 for(const change of [{hasLift:false},{deployed:false},{loaded:false},{armsClosed:false},{height:.44},{speed:.25},{parkingBrake:false}])assert.equal(wheelLiftStrapReady({...ready,...change}),false);
});

import {rollbackHydraulicStep,rollbackRampReady,rollbackStowed,rollbackTransportReady,rollbackContactHeight,rollbackTieDownPath} from './rollbackPhysics.js';
test('rollback slide and tilt are separate momentary controls with lockout',()=>{
 let d=rollbackHydraulicStep(0,0,0,1,1,true);assert.deepEqual(d,{slide:0,tilt:0});
 d=rollbackHydraulicStep(0,0,1,0,2,true);assert.deepEqual(d,{slide:1,tilt:0});
 assert.equal(rollbackDeck(1,0).angle,0);
 d=rollbackHydraulicStep(1,0,0,1,1,true);assert.ok(d.tilt>.4&&d.tilt<1);
 assert.deepEqual(rollbackHydraulicStep(d.slide,d.tilt,0,0,2,true),d);
 assert.deepEqual(rollbackHydraulicStep(d.slide,d.tilt,-1,0,2,true),d);
 assert.deepEqual(rollbackHydraulicStep(1,0,0,1,2,false),{slide:1,tilt:0});
 assert.ok(rollbackRampReady(1,1));assert.ok(!rollbackRampReady(1,0));
});
test('manual stow and securement are required for transport',()=>{
 assert.ok(!rollbackTransportReady(1,1,true,true,false));assert.ok(!rollbackTransportReady(1,0,true,true,false));
 assert.ok(!rollbackTransportReady(0,0,true,false,false));assert.ok(!rollbackTransportReady(0,0,false,false,true));
 assert.ok(rollbackTransportReady(0,0,true,true,false));assert.ok(rollbackStowed(0,0));
});
test('rollback tires sit on deck instead of hovering',()=>{
 const d=rollbackDeck(0,0),pose=rollbackPose(d,rollbackStop(d),.92);
 assert.ok(Math.abs(rollbackContactHeight(pose,.92)+.14*.92-d.frontY)<1e-9);
});
test('each wheel strap crosses its tire and ends on the deck',()=>{
 for(const x of [-.98,.98])for(const z of [-1.5,1.5]){
  const path=rollbackTieDownPath(x,.56,z,.92);assert.equal(path.length,15);
  assert.equal(path[0].y,.125);assert.equal(path.at(-1).y,.125);assert.ok(path[7].y>.99);
  assert.ok(path[0].z<z&&path.at(-1).z>z);
 }
});
test('manual hydraulic positions survive a checkpoint and old bed saves migrate',()=>{
 const f=checkpointFixture();f.type.id='flatbed';Object.assign(f,{bedSlide:1,bedProgress:.42,bedTilt:true});
 const snap=captureRecoverySave({job:4},f),fresh=checkpointFixture();fresh.type.id='flatbed';
 restoreRecoverySave(fresh,snap,checkpointVector);assert.equal(fresh.bedSlide,1);assert.equal(fresh.bedProgress,.42);assert.equal(fresh.bedTiltControl,0);
 delete snap.equipment.bedSlide;delete snap.equipment.bedProgress;restoreRecoverySave(fresh,snap,checkpointVector);assert.equal(fresh.bedProgress,1);
});

import {rollbackCreepReady,rollbackBedContact,rollbackBedMotionBlocked,rollbackDamage,rollbackNetPay,ROLLBACK_CREEP_SPEED} from './rollbackPhysics.js';
test('empty disconnected ramp permits low-speed clearance but not with a load or cable',()=>{
 assert.ok(rollbackCreepReady(1,1,false,false,false));
 for(const state of [[0,0,false,false,false],[1,1,true,true,false],[1,1,false,false,true],[1,0,false,true,false]])assert.equal(rollbackCreepReady(...state),false);
 assert.ok(ROLLBACK_CREEP_SPEED*3.6<=4);
});
test('raising ramp into front overhang is blocked; forward clearance permits stow',()=>{
 const down=rollbackDeck(1,1),scale=.92,z=rollbackGroundLimit(down,scale)+1;
 assert.equal(rollbackBedContact(down,0,z,0,scale),0);
 let blocked=false;
 for(let i=1;i<=100;i++){
  const before=rollbackDeck(1,1-(i-1)/100),after=rollbackDeck(1,1-i/100);
  if(rollbackBedMotionBlocked(before,after,0,z,0,scale)){blocked=true;break;}
 }
 assert.ok(blocked);
 for(let i=1;i<=100;i++)assert.equal(rollbackBedMotionBlocked(rollbackDeck(1,1-(i-1)/100),rollbackDeck(1,1-i/100),0,z+2,0,scale),false);
 assert.equal(rollbackBedContact(rollbackDeck(1,0),4,z,0,scale),0);
});
test('ramp contact handles yaw and reverse-loaded vehicle footprints',()=>{
 const down=rollbackDeck(1,1),up=rollbackDeck(1,0),scale=.92;
 assert.ok(rollbackBedContact(up,0,down.rearZ+1.5,Math.PI,scale)>0);
 assert.equal(rollbackBedContact(up,0,down.rearZ+6,.4,scale),0);
});
test('damage costs are capped at payout and preserved in recovery checkpoints',()=>{
 assert.equal(rollbackDamage(0,750),75);assert.equal(rollbackDamage(725,750),750);
 assert.equal(rollbackNetPay(750,75),675);assert.equal(rollbackNetPay(750,900),0);
 const f=checkpointFixture();f.recoveryDamage=150;const snap=captureRecoverySave({job:4},f),fresh=checkpointFixture();
 restoreRecoverySave(fresh,snap,checkpointVector);assert.equal(fresh.recoveryDamage,150);
 delete snap.equipment.recoveryDamage;restoreRecoverySave(fresh,snap,checkpointVector);assert.equal(fresh.recoveryDamage,0);
});

import {SUPPORT_PADS,supportWrench,outriggerLoads,padContact,suspensionStep} from './supportPhysics.js';
import {cableRenderPoints} from './cablePhysics.js';
test('four equal pads carry static weight and high side pulls transfer load',()=>{
 const pads=SUPPORT_PADS.map(()=>({contact:true,traction:1}));
 const zero={x:0,y:0,z:0,mx:0,mz:0},base=outriggerLoads(zero,pads);
 assert.equal(base.count,4);assert.ok(base.loads.every(v=>v===23000*9.81/4));
 const w=supportWrench([cp(0,5,0),cp(10,5,0)],42000,false,cp(0),0),loaded=outriggerLoads(w,pads);
 assert.equal(w.mz,-210000);assert.ok(loaded.loads[1]>loaded.loads[0]);
 assert.ok(Math.abs(loaded.loads.reduce((a,b)=>a+b,0)-23000*9.81)<1e-6);
 assert.ok(loaded.ratio>0&&loaded.ratio<1);
});
test('opposing cable forces can still create moments and return leg counts',()=>{
 const a=supportWrench([cp(0,5,0),cp(10,5,0)],10000,false,cp(0),0);
 const b=supportWrench([cp(0,1,0),cp(-10,1,0)],10000,false,cp(0),0);
 assert.equal(a.x+b.x,0);assert.notEqual(a.mz+b.mz,0);
 const w=supportWrench([cp(0,1,0),cp(5,1,0),cp(0,1,0)],10000,true,cp(0),0);
 assert.equal(w.x,19000);
});
test('individual pad stroke detects unsupported ground and reduces grip',()=>{
 assert.equal(padContact(1,0).contact,true);assert.equal(padContact(3,0).contact,false);
 assert.equal(padContact(1,1).contact,false);
 const pads=SUPPORT_PADS.map(()=>({contact:true,traction:1})),w={y:0,mx:0,mz:0};
 const full=outriggerLoads(w,pads);pads[0].contact=false;pads[1].traction=.45;
 const partial=outriggerLoads(w,pads);assert.equal(partial.count,3);assert.equal(partial.loads[0],0);assert.ok(partial.grip<full.grip&&partial.ratio>=.65);
 const none=outriggerLoads(w,pads.map(()=>({contact:false,traction:1})));assert.equal(none.grip,0);assert.equal(none.count,0);assert.ok(none.ratio>=1);
});
test('chassis responds smoothly and returns to rest without overshooting',()=>{
 const zero={pitch:0,roll:0,heave:0},loaded=suspensionStep(zero,0,0,{lateral:1,longitudinal:.5,ratio:1},.1,true);
 assert.ok(loaded.roll<0&&loaded.pitch>0&&loaded.heave<0);
 let state=loaded;for(let i=0;i<120;i++)state=suspensionStep(state,0,0,null,1/60,false);
 assert.ok(Math.abs(state.roll)<1e-6&&Math.abs(state.pitch)<1e-6);
});
test('slack cable sags, taut cable straightens, and each redirect stays exact',()=>{
 const route=[cp(0,5,0),cp(8,5,0),cp(8,5,8)],loose=cableRenderPoints(route,20,0),tight=cableRenderPoints(route,16,42000);
 assert.equal(loose.length,17);assert.deepEqual(loose[0],route[0]);assert.deepEqual(loose[8],route[1]);assert.deepEqual(loose[16],route[2]);
 assert.ok(loose[4].y<4.9);assert.equal(tight[4].y,5);
 assert.ok(cableRenderPoints(route,30,0,()=>4.8)[4].y>=4.85-1e-9);
 assert.equal(cableRenderPoints([cp(0),cp(0,3),cp(1,3),cp(2,3),cp(3,3)],12,0).length,33);
});

import {steeringStep,brakeStep,chassisGrade,cameraGroundClearance} from './drivingPhysics.js';
import {wheelArchProfile,addIntegratedChassis} from './visualQuality.js';
test('heavy steering builds gradually and recenters rather than snapping',()=>{
 const a=steeringStep(0,1,1,4,.1,true);assert.ok(a>0&&a<.2);
 assert.ok(steeringStep(a,0,1,4,.1,true)<a);
 assert.ok(steeringStep(.4,1,1,20,1,true)<.4);
});
test('braking cannot reverse the truck or jitter around zero',()=>{
 assert.equal(brakeStep(.02,18,.01),0);assert.equal(brakeStep(-.02,18,.01),0);
 assert.ok(brakeStep(-2,18,.01)<0);
});
test('terrain tilt aligns with local heading and camera stays above terrain',()=>{
 const a=chassisGrade({x:.2,z:0},0),b=chassisGrade({x:.2,z:0},Math.PI/2);
 assert.ok(a.roll>0&&Math.abs(a.pitch)<1e-8);assert.ok(b.pitch>0&&Math.abs(b.roll)<1e-8);
 assert.equal(cameraGroundClearance({x:0,y:-18,z:0},()=>0).y,1.15);
 assert.equal(cameraGroundClearance({x:0,y:8,z:0},()=>0).y,8);
});
test('chassis rails and curved wheel arches replace the solid slab',()=>{
 for(const kind of ['rotator','flatbed','suv','pickup']){
  const body=new THREE.Group();addIntegratedChassis(THREE,body,{kind,scale:1,color:0x446688});
  assert.ok(body.getObjectByName('longitudinal chassis rail'));assert.ok(body.getObjectByName('front fender and rocker'));
  assert.ok(body.getObjectByName('differential housing'));assert.ok(!body.getObjectByName('frame'));
  body.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
 }
 assert.ok(wheelArchProfile(-1.55,-1.55)>.62+.48);
 assert.equal(wheelArchProfile(0,-1.55),.72);
});

import {ROTATOR_AXLES,rotatorArchBottom,addRotatorBody,detailRotatorRig} from './heavyRotatorModel.js';
test('dedicated rotator body has integrated cab, wheel pods and separate recovery compartments',()=>{
 const parent=new THREE.Group(),body=addRotatorBody(THREE,parent,{scale:1.13,color:0x5e68b0});
 for(const name of ['rotator contoured engine hood','rotator reinforced cab','integrated front fender','integrated recovery locker and rear fender','flush recovery compartment door','heavy grille surround','rear recovery crossmember','rotator amber lightbar lens'])assert.ok(body.getObjectByName(name),name);
 assert.ok(!body.getObjectByName('sculpted hood'));assert.deepEqual(ROTATOR_AXLES,[-1.55,1.55]);
 let meshes=0;body.traverse(o=>{if(o.geometry){meshes++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));}});
 assert.ok(meshes<150);
});
test('rotator wheel openings clear the tire crown and leave room for suspension',()=>{
 const k=1.13;
 for(const axle of ROTATOR_AXLES){
  assert.ok(rotatorArchBottom(axle,axle,k)>=(.62+.48)*k+.24);
  assert.equal(rotatorArchBottom(axle+1,axle,k),.74*k);
 }
 const body=new THREE.Group();addIntegratedChassis(THREE,body,{kind:'rotator',scale:k,color:0x5e68b0,railsOnly:true});
 assert.ok(body.getObjectByName('longitudinal chassis rail'));assert.ok(!body.getObjectByName('front fender and rocker'));
});
test('detailed rig preserves original pivot, sleeve and line head transforms',()=>{
 const recoveryStructure=new THREE.Group(),boomPivot=new THREE.Group(),boomTilt=new THREE.Group(),boomSleeve=new THREE.Group(),boomTip=new THREE.Group();
 recoveryStructure.add(boomPivot);boomPivot.add(boomTilt);boomTilt.add(boomSleeve,boomTip);
 boomPivot.position.set(0,2.16,1.13);boomTilt.rotation.x=-.72;boomSleeve.position.z=3.18;boomTip.position.set(0,.05,4.6);
 const before=boomTip.getWorldPosition(new THREE.Vector3()).toArray();
 detailRotatorRig(THREE,{recoveryStructure,boomPivot,boomTilt,boomSleeve,boomTip});
 assert.deepEqual(boomTip.getWorldPosition(new THREE.Vector3()).toArray(),before);
 assert.ok(recoveryStructure.getObjectByName('slew bearing'));assert.ok(boomTip.getObjectByName('grooved cable pulley'));
});

import {ROLLBACK_LENGTH} from './rollbackPhysics.js';
import {VEHICLE_MODEL_KINDS,fleetArchHeight,addFleetBody,detailMediumRig,detailCarrierDeck} from './fleetModels.js';
test('all six remaining fleet bodies have distinct geometry and finite attributes',()=>{
 for(const kind of VEHICLE_MODEL_KINDS){
  const root=addFleetBody(THREE,new THREE.Group(),{kind,scale:kind==='suv'?.92:1,color:0x446688});
  assert.equal(root.name,'dedicated '+kind+' body');
  assert.ok(root.getObjectByName(kind+' shaped hood'));assert.ok(root.getObjectByName('integrated front wheel housing'));
  let count=0;root.traverse(o=>{if(o.geometry){count++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));}});
  assert.ok(count<140,kind);
 }
});
test('fleet bodies have appropriate recovery and cargo equipment rather than shared slabs',()=>{
 const model=kind=>addFleetBody(THREE,new THREE.Group(),{kind,color:0x446688});
 assert.ok(model('medium').getObjectByName('flush wrecker locker door'));
 const flat=model('flatbed');assert.ok(flat.getObjectByName('rollback subframe rail'));assert.ok(flat.getObjectByName('carrier rear wheel guard'));assert.ok(!flat.getObjectByName('wrecker center equipment deck'));
 assert.ok(model('suv').getObjectByName('crossover rear hatch glass'));assert.ok(model('pickup').getObjectByName('pickup cargo floor'));assert.ok(model('delivery').getObjectByName('cargo locking rod'));
});
test('fleet fenders clear fixed axle locations and crossover fits deck tire envelope',()=>{
 for(const k of [.92,1,1.06,1.15])for(const axle of [-1.55,1.55])assert.ok(fleetArchHeight(axle,axle,k)>(.62+.48)*k);
 const suv=addFleetBody(THREE,new THREE.Group(),{kind:'suv',scale:.92});
 const arch=suv.getObjectByName('integrated front wheel housing').geometry.boundingBox;
 assert.ok(Math.max(Math.abs(arch.min.x),Math.abs(arch.max.x))<=1.275);
 const flat=addFleetBody(THREE,new THREE.Group(),{kind:'flatbed'});
 const rear=flat.getObjectByName('carrier rear wheel guard').geometry.boundingBox;
 assert.ok(rear.min.z<3.65&&rear.max.z>3.65&&rear.max.y<1.34);
});
test('carrier deck details and medium boom retain existing hydraulic transforms',()=>{
 const bed=new THREE.Mesh(new THREE.BoxGeometry(2.55,.22,ROLLBACK_LENGTH));bed.position.set(0,1.45,3.4);bed.rotation.x=.3;
 const before=bed.matrixWorld.clone();bed.updateMatrixWorld(true);const pose=bed.matrixWorld.clone();
 detailCarrierDeck(THREE,bed,ROLLBACK_LENGTH);bed.updateMatrixWorld(true);assert.ok(bed.matrixWorld.equals(pose));assert.ok(bed.getObjectByName('carrier cable spool'));
 const recoveryStructure=new THREE.Group(),boomPivot=new THREE.Group(),boomTilt=new THREE.Group(),boomTip=new THREE.Group();
 recoveryStructure.add(boomPivot);boomPivot.add(boomTilt);boomTilt.add(boomTip);boomPivot.position.set(0,2.16,1.13);boomTip.position.set(0,.05,3.25);
 const eye=boomTip.getWorldPosition(new THREE.Vector3());detailMediumRig(THREE,{recoveryStructure,boomPivot,boomTilt,boomTip});assert.ok(boomTip.getWorldPosition(new THREE.Vector3()).equals(eye));
});

import {siteConfig,siteHeight,siteSlope,siteSurface,bridgeGround,bridgeEdgeExceeded,constrainSiteTruck,siteRecoveryReady,checkpointSiteCompatible,createDispatchSite,SITE_REVISION,WOODLAND_SITE_INDEX,woodlandTrailCenter} from './dispatchSites.js';
test('terminal and bridge use independent heightfields, staging and surfaces',()=>{
 assert.equal(siteConfig(5).kind,'terminal');assert.equal(siteConfig(6).kind,'bridge');
 assert.equal(siteHeight(5,-13,-88),.04);assert.equal(sampleSurface(5,-13,-88).name,'ICE');assert.equal(sampleSurface(5,-19,-100).name,'PACKED SNOW');assert.ok(sampleSurface(5,-13,-88).traction<sampleSurface(5,-19,-100).traction);
 assert.equal(sampleSurface(5,8,-88).name,'CONCRETE');assert.equal(sampleSurface(6,0,-104).name,'BRIDGE DECK');
 assert.equal(siteHeight(6,0,-104),.04);assert.ok(bridgeGround(0,-104)<-5);
 assert.ok(siteHeight(6,10,-104)<-5);
});
test('bridge edge failure and truck limits leave a safe recovery route',()=>{
 assert.equal(bridgeEdgeExceeded(-5.75,-100),false);assert.equal(bridgeEdgeExceeded(-6.4,-100),true);
 const p={x:8,z:-110},v={x:3,z:1};constrainSiteTruck(6,p,v);assert.equal(p.x,4.85);assert.equal(v.x,0);assert.equal(v.z,1);
});
test('terminal requires freight bay and bridge requires distinct bays for both targets',()=>{
 const [a,b]=siteConfig(6).goals,vehicle=(p,roll=0)=>({pos:p,roll,active:true});
 assert.ok(siteRecoveryReady(5,vehicle(siteConfig(5).goals[0]),null));
 assert.ok(!siteRecoveryReady(5,vehicle({x:2,z:-88}),null));
 assert.ok(siteRecoveryReady(6,vehicle(a),vehicle(b)));
 assert.ok(!siteRecoveryReady(6,vehicle(a),vehicle(a)));
 assert.ok(!siteRecoveryReady(6,vehicle(a,.7),vehicle(b)));
 assert.ok(!siteRecoveryReady(6,vehicle(a),vehicle(b),true));
});
test('custom scenes contain actual site-specific mesh geometry and obstacles',()=>{
 const terminal=new THREE.Scene(),bridge=new THREE.Scene();
 const a=createDispatchSite(THREE,terminal,5),b=createDispatchSite(THREE,bridge,6);
 assert.equal(a.ground.name,'freight terminal concrete apron');assert.ok(a.obstacles.length>0);assert.ok(terminal.getObjectByName('freight warehouse'));
 assert.equal(b.ground.name,'elevated highway bridge deck');assert.ok(bridge.getObjectByName('bridge concrete pier'));assert.ok(bridge.getObjectByName('river beneath highway bridge'));
 for(const scene of [terminal,bridge])scene.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
});
test('pre-redesign lake and late job saves restart safely while early saves remain compatible',()=>{
 assert.ok(checkpointSiteCompatible({jobIndex:3}));assert.ok(!checkpointSiteCompatible({jobIndex:4}));
 assert.ok(!checkpointSiteCompatible({jobIndex:13}));assert.ok(checkpointSiteCompatible({jobIndex:6,siteRevision:SITE_REVISION}));
 assert.equal(captureRecoverySave({job:4},checkpointFixture()).siteRevision,SITE_REVISION);
});

import {rollHull,modelRollHull,rollContactOffset} from './rollContact.js';
test('roll support places tires, side and roof above the contact plane',()=>{
 const hull=rollHull([{x:-1,y:.15},{x:1,y:.15},{x:-1,y:2.5},{x:1,y:2.5},{x:0,y:1}]);
 for(let i=0;i<=180;i++){const a=i*Math.PI/180,offset=rollContactOffset(hull,a),bottom=Math.min(...hull.map(p=>offset+p.x*Math.sin(a)+p.y*Math.cos(a)));assert.ok(Math.abs(bottom-.008)<1e-8);}
 assert.ok(rollContactOffset(hull,Math.PI)>2.5);
});
test('actual model contact includes roof and tires, ignores hidden geometry, and clears at all roll angles',()=>{
 const root=new THREE.Group();
 addFleetBody(THREE,root,{kind:'delivery',scale:1.15});
 for(const x of [-1.06,1.06]){const tire=new THREE.Mesh(new THREE.CylinderGeometry(.552,.552,.368,24));tire.rotation.z=Math.PI/2;tire.position.set(x,.713,1.55);root.add(tire);}
 const hidden=new THREE.Mesh(new THREE.BoxGeometry(1,20,1));hidden.visible=false;root.add(hidden);
 root.position.set(3,5,-8);
 const hull=modelRollHull(THREE,root);
 assert.ok(hull.length>4);assert.ok(rollContactOffset(hull,2.66)>2.5);assert.ok(rollContactOffset(hull,Math.PI)<4);
 for(let i=0;i<100;i++){const a=i*Math.PI/99,shift=rollContactOffset(hull,a);assert.ok(hull.every(p=>shift+p.x*Math.sin(a)+p.y*Math.cos(a)>=.007999));}
});

import {TANDEM_HELPER,isSupportLine,lineLimit,tandemComplete,noteTandemUse,switchTandemControl,migrateJobIndex} from './tandemRecovery.js';
test('intro tandem uses separate winch limits and requires both powered cables',()=>{
 const s={tandemHelper:{},tandemUsed:[false,false]};
 assert.equal(lineLimit(s,0),42000);assert.equal(lineLimit(s,1),TANDEM_HELPER.limit);
 noteTandemUse(s.tandemUsed,0,1,2000);noteTandemUse(s.tandemUsed,1,0,5000);
 assert.ok(!tandemComplete(s.tandemUsed,true));
 noteTandemUse(s.tandemUsed,1,1,1500);assert.ok(tandemComplete(s.tandemUsed,true));
 assert.ok(!tandemComplete(s.tandemUsed,false));
});
test('switching tandem operators stops motors but preserves both cable connections and spool lengths',()=>{
 const s={tandemHelper:{},throttle:1,steer:.5,recoveryLines:[{connected:true,motor:1,spool:8},{connected:true,motor:-1,spool:12}]};
 switchTandemControl(s,1);assert.equal(s.tandemSelected,1);assert.equal(s.throttle,0);
 assert.ok(s.recoveryLines.every(l=>l.connected&&l.motor===0));assert.equal(s.recoveryLines[1].spool,12);
});
test('quarry is a separate dry site and older seven-job careers retain dispatch index',()=>{
 assert.equal(siteConfig(7).kind,'quarry');assert.equal(sampleSurface(7,0,-93).name,'COMPACTED GRAVEL');
 assert.equal(migrateJobIndex(13,7,8),14);assert.equal(migrateJobIndex(7,7,8),8);
 assert.equal(migrateJobIndex(7,8,8),7);
 const scene=new THREE.Scene();const site=createDispatchSite(THREE,scene,7);assert.ok(site.ground);assert.ok(scene.getObjectByName('quarry aggregate pile'));
});

import {controlledTruck,lineOwner,ownerHasCable,linePowerReady,makeHelperState,stepHelper,tandemContactBlocked} from './tandemRecovery.js';
import {steeringStep as tandemSteering,brakeStep as tandemBrake} from './drivingPhysics.js';
test('tandem control routes brakes and winches to the owning truck',()=>{
 const a=makeHelperState((x,y,z)=>new THREE.Vector3(x,y,z)),s={tandemHelper:{},helperState:a,tandemSelected:0,parkingBrake:false,boomDeployed:false,riggersDeployed:false,vel:new THREE.Vector3(),recoveryLines:[{connected:false,motor:0},{connected:true,motor:1,spool:12}]};
 assert.equal(lineOwner(s,1),a);assert.equal(linePowerReady(s,0),false);assert.equal(linePowerReady(s,1),true);assert.equal(ownerHasCable(s,0),false);assert.equal(ownerHasCable(s,1),true);
 assert.equal(switchTandemControl(s,1),true);assert.equal(controlledTruck(s),a);assert.equal(s.parkingBrake,true);assert.equal(s.recoveryLines[1].spool,12);
 a.vel.x=1;assert.equal(switchTandemControl(s,0),false);assert.equal(controlledTruck(s),a);
});
test('medium support drives, steers and brakes independently',()=>{
 const a=makeHelperState((x,y,z)=>new THREE.Vector3(x,y,z)),start=a.pos.clone(),surface={traction:.86,lateralGrip:.85,drag:.7};
 a.throttle=1;for(let i=0;i<120;i++)stepHelper(a,1/120,surface,1,0,tandemSteering,tandemBrake);
 assert.ok(a.pos.distanceTo(start)<1e-8);
 a.parkingBrake=false;a.steer=.7;for(let i=0;i<180;i++)stepHelper(a,1/120,surface,1,0,tandemSteering,tandemBrake);
 assert.ok(a.pos.distanceTo(start)>1);assert.ok(a.yaw>0);
 a.parkingBrake=true;a.throttle=0;for(let i=0;i<180;i++)stepHelper(a,1/120,surface,1,0,tandemSteering,tandemBrake);
 assert.ok(a.vel.length()<.001);
 assert.ok(tandemContactBlocked({x:6,z:0},{x:5,z:0},{x:0,z:0}));assert.ok(!tandemContactBlocked({x:4,z:0},{x:5,z:0},{x:0,z:0}));
});
test('tandem checkpoint restores support position and boom independently',()=>{
 const f=checkpointFixture();f.tandemHelper={};f.helperState=makeHelperState(checkpointVector);f.tandemUsed=[true,false];f.tandemSelected=1;f.helperState.pos.set(-8,.04,-97);f.helperState.yaw=.8;f.helperState.boomAngle=.66;f.helperState.boomExtension=1.4;
 const snap=captureRecoverySave({job:7,jobCount:8},f),fresh=checkpointFixture();fresh.tandemHelper={};fresh.helperState=makeHelperState(checkpointVector);
 restoreRecoverySave(fresh,parseRecoverySave(JSON.stringify(snap),8),checkpointVector);
 assert.equal(fresh.helperState.pos.x,-8);assert.equal(fresh.helperState.yaw,.8);assert.equal(fresh.helperState.boomExtension,1.4);assert.deepEqual(fresh.tandemUsed,[true,false]);
 assert.equal(controlledTruck(fresh),fresh.helperState);
 assert.equal(fresh.helperState.parkingBrake,true);
 assert.ok(fresh.recoveryLines.every(line=>line.motor===0));
});
test('a drive-ready tandem operator resumes stopped and older saves select truck A',()=>{
 const f=checkpointFixture();
 f.jobIndex=7;f.tandemHelper={};f.tandemSelected=1;f.tandemUsed=[false,false];
 Object.assign(f.recoveryLines[1],{connected:false,motor:0});
 f.helperState=makeHelperState(checkpointVector);
 Object.assign(f.helperState,{parkingBrake:false,boomDeployed:false,throttle:1,steer:.4});
 const snap=captureRecoverySave({job:7,jobCount:8},f);
 const fresh=checkpointFixture();fresh.tandemHelper={};fresh.helperState=makeHelperState(checkpointVector);
 Object.assign(fresh.helperState,{throttle:1,steer:.4,brake:1,boomControl:.2});
 restoreRecoverySave(fresh,snap,checkpointVector);
 assert.equal(controlledTruck(fresh),fresh.helperState);
 assert.equal(fresh.helperState.parkingBrake,false);
 assert.equal(fresh.helperState.boomDeployed,false);
 assert.deepEqual([fresh.helperState.throttle,fresh.helperState.steer,fresh.helperState.brake,fresh.helperState.boomControl],[0,0,0,0]);
 delete snap.tandemSelected;
 restoreRecoverySave(fresh,snap,checkpointVector);
 assert.equal(controlledTruck(fresh),fresh);
 assert.equal(fresh.helperState.parkingBrake,true);
});

import {tandemDriveBlock} from './tandemRecovery.js';
test('selecting unrigged truck B makes it immediately drivable from the real quarry spawn',()=>{
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),a=makeHelperState(V),s={tandemHelper:{},helperState:a,tandemSelected:0,pos:V(7,.04,-83),vel:V(),parkingBrake:false,boomDeployed:false,riggersDeployed:false,recoveryLines:[{connected:false,motor:0},{connected:false,motor:0}]};
 const start=a.pos.clone();assert.ok(switchTandemControl(s,1));assert.equal(controlledTruck(s),a);assert.equal(a.parkingBrake,false);assert.equal(tandemDriveBlock(s),'');assert.equal(s.parkingBrake,true);
 controlledTruck(s).throttle=1;
 for(let i=0;i<120;i++){const before=a.pos.clone();stepHelper(a,1/120,sampleSurface(7,a.pos.x,a.pos.z),1,0,tandemSteering,tandemBrake);constrainSiteTruck(7,a.pos,a.vel);assert.ok(!tandemContactBlocked(before,a.pos,s.pos));assert.ok(!tandemContactBlocked(before,a.pos,{x:-5,z:-99},4.3));}
 assert.ok(a.pos.distanceTo(start)>.5);assert.ok(s.pos.equals(V(7,.04,-83)));
 a.vel.set(0,0,0);a.parkingBrake=true;a.boomDeployed=true;s.recoveryLines[1].connected=true;assert.match(tandemDriveBlock(s),/disconnect/);
 assert.ok(switchTandemControl(s,0));assert.ok(switchTandemControl(s,1));assert.equal(a.parkingBrake,true);assert.equal(a.boomDeployed,true);
});

test('woodland requires an unloaded, disconnected truck at the trailhead',()=>{
 const finish={reached:true,loaded:false,strapped:false,hook:false,delivered:true};
 assert.equal(canCompleteJob('woodland',finish),true);
 for(const change of [{reached:false},{loaded:true},{strapped:true},{hook:true},{delivered:false}])
  assert.equal(canCompleteJob('woodland',{...finish,...change}),false);
});

test('woodland approach offers a higher dry line and a lower, slick line',()=>{
 const i=WOODLAND_SITE_INDEX;
 for(const z of [-84,-87,-90]){
  const center=woodlandTrailCenter(z),dry=siteSurface(i,center-2.5,z),wet=siteSurface(i,center+2.5,z);
  assert.equal(dry.name,'GRAVEL');
  assert.equal(wet.name,'RUTTED MUD');
  assert.ok(dry.traction-wet.traction>.25);
  assert.ok(dry.lateralGrip-wet.lateralGrip>.25);
  assert.ok(siteHeight(i,center-2.5,z)-siteHeight(i,center+2.5,z)>.35);
  assert.ok(siteHeight(i,center+1.2,z)<siteHeight(i,center+2.5,z));
 }
 const bog=(offset,z)=>siteSurface(i,woodlandTrailCenter(z)+offset,z).bog;
 assert.ok(bog(2.5,-87)>.68);
 assert.ok(bog(2.5,-82)<.38&&bog(2.5,-92)<.38);
 assert.equal(bog(-2.5,-87),0);
});

test('woodland approach leaves both vehicle corridors and the recovery pad passable',()=>{
 const i=WOODLAND_SITE_INDEX,config=siteConfig(i);
 const scene=new THREE.Scene(),{obstacles}=createDispatchSite(THREE,scene,i);
 for(let z=-97;z<=-77;z+=.25){
  for(const offset of [-2.5,2.5]){
   const x=woodlandTrailCenter(z)+offset,{x:crossfall,z:grade}=siteSlope(i,x,z);
   assert.ok(Math.hypot(crossfall,grade)<.27);
   assert.ok(siteSurface(i,x,z).traction>=.5);
   assert.ok(obstacles.every(o=>Math.hypot(x-o.x,z-o.z)>o.r+2.2),`clear lane at ${x}, ${z}`);
  }
 }
 assert.deepEqual([config.start,config.target,config.goals[0]],[{x:8,z:-72},{x:21,z:-104},{x:8,z:-67,r:4.2}]);
 assert.equal(siteSurface(i,13,-101).name,'GRAVEL');
 assert.equal(siteSurface(i,config.target.x,config.target.z).name,'MUD');
 assert.equal(checkpointSiteCompatible({jobIndex:i,siteRevision:1},9),true);
});

test('expanding the campaign preserves the dispatch within older career loops',()=>{
 assert.equal(migrateJobIndex(15,8,9),16);
 assert.equal(migrateJobIndex(13,7,9),15);
 const fixture=checkpointFixture();
 fixture.jobIndex=8;fixture.type={id:'offroad'};fixture.woodlandExtracted=true;
 const checkpoint=captureRecoverySave({job:8,jobCount:9},fixture);
 const parsed=parseRecoverySave(JSON.stringify(checkpoint),9);
 assert.equal(parsed.jobIndex,8);
 assert.equal(parsed.career.selected,'offroad');
 assert.equal(parsed.equipment.woodlandExtracted,true);
});

test('recovery saves retain temporary anchor strength and disconnect obsolete fixed routes',()=>{
 const fixture=checkpointFixture();
 fixture.riggingAnchors[3].capacity=14000;
 fixture.riggingAnchors[3].ballast=true;
 fixture.recoveryLines[1].redirect=1;
 const saved=parseRecoverySave(JSON.stringify(captureRecoverySave({job:4},fixture)),9);
 const restored=checkpointFixture();
 restoreRecoverySave(restored,saved,checkpointVector);
 assert.equal(restored.riggingAnchors[3].capacity,14000);
 assert.equal(restored.riggingAnchors[3].ballast,true);
 assert.equal(restored.recoveryLines[0].connected,true);
 assert.equal(restored.recoveryLines[1].connected,false);
 assert.equal(restored.recoveryLines[1].redirect,0);
});

test('jackknife checkpoints retain the fifth-wheel state without mutating the saved baseline',()=>{
 const sim=checkpointFixture();
 sim.late={coupled:true,splitNoted:false};
 const career={jobCount:17};
 const baseline=captureRecoverySave(career,sim);
 sim.late.coupled=false;
 sim.late.splitNoted=true;
 assert.equal(baseline.equipment.late.coupled,true);
 const saved=captureRecoverySave(career,sim),fresh=checkpointFixture();
 fresh.late={coupled:true,splitNoted:false};
 restoreRecoverySave(fresh,saved,checkpointVector);
 assert.equal(fresh.late.coupled,false);
 fresh.late.coupled=true;
 assert.equal(saved.equipment.late.coupled,false);
});

test('stronger casualty side grip resists lateral pull without slowing straight rolling',()=>{
 const surface={lateralGrip:.8,drag:.75};
 const standard=recoverySurfaceVelocity(1,-1,0,0,.2,surface);
 const heavier=recoverySurfaceVelocity(1,-1,0,0,.2,surface,1.85);
 assert.ok(heavier.x<standard.x*.5);
 assert.equal(heavier.z,standard.z);
});

 test('Urban Wrecker checkpoints preserve specialist mission state',()=>{
 const fixture=checkpointFixture();fixture.type.id='urban';
 fixture.ext={snapshot:()=>({kind:'urban-clearance',strikes:1,failed:false})};
 const saved=parseRecoverySave(JSON.stringify(captureRecoverySave({job:4},fixture)),7);
 assert.ok(saved);assert.equal(saved.career.selected,'urban');
 const fresh=checkpointFixture();fresh.type.id='urban';let received;
 fresh.ext={restore:v=>{received=v;}};restoreRecoverySave(fresh,saved,checkpointVector);
 assert.deepEqual(received,{kind:'urban-clearance',strikes:1,failed:false});
 delete saved.specialist;restoreRecoverySave(fresh,saved,checkpointVector);assert.equal(received,undefined);
 });
import {cableOverloadStep,cableParted,tipOverStep,truckTipped,TIP_WARNING,addDispatchDamage} from './gameRules.js';
import {dispatchObjectives,objectiveProgress} from './dispatchObjectives.js';

test('dispatch checklist follows the tow and flatbed sequence',()=>{
 const tow=dispatchObjectives('tow',{});
 assert.deepEqual(tow.map(step=>step.id),['capture','secure','deliver']);
 assert.equal(objectiveProgress(tow).current,0);
 const loaded=dispatchObjectives('tow',{loaded:true,strapped:true});
 assert.deepEqual(loaded.map(step=>step.done),[true,true,false]);
 assert.equal(objectiveProgress(loaded).next.id,'deliver');
 const flatbed=dispatchObjectives('flatbed',{rampReady:true,loaded:true});
 assert.deepEqual(flatbed.map(step=>step.done),[true,true,false,false,false]);
});

test('a finished later milestone clears the steps before it',()=>{
 const heavy=dispatchObjectives('heavy',{reached:true});
 assert.deepEqual(heavy.map(step=>step.done),[true,true,true,true]);
 assert.equal(objectiveProgress(heavy).complete,true);
 const partial=dispatchObjectives('heavy',{hooked:true});
 assert.deepEqual(partial.map(step=>step.done),[true,true,false,false]);
});

test('the heavy checklist asks for riggers, a line, righting and the zone',()=>{
 const idle=dispatchObjectives('heavy',{parked:true,riggers:true,boom:true,lines:1});
 assert.deepEqual(idle.map(step=>step.done),[true,true,false,false]);
 assert.equal(objectiveProgress(idle).next.label,'Winch the casualty back onto its wheels');
 const upright=dispatchObjectives('heavy',{upright:true});
 assert.deepEqual(upright.map(step=>step.done),[true,true,true,false]);
});

test('unknown dispatch kinds fall back to a short rig and move checklist',()=>{
 const steps=dispatchObjectives('bridge',{lines:1});
 assert.deepEqual(steps.map(step=>step.id),['rig','zone']);
 assert.equal(steps[0].done,true);
 assert.equal(objectiveProgress(steps).current,1);
 assert.deepEqual(dispatchObjectives('bridge',{}).length,2);
});

test('cables wear above 95% of their rating and cool down below it',()=>{
 assert.equal(cableOverloadStep(0,39900,42000,1),0);
 assert.equal(cableOverloadStep(0,30000,42000,1),0);
 assert.ok(cableOverloadStep(0,42000,42000,1)>0);
 assert.ok(cableOverloadStep(0,44100,42000,1)>cableOverloadStep(0,42000,42000,1));
 assert.ok(cableOverloadStep(.4,30000,42000,.5)<.4);
 assert.equal(cableOverloadStep(.1,30000,42000,1),0);
 assert.equal(cableOverloadStep(0,NaN,42000,1),0);
 assert.equal(cableOverloadStep(0,42000,0,1),0);
});

test('a sustained full-load pull parts the cable within seconds',()=>{
 let wear=0;
 for(let i=0;i<240&&!cableParted(wear);i++)wear=cableOverloadStep(wear,42000,42000,1/120);
 assert.equal(cableParted(wear),true);
 assert.equal(cableParted(.99),false);
});

test('a rig tips only when the load holds its support past the limit',()=>{
 assert.equal(tipOverStep(0,1.35,1,false),0);
 assert.equal(tipOverStep(0,1,1,true),0);
 assert.ok(tipOverStep(0,1.35,1,true)>TIP_WARNING);
 assert.ok(tipOverStep(.8,.9,1,true)<.8);
 assert.equal(truckTipped(tipOverStep(0,1.35,1,true)),false);
 let risk=0;
 for(let i=0;i<240&&!truckTipped(risk);i++)risk=tipOverStep(risk,1.35,1/120,true);
 assert.equal(truckTipped(risk),true);
 assert.equal(tipOverStep(0,NaN,1,true),0);
});

test('repair damage is added in dollars and never exceeds the dispatch pay',()=>{
 assert.equal(addDispatchDamage(0,225,800),225);
 assert.equal(addDispatchDamage(700,225,800),800);
 assert.equal(addDispatchDamage(100,50,800),150);
 assert.equal(addDispatchDamage(-50,10,100),10);
 assert.equal(addDispatchDamage(0,-10,100),0);
});

import {rockImpactDamage,pitGrip,sunkInPit,ROCK_STRIKE_MIN_SPEED,ROCK_STRIKE_MAX_DAMAGE} from './siteHazards.js';
import {RAVINE_SINKHOLES,ravineSinkholeDepth} from './levelFourTerrain.js';
import {steeringStep as quickerSteering} from './drivingPhysics.js';

test('a fast rock strike costs damage and a slow nudge does not',()=>{
 assert.equal(rockImpactDamage(0),0);
 assert.equal(rockImpactDamage(ROCK_STRIKE_MIN_SPEED),0);
 assert.ok(rockImpactDamage(6)>0);
 assert.ok(rockImpactDamage(20)>rockImpactDamage(8));
 assert.ok(rockImpactDamage(20)<=ROCK_STRIKE_MAX_DAMAGE);
 assert.equal(rockImpactDamage(NaN),0);
});

test('a sinkhole lowers the ravine floor and holds a slow rig',()=>{
 for(const hole of RAVINE_SINKHOLES){
  assert.ok(ravineSinkholeDepth(hole.x,hole.z)>1.8);
  assert.ok(levelFourHeight(hole.x,hole.z)<levelFourHeight(hole.x+hole.r+2,hole.z)-1.4);
  assert.equal(ravineSinkholeDepth(hole.x+hole.r+2,hole.z),0);
 }
 assert.equal(pitGrip(0),1);
 assert.ok(pitGrip(2)<.3);
 assert.equal(sunkInPit(2.4,0),true);
 assert.equal(sunkInPit(2.4,3),false);
 assert.equal(sunkInPit(.2,.2),false);
});

test('steering reaches more lock sooner',()=>{
 assert.ok(quickerSteering(0,1,1,10,.1,false)>.3);
 assert.ok(quickerSteering(0,1,1,0,.25,false)>=.6);
 assert.ok(quickerSteering(.4,1,1,20,1,true)<.4);
});

import {anchorSetProgress,effectiveAnchorCapacity,anchorSlip as digInSlip} from './temporaryAnchors.js';
test('anchor dig-in starts at 35 percent, sets once under load, and reduces slip',()=>{
 assert.equal(effectiveAnchorCapacity(20000,0),7000);
 let p=0;
 for(let i=0;i<120;i++)p=anchorSetProgress(p,1/120,false);
 assert.equal(p,1);assert.equal(effectiveAnchorCapacity(20000,p),20000);
 assert.ok(anchorSetProgress(0,.2,true)>anchorSetProgress(0,.2,false));
 assert.ok(digInSlip(10000,effectiveAnchorCapacity(20000,0),0,.1).distance>0);
 assert.equal(digInSlip(10000,effectiveAnchorCapacity(20000,1),0,.1).distance,0);
});
test('rotator line capacities differ but helper retains separate rating',()=>{
 const s={type:{id:'rotator'}};
 assert.equal(lineLimit(s,0),36000);assert.equal(lineLimit(s,1),48000);
 const tandem={...s,tandemHelper:{}};
 assert.equal(lineLimit(tandem,1),TANDEM_HELPER.limit);
});
test('anchor dig-in checkpoint retains partial setting and travel; legacy anchors remain set',()=>{
 const f=checkpointFixture();f.riggingAnchors[3].setProgress=.42;f.riggingAnchors[3].travel=.17;
 const saved=captureRecoverySave({job:4},f),fresh=checkpointFixture();
 restoreRecoverySave(fresh,saved,checkpointVector);
 assert.equal(fresh.riggingAnchors[3].setProgress,.42);
 assert.equal(fresh.riggingAnchors[3].travel,.17);
 delete saved.anchorSetup[0].setProgress;delete saved.anchorSetup[0].travel;
 restoreRecoverySave(fresh,saved,checkpointVector);
 assert.equal(fresh.riggingAnchors[3].setProgress,1);
 assert.equal(fresh.riggingAnchors[3].travel,0);
});

import {sideSlipYawMoment,recoveryTruckSlipYawRate} from './gameRules.js';
test('side-slip feedback responds to perpendicular velocity and reverses sign',()=>{
 const direction={x:0,z:1};
 assert.equal(sideSlipYawMoment({x:0,z:2},direction,36000),0);
 const left=sideSlipYawMoment({x:1,z:0},direction,36000);
 const right=sideSlipYawMoment({x:-1,z:0},direction,36000);
 assert.ok(left<0);assert.equal(left,-right);
 assert.equal(sideSlipYawMoment({x:1,z:0},direction,0),0);
 assert.equal(sideSlipYawMoment({x:NaN,z:0},direction,36000),0);
});
test('truck yaw is limited and planted outriggers resist lateral feedback',()=>{
 const feedback=sideSlipYawMoment({x:1,z:0},{x:0,z:1},36000);
 const firm=recoveryTruckSlipYawRate(feedback,1,.2,true);
 const slick=recoveryTruckSlipYawRate(feedback,.3,.9,true);
 assert.ok(Math.abs(firm)>0);assert.ok(Math.abs(slick)>Math.abs(firm));
 assert.ok(Math.abs(recoveryTruckSlipYawRate(1e6,0,2,true))<=.12);
 assert.equal(recoveryTruckSlipYawRate(0,.3,.9,true),0);
 assert.equal(recoveryTruckSlipYawRate(-feedback,1,.2,true),-firm);
 assert.ok(Math.abs(firm)<Math.abs(recoveryTruckSlipYawRate(feedback,1,.2,false)));
});

import {rollbackCenteringForce,rollbackLeadingTiresOnRamp} from './rollbackPhysics.js';
test('rollback centering is gentle, symmetric and inactive without supported tires or winching',()=>{
 const d=rollbackDeck(1,1),scale=.92,edge=rollbackGroundLimit(d,scale);
 assert.equal(rollbackLeadingTiresOnRamp(d,.12,edge+.1,0,scale),false);
 assert.equal(rollbackLeadingTiresOnRamp(d,.12,edge-.1,0,scale),true);
 assert.equal(rollbackLeadingTiresOnRamp(d,0,edge-.01,.12,scale),false,'one leading tire still beyond the ramp');
 assert.equal(rollbackLeadingTiresOnRamp(d,.6,edge-.25,0,scale),false,'tire outside bed width');
 assert.equal(rollbackLeadingTiresOnRamp(d,0,d.frontZ,0,scale),false,'leading tires beyond front stop');
 assert.equal(rollbackCenteringForce(.12,false,true),0);
 assert.equal(rollbackCenteringForce(.12,true,false),0);
 assert.ok(rollbackCenteringForce(.12,true,true)<0);
 assert.equal(rollbackCenteringForce(-.12,true,true),-rollbackCenteringForce(.12,true,true));
 assert.ok(Math.abs(rollbackCenteringForce(.12,true,true))<.1);
 assert.ok(!rollbackAligned(.6,0,scale),'assist never overrides alignment gate');
});

import {softFirstContactScale,softContactStep} from './vehicleContact.js';
test('soft cable contact starts at 35 percent and reaches full force after 250 ms',()=>{
 assert.equal(softFirstContactScale(0),.35);
 assert.equal(softFirstContactScale(.25),1);
 assert.ok(Math.abs(softFirstContactScale(.125)-.675)<1e-9);
 let age=0,previous=0;
 for(let i=0;i<31;i++){
  const step=softContactStep(age,true,1/120);
  assert.ok(step.scale>=previous-1e-12&&step.scale<=1);
  age=step.age;previous=step.scale;
 }
 assert.equal(age,.25);assert.equal(softContactStep(age,true,1/120).scale,1);
});
test('slack or disconnected cable restarts soft contact; independent lines keep independent ages',()=>{
 const a=softContactStep(.25,true,.01),b=softContactStep(0,true,.01);
 assert.equal(a.scale,1);assert.equal(b.scale,.35);
 const slack=softContactStep(a.age,false,.01);
 assert.deepEqual(slack,{age:0,scale:0});
 assert.equal(softContactStep(slack.age,true,.01).scale,.35);
 assert.equal(softContactStep(undefined,true,.01).scale,.35);
});
