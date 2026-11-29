// Level 13. Car hung on an upper-deck parapet.
// The heavy rotator's swinging boom or the medium wrecker's fixed boom can lift it.
// The parapet blocks a drag-in until the nose is lifted. Columns and back-wall beams fail the call.
export const LEVEL=13;
export const CAR_MASS=1.6;
export const DECK_Y=4.2;
export const HANG_X=.55,EDGE_FAIL=1.55,HANG_PITCH=-.78,LIFT_PITCH=-.18;
export const GOAL={x:-5.4,z:-90,r:3.2};
export const START={x:-7.2,z:-104};
export const COLUMNS=[
 {x:-11.2,z:-104,r:.62,base:DECK_Y,top:8.6},
 {x:-11.2,z:-90,r:.62,base:DECK_Y,top:8.6},
 {x:-11.2,z:-76,r:.62,base:DECK_Y,top:8.6}
];
const BOUNDS={minX:-12.6,maxX:-1.5,minZ:-114,maxZ:-70};
export const mediumHookCounts=true;
export const job={
 name:'Parking Garage Hang-Off',level:LEVEL,x:HANG_X,z:GOAL.z,yaw:Math.PI/2,roll:0,
 pay:4600,kind:'heavy',truck:'rotator',trucks:['rotator','medium'],weight:CAR_MASS,vehicle:'suv',color:0xc0392b,scale:.92,
 brief:'A car is hanging off the upper deck. Raise the boom and lift the nose clear of the parapet, then set it down in the bay. The heavy rotator or the medium wrecker can make this lift. Swinging into a column or a back-wall beam fails the call.'
};
export const site={kind:'garage',sky:0x9aa3ab,hideDepot:true,start:START,goals:[GOAL],bounds:BOUNDS};
const inBay=(pos,roll)=>Math.abs(roll)<.28&&Math.hypot(pos.x-GOAL.x,pos.z-GOAL.z)<GOAL.r;
export function recoveryReady(primary,_secondary,late){
 return !!late?.lifted&&!late.failed&&Math.abs(late.pitch)<.22&&inBay(primary.pos,primary.roll);
}
export function createState(){return {pitch:HANG_PITCH,pitchVel:0,lifted:false,liftNoted:false,failed:false};}
export function boomStrikesStructure(tip,columns=COLUMNS){
 if(!tip)return false;
 if(columns.some(c=>Math.hypot(tip.x-c.x,tip.z-c.z)<c.r+.4&&tip.y>c.base&&tip.y<c.top))return true;
 return tip.x<-9.4&&tip.y>6.55&&tip.y<8.5;
}
export function carStrikesStructure(pos,columns=COLUMNS){
 return columns.some(c=>Math.hypot(pos.x-c.x,pos.z-c.z)<c.r+1.15);
}
export function step(s,dt,input={}){
 const state=s.late;if(!state||state.failed)return {};
 const liftAcc=Math.min(Math.max(0,input.upward??0),26000)/(CAR_MASS*7000);
 const target=state.lifted?0:HANG_PITCH;
 const acc=(target-state.pitch)*1.5+(state.lifted?0:liftAcc);
 state.pitchVel=Math.max(-1,Math.min(1,(state.pitchVel+acc*dt)*Math.exp(-1.8*dt)));
 state.pitch=Math.max(-1.2,Math.min(.4,state.pitch+state.pitchVel*dt));
 let notice=null;
 if(!state.lifted&&state.pitch>LIFT_PITCH){
  state.lifted=true;
  if(!state.liftNoted){state.liftNoted=true;notice='NOSE CLEAR OF THE PARAPET. Winch the car in and set it down in the bay.';}
 }
 if(!state.lifted&&s.pickPos.x<HANG_X){s.pickPos.x=HANG_X;if(s.pickVel.x<0)s.pickVel.x=0;}
 if(boomStrikesStructure(input.boomTip)||carStrikesStructure(s.pickPos)){
  state.failed=true;return {fail:'RECOVERY FAILED: The boom or the car hit the garage. MENU → RESTART JOB.'};
 }
 if(s.pickPos.x>EDGE_FAIL){state.failed=true;return {fail:'RECOVERY FAILED: The car left the deck. MENU → RESTART JOB.'};}
 return {notice};
}
export const height=()=>DECK_Y;
export function surface(x){
 if(x<-1.2&&x>-13)return {name:'DECK',traction:.92,lateralGrip:.9,drag:.4,depth:0};
 return {name:'OPEN EDGE',traction:.7,lateralGrip:.66,drag:.5,depth:0};
}
function material(T,color,roughness=.84,metalness=.08){return new T.MeshStandardMaterial({color,roughness,metalness});}
function addBox(T,scene,name,size,pos,color,roughness=.84){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),material(T,color,roughness,color===0x9aa3aa?.2:.08));
 mesh.name=name;mesh.position.set(pos[0],pos[1],pos[2]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
export function create(T,scene){
 const ground=addBox(T,scene,'garage lower drive',[40,.2,70],[0,.1,-92],0x3a4044,.95);
 const deck=addBox(T,scene,'parking deck slab',[16.6,.36,50],[-5.7,DECK_Y-.18,-92],0x8d9296,.9);
 deck.receiveShadow=true;
 for(const column of COLUMNS){
  addBox(T,scene,'garage column',[.7,4.3,.7],[column.x,DECK_Y+2.15,column.z],0xc5c8c4,.78);
  addBox(T,scene,'column base plate',[1.15,.12,1.15],[column.x,DECK_Y+.08,column.z],0x6e767c,.6);
 }
 for(const z of [-108,-96,-84,-74])if(Math.abs(z-GOAL.z)>4){
  addBox(T,scene,'deck parapet',[.28,.72,3.4],[2.05,DECK_Y+.4,z],0xb7bcc0,.75);
 }
 addBox(T,scene,'broken parapet stub',[.32,.4,.7],[2.0,DECK_Y+.28,-93.6],0xb7bcc0,.75);
 addBox(T,scene,'back wall beam',[1.2,.42,46],[-11.3,7.15,-92],0x6a7176,.7);
 addBox(T,scene,'open-side fascia',[.2,.35,48],[1.9,DECK_Y+.55,-92],0xd0d4d6,.6);
 for(const x of [-8,-4])for(let z=-108;z<=-74;z+=6){
  addBox(T,scene,'deck stall line',[.08,.015,2.4],[x,DECK_Y+.02,z],0xf2f0e6,.5);
 }
 addBox(T,scene,'set-down bay',[GOAL.r*1.7,.02,.14],[GOAL.x,DECK_Y+.03,GOAL.z-1.4],0x49dc77,.5);
 addBox(T,scene,'set-down bay',[.14,.02,GOAL.r*1.5],[GOAL.x-1.5,DECK_Y+.03,GOAL.z],0x49dc77,.5);
 const ramp=addBox(T,scene,'garage ramp',[4.2,.2,10],[-8,.9,-122],0x6d7378,.9);
 ramp.rotation.x=-.28;
 return {ground:deck,obstacles:COLUMNS.map(c=>({x:c.x,z:c.z,r:c.r}))};
}
