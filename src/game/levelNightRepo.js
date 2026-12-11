// Level: Night Repo Grab. Light wheel-lift, dark lot, sleeping owner.
// Drive in quietly, hook the car and leave before the clock runs out.
// Everything specific to this level lives here; the game only calls the hooks below.
import {kit,sceneryCar,createLevelHud,clamp} from './levelKit.js';

export const NIGHT_TIME_LIMIT=300;      // seconds on the clock
export const NIGHT_QUIET_SPEED=3.2;     // m/s: faster than this near the house is noisy
export const NIGHT_BUMP_ALERT=28;       // alert added by hitting something
export const NIGHT_BUMP_TIME=6;         // seconds lost for hitting something
export const NIGHT_WAKE_TIME=45;        // seconds lost when the owner wakes up once
export const NIGHT_HOUSE={x:19,z:-18};
const NEAR_HOUSE=22;

// Alert change per second for the current noise. Negative means the lot is quiet and calming down.
export function nightNoiseRate({speed,throttle,hydraulic,distanceToHouse}){
 if(distanceToHouse>NEAR_HOUSE)return -5;
 let rate=0;
 if(speed>NIGHT_QUIET_SPEED)rate+=(speed-NIGHT_QUIET_SPEED)*5;
 if(Math.abs(throttle)>.65)rate+=4;
 if(hydraulic)rate+=3;
 return rate>0?rate:-5;
}
// One alert step. First time the meter fills the owner wakes (time penalty); the second time the job is lost.
export function nightAlertStep(state,rate,dt){
 const next={...state,alert:clamp(state.alert+rate*dt,0,100)};
 if(next.alert>=100){
  next.strikes=state.strikes+1;
  if(next.strikes>=2){next.failed='The owner caught you. Mission lost - open MENU and restart the job.';}
  else{next.time=state.time-NIGHT_WAKE_TIME;next.alert=50;next.event='OWNER WOKE UP! -'+NIGHT_WAKE_TIME+' seconds. Stay quiet or you lose the job.';}
 }
 return next;
}
export const nightBump=state=>({...state,alert:clamp(state.alert+NIGHT_BUMP_ALERT,0,100),time:state.time-NIGHT_BUMP_TIME});

const job={
 name:'Night Repo Grab',x:8.05,z:-18,pay:1500,kind:'tow',truck:'light',vehicle:'suv',weight:1.5,
 brief:'It is night and the owner is asleep. Sneak into the lot, hook the marked SUV with the wheel-lift and tow it to the depot before the clock runs out. Slow down near the house, and do not hit cones, bins or parked cars. Noise wakes the owner: once costs 45 seconds, twice loses the job.'
};
const site={kind:'night',sky:0x04070d,start:{x:0,z:7},goals:[{x:0,z:23,r:3.85}],bounds:{minX:-36,maxX:34,minZ:-62,maxZ:40}};

let props=[],lastBuilt=null;
function buildSite(T,scene){
 const {box,make,mat,flat}=kit(T,scene);
 props=[];const obstacles=[];
 const ground=make('night ground',new T.PlaneGeometry(260,260),mat(0x1b2418,1),0,0,-10);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 // Access road from the depot yard up to the repo lot.
 flat('depot yard asphalt',[22,.03,24],[0,.01,19],0x2c3033);
 flat('access road asphalt',[9,.03,52],[2,.012,-14],0x2f3438);
 for(let z=34;z>-34;z-=6)flat('road centre dash',[.14,.02,2.6],[2,.03,z],0xb9b49a);
 // Chain-link fence along the east side with a gate gap.
 for(let z=-36;z<=-4;z+=4)box('fence post',[.1,2,.1],[14.5,1,z],0x59626a);
 box('fence mesh north',[.04,1.6,17],[14.5,1.2,-28.5],0x3a4046,scene,{transparent:true,opacity:.55});
 // The owner's house: window and porch light show how close you are to waking them.
 box('owner house',[8,3.4,7],[NIGHT_HOUSE.x+4.5,1.7,NIGHT_HOUSE.z],0x4a4140);
 box('owner house roof',[8.8,.35,7.8],[NIGHT_HOUSE.x+4.5,3.55,NIGHT_HOUSE.z],0x2b2625);
 const windowMat=new T.MeshStandardMaterial({color:0x201a10,emissive:0xffc766,emissiveIntensity:0,roughness:.4});
 make('owner bedroom window',new T.PlaneGeometry(1.7,1.1),windowMat,NIGHT_HOUSE.x+.45,2,NIGHT_HOUSE.z-1.4).rotation.y=-Math.PI/2;
 // Visible stall lines and a lit entry threshold make the target lot readable at night.
 for(let x=-1.35;x<=9.5;x+=2.68)flat('parking stall stripe',[.09,.015,5.5],[x,.034,-18],0x9b9e91);
 flat('parking lot apron',[17,.023,16],[5,.013,-18],0x34383a);
 box('porch step',[2.2,.18,1.1],[19.0,.09,-18],0x686361);
 box('house fascia',[.16,.22,7.8],[19.15,3.45,-18],0x746b61);
 // Parked decoy cars in the lot. The marked car is the far stall at x = 8.05.
 const decoys=[[0,0x7a2c2c],[2.65,0x3b5d79],[5.35,0x8a8d8f]];
 for(const [x,color] of decoys){
  sceneryCar(T,scene,{x,z:-18,yaw:0,color,name:'parked car'});
  obstacles.push({x,z:-18,r:1.1,label:'parked car'});
 }
 // Cones and a bin that rattle if bumped.
 const cone=(x,z)=>{
  const g=new T.Group();g.name='traffic cone';g.position.set(x,0,z);scene.add(g);
  make('cone body',new T.ConeGeometry(.28,.7,12),mat(0xe0742c,.7),0,.35,0,g);
  box('cone base',[.6,.05,.6],[0,.03,0],0x1c1c1c,g);
  props.push({mesh:g,x,z,r:.45});obstacles.push({x,z,r:.45,label:'cone'});
 };
 cone(5.3,-24.5);cone(2.4,-23.5);cone(10.4,-23.8);
 const bin=new T.Group();bin.name='trash bin';bin.position.set(11.2,0,-26);scene.add(bin);
 box('bin body',[.9,1.1,.8],[0,.55,0],0x2f5a3c,bin);
 props.push({mesh:bin,x:11.2,z:-26,r:.7});obstacles.push({x:11.2,z:-26,r:.7,label:'bin'});
 // Street lamps: pool of light, poles are solid.
 for(const [x,z] of [[-6,-8],[-6,-28],[13,-9]]){
  box('street lamp pole',[.18,5.6,.18],[x,2.8,z],0x555d63);
  const lamp=make('street lamp head',new T.SphereGeometry(.28,10,8),new T.MeshStandardMaterial({color:0xfff0c8,emissive:0xffd890,emissiveIntensity:1.6}),x,5.7,z);lamp.castShadow=false;
  obstacles.push({x,z,r:.3,label:'lamp post'});
 }
 lastBuilt={ground,obstacles,waterNormal:null,windowMat};
 return lastBuilt;
}

function createRuntime(T,scene,host,s,ctx){
 const built=lastBuilt;
 const hud=createLevelHud(host);
 // Darken everything: moon-blue sky, low fill light, then add lamps and headlights.
 scene.background=new T.Color(0x04070d);scene.fog=new T.Fog(0x04070d,24,95);scene.environmentIntensity=.06;
 scene.traverse(o=>{
  if(o.isHemisphereLight){o.intensity=.50;o.color.set(0x6f86b8);o.groundColor.set(0x141a12);}
  if(o.isDirectionalLight){o.intensity=.42;o.color.set(0x7d93c8);}
 });
 const lamps=[[-6,-8],[-6,-28],[13,-9]].map(([x,z])=>{const l=new T.PointLight(0xffd9a0,90,30,2);l.position.set(x,5.6,z);scene.add(l);return l;});
 const porch=new T.PointLight(0xffc766,0,26,2);porch.position.set(NIGHT_HOUSE.x-1,2.6,NIGHT_HOUSE.z-1.4);scene.add(porch);
 const heads=[-.7,.7].map(x=>{
  const l=new T.SpotLight(0xfff4dc,520,46,.5,.55,1.6);l.position.set(x,1.1,-2.5);
  l.target.position.set(x*.4,.4,-22);s.truck.add(l,l.target);return l;
 });
 const timeBar=hud.bar('TIME','#e6b84f'),alertBar=hud.bar('OWNER ALERT','#d9534f');
 let state={time:NIGHT_TIME_LIMIT,alert:0,strikes:0,failed:false};
 let started=false,bumpCooldown=0,notified=0;
 const say=text=>{ctx.notify(text);};
 const fail=text=>{
  state.failed=text;s.siteFailed=true;s.winch=false;s.winchOut=false;say('MISSION FAILED: '+text);
 };
 const startPos=s.pos.clone();
 say('NIGHT REPO: find the marked SUV in the far stall, hook it quietly and bring it to the depot. Clock starts when you move.');
 return {
  update(s,h){
   hud.syncMenu();
   if(s.jobDone){hud.set('NIGHT REPO GRAB',['Car delivered. Job complete.']);timeBar.set(state.time/NIGHT_TIME_LIMIT,'done');alertBar.set(state.alert/100);return;}
   if(state.failed){
    s.parkingBrake=true;s.throttle=0;s.vel.set(0,0,0);s.siteFailed=true;
    hud.set('NIGHT REPO GRAB',['MISSION FAILED',state.failed]);return;
   }
   if(!started&&(Math.abs(s.throttle)>.05||s.pos.distanceTo(startPos)>.5))started=true;
   if(started){
    state.time-=h;
    const house=Math.hypot(s.pos.x-NIGHT_HOUSE.x,s.pos.z-NIGHT_HOUSE.z);
    const hydraulic=Math.abs(s.liftControl)>.1||Math.abs(s.liftHydraulicY)>.1||Math.abs(s.liftExtendControl)>.1;
    const rate=nightNoiseRate({speed:s.vel.length(),throttle:s.throttle,hydraulic,distanceToHouse:house});
    const next=nightAlertStep(state,rate,h);
    if(next.event){say(next.event);delete next.event;}
    state=next;
    bumpCooldown=Math.max(0,bumpCooldown-h);
    if(bumpCooldown===0)for(const p of props.concat(built.obstacles)){
     const d=Math.hypot(s.pos.x-p.x,s.pos.z-p.z),dCar=s.loaded?Math.hypot(s.pickPos.x-p.x,s.pickPos.z-p.z):Infinity;
     if(d<p.r+1.4+.08||dCar<p.r+1.0){
      state=nightBump(state);bumpCooldown=1.5;
      if(p.mesh){p.mesh.rotation.z=1.3;p.mesh.position.y=.25;}
      say('BUMP! '+(p.label?'You hit a '+p.label:'You knocked something over')+'. -'+NIGHT_BUMP_TIME+' seconds and noise.');break;
     }
    }
    if(state.alert>=100&&!state.failed){
     state=nightAlertStep(state,0,0);
     if(state.event){say(state.event);delete state.event;}
    }
    if(state.failed)fail(state.failed);
    else if(state.time<=0){state.time=0;fail('Time is up. The owner is awake and the car is gone.');}
   }
   built.windowMat.emissiveIntensity=clamp((state.alert-35)/65,0,1)*2.2;
   porch.intensity=state.alert>70?80:0;
   timeBar.set(state.time/NIGHT_TIME_LIMIT,Math.max(0,Math.ceil(state.time))+' s');
   alertBar.set(state.alert/100,state.alert<35?'asleep':state.alert<70?'stirring':'AT THE WINDOW');
   hud.set('NIGHT REPO GRAB',[s.loaded?(s.strapsOn?'Tow to the depot. Keep it slow.':'Raise the lift and strap the tires.'):'Hook the marked SUV (far stall).','Wakes: '+state.strikes+' of 2']);
  },
  snapshot(){return {kind:'night',time:Math.ceil(state.time),alert:Math.round(state.alert),strikes:state.strikes,started,failed:state.failed||false};},
  restore(v){if(v?.kind!=='night')return;state={time:clamp(Number.isFinite(v.time)?v.time:NIGHT_TIME_LIMIT,0,NIGHT_TIME_LIMIT),alert:clamp(Number.isFinite(v.alert)?v.alert:0,0,100),strikes:clamp(Number.isInteger(v.strikes)?v.strikes:0,0,2),failed:typeof v.failed==='string'?v.failed:false};started=v.started===true;bumpCooldown=1.5;},
  interceptComplete(){return false;},
  reset(){
   state={time:NIGHT_TIME_LIMIT,alert:0,strikes:0,failed:false};started=false;bumpCooldown=0;
   for(const p of props){p.mesh.rotation.z=0;p.mesh.position.y=0;}
   startPos.copy(s.pos);
  },
  dispose(){hud.dispose();}
 };
}
export const nightRepoLevel={job,site,buildSite,createRuntime};
