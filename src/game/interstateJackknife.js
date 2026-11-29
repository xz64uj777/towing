// Level 11. Jackknifed tractor-trailer on a closed interstate.
// The fifth wheel is a spring pin: a light tug stays coupled, a firm split releases it.
export const LEVEL=11;
export const TRACTOR_MASS=8,TRAILER_MASS=14,FORCE_SCALE=1350;
export const TRACTOR_REAR=2.05,TRAILER_NOSE=4.4,TRAILER_YAW=-1.15;
export const PIN_SLACK=.4,PIN_STIFFNESS=11000,PIN_RELEASE=1.55,PIN_DAMP=5000;
export const TRACTOR={x:-2.2,z:-104,yaw:.08,roll:Math.PI/2};
export const GOALS=[
 {x:-11.1,z:-104,r:3.9},
 {x:11,z:-100,r:4.3}
];
export const START={x:10.4,z:-118};
const BOUNDS={minX:-15.4,maxX:15.4,minZ:-130,maxZ:-60};
export function pointFrom(x,z,yaw,along){
 return {x:x+Math.sin(yaw)*along,z:z-Math.cos(yaw)*along};
}
export function foldAngle(a,b){
 return Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)));
}
export function trailerSpawn(tractor=TRACTOR){
 const fifth=pointFrom(tractor.x,tractor.z,tractor.yaw,-TRACTOR_REAR);
 return pointFrom(fifth.x,fifth.z,TRAILER_YAW,-TRAILER_NOSE);
}
const trailer=trailerSpawn();
export const job={
 name:'Interstate Semi Jackknife',level:LEVEL,x:TRACTOR.x,z:TRACTOR.z,yaw:TRACTOR.yaw,roll:TRACTOR.roll,
 pay:6500,kind:'heavy',truck:'rotator',weight:TRACTOR_MASS,vehicle:'delivery',color:0x1d4e89,span:1.15,
 second:{x:trailer.x,z:trailer.z,yaw:TRAILER_YAW,roll:Math.PI/2,weight:TRAILER_MASS,color:0xd5dbe2,scale:1.02,span:2.55,vehicle:'delivery'},
 brief:'A jackknifed tractor and trailer are blocking the highway. Pull them apart until the fifth wheel releases, upright both, and winch each one onto a shoulder so the lanes are clear. Past the guardrail fails the call.'
};
export const site={
 kind:'interstate',sky:0xb7c4cf,hideDepot:true,start:START,goals:GOALS,bounds:BOUNDS
};
export const height=()=>.04;
export function surface(x){
 if(Math.abs(x)<8.4)return {name:'PAVEMENT',traction:.96,lateralGrip:.94,drag:.38,depth:0};
 if(Math.abs(x)<13.6)return {name:'SHOULDER',traction:.84,lateralGrip:.8,drag:.62,depth:0};
 return {name:'EMBANKMENT',traction:.45,lateralGrip:.4,drag:1.4,depth:0};
}
export const leftHighway=p=>Math.abs(p.x)>15.7||p.z<-129.2||p.z>-58.5;
const inBay=(goal,pos,roll)=>Math.abs(roll)<.28&&Math.hypot(pos.x-goal.x,pos.z-goal.z)<goal.r;
export const OBJECTIVE='Separate the fifth wheel, right the cab and trailer, then pull each onto its marked shoulder.';
export function jackknifeObjective(s){
 if(s.siteFailed)return 'Recovery failed. Open Menu to restart.';
 if(s.late?.coupled)return OBJECTIVE;
 if(Math.abs(s.pickRoll)>=.28||Math.abs(s.secondary.roll)>=.28)return 'Fifth wheel released. Right the cab and trailer in either order.';
 const cab=inBay(GOALS[0],s.pickPos,s.pickRoll);
 const trailer=inBay(GOALS[1],s.secondary.pos,s.secondary.roll);
 if(cab&&trailer)return 'Both units are on their shoulders.';
 if(cab)return 'Cab clear. Winch the trailer into the blue shoulder zone.';
 if(trailer)return 'Trailer clear. Winch the cab into the green shoulder zone.';
 return 'Both upright. Pull the cab to green and the trailer to blue.';
}
export function recoveryReady(primary,secondary,late){
 return !!late&&!late.coupled&&inBay(GOALS[0],primary.pos,primary.roll)&&!!secondary?.pos&&inBay(GOALS[1],secondary.pos,secondary.roll);
}
export function createState(){return {coupled:true,splitNoted:false};}
export function step(s,dt){
 const state=s.late;
 if(!state?.coupled||!s.secondary?.active){
  if(leftHighway(s.pickPos)||(s.secondary?.active&&leftHighway(s.secondary.pos)))return {fail:'RECOVERY FAILED: A unit left the highway. MENU → RESTART JOB.'};
  return {};
 }
 const fifth=pointFrom(s.pickPos.x,s.pickPos.z,s.pickYaw,-TRACTOR_REAR);
 const pin=pointFrom(s.secondary.pos.x,s.secondary.pos.z,s.secondary.yaw,TRAILER_NOSE);
 let dx=pin.x-fifth.x,dz=pin.z-fifth.z,gap=Math.hypot(dx,dz);
 if(gap<1e-4){dx=1;dz=0;gap=1e-4;}
 const nx=dx/gap,nz=dz/gap,stretch=gap-PIN_SLACK;
 if(stretch>PIN_RELEASE){
  state.coupled=false;
  const notice=state.splitNoted?null:'FIFTH WHEEL RELEASED. Upright both units and pull each one onto an open shoulder.';
  state.splitNoted=true;
  return {notice};
 }
 if(stretch>0){
  const rel=(s.pickVel.x-s.secondary.vel.x)*nx+(s.pickVel.z-s.secondary.vel.z)*nz;
  const force=Math.min(36000,PIN_STIFFNESS*stretch)-Math.max(-12000,Math.min(12000,rel*PIN_DAMP));
  const scale=dt/FORCE_SCALE;
  s.pickVel.x+=nx*force*scale/TRACTOR_MASS;s.pickVel.z+=nz*force*scale/TRACTOR_MASS;
  s.secondary.vel.x-=nx*force*scale/TRAILER_MASS;s.secondary.vel.z-=nz*force*scale/TRAILER_MASS;
 }
 if(leftHighway(s.pickPos)||leftHighway(s.secondary.pos))return {fail:'RECOVERY FAILED: A unit left the highway. MENU → RESTART JOB.'};
 return {};
}
function material(T,color,roughness=.88,metalness=.05){return new T.MeshStandardMaterial({color,roughness,metalness});}
function addBox(T,scene,name,size,pos,color,roughness){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),material(T,color,roughness));
 mesh.name=name;mesh.position.set(pos[0],pos[1],pos[2]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
export function dress(T,tractor,trailer){
 tractor.traverse(o=>{if(o.name==='delivery cargo body')o.visible=false;});
 addBox(T,tractor,'fifth wheel plate',[1.15,.1,1.05],[0,1.52,1.55],0x2a3034,.6);
 addBox(T,tractor,'tractor rear deck',[1.7,.16,1.35],[0,1.38,1.35],0x24384a,.7);
 addBox(T,trailer,'semi trailer body',[2.42,2.45,9.05],[0,2.2,.15],0xe7edf2,.72);
 addBox(T,trailer,'trailer upper rail',[2.5,.08,9.05],[0,3.46,.15],0xb7c2cc,.5);
 for(const wheel of trailer.userData.wheels??[])wheel.position.z=wheel.position.z<0?-.35:3.25;
}
export function create(T,scene){
 const asphalt=material(T,0x3e4448,.94,.02);
 const ground=addBox(T,scene,'interstate highway pavement',[34,.16,78],[0,-.04,-96],0x3e4448,.96);
 ground.material=asphalt;
 addBox(T,scene,'left paved shoulder',[6,.02,74],[-12,.05,-96],0x5c584e,.95);
 addBox(T,scene,'right paved shoulder',[6,.02,74],[12,.05,-96],0x5c584e,.95);
 for(let z=-128;z<=-64;z+=7)addBox(T,scene,'lane dash',[.16,.02,2.4],[0,.07,z],0xe6e2d2,.6);
 for(const x of [-4.1,4.1])for(let z=-128;z<=-64;z+=7)addBox(T,scene,'lane dash',[.14,.02,2.2],[x,.07,z],0xe6e2d2,.6);
 for(const x of [-8.15,8.15])addBox(T,scene,'edge line',[.12,.02,72],[x,.075,-96],0xf2f0e6,.55);
 const obstacles=[];
 for(const side of [-1,1])for(let z=-126;z<=-64;z+=6){
  addBox(T,scene,'guardrail post',[.16,.78,.16],[side*14.7,.42,z],0x8d9394,.55);
  if(z%12===0)addBox(T,scene,'guardrail beam',[.12,.16,6],[side*14.55,.72,z],0xc5c8c4,.45);
  obstacles.push({x:side*14.7,z,r:.4});
 }
 for(const z of [-127,-63]){
  addBox(T,scene,'lane closure barricade',[10,.28,.28],[0,1.05,z],0xe5b84a,.55);
  obstacles.push({x:0,z,r:1.15});
 }
 for(let i=0;i<6;i++){
  const mark=addBox(T,scene,'jackknife skid',[.18,.015,2.2],[-1.2+i*.55,.08,-103+i*.35],0x2a2e30,.7);
  mark.rotation.y=-.7+i*.05;
 }
 for(const goal of GOALS){
  addBox(T,scene,'shoulder recovery bay',[goal.r*1.5,.02,.18],[goal.x,.08,goal.z-goal.r*.5],0x49dc77,.5);
  addBox(T,scene,'shoulder recovery bay',[.16,.02,goal.r*1.4],[goal.x-goal.r*.45,.08,goal.z],0x49dc77,.5);
 }
 addBox(T,scene,'dropped trailer door',[1.3,.16,2.4],[4.2,.2,-97.2],0xc5ced6,.6);
 return {ground,obstacles};
}
