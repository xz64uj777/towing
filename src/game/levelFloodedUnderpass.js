// Level: Flooded Underpass. Three stalled cars, two trucks.
// Car 1 and car 3 sit in the road flood: load them on the ROLLBACK and take them to the depot.
// Car 2 is in the deep pond beside the road: use the MEDIUM WRECKER to winch it out onto dry road.
// Each car reuses the game's normal rollback / wrecker job, one after another, so all the
// existing equipment rules apply. The stage list below is the only new logic.
import {kit,sceneryCar,createLevelHud,clamp,smooth} from './levelKit.js';
import {waterNormalMap} from './visualQuality.js';

export const FLOOD_STAGES=Object.freeze([
 {car:'ROLLBACK',truck:'flatbed',truckName:'Rollback Flatbed',kind:'flatbed',x:3,z:-42,vehicle:'suv',goal:{x:0,z:23,r:3.85},
  text:'Car 1 of 3 (rollback): park beside the SUV in the road flood, slide the bed out, winch it aboard, strap it and deliver it to the depot.'},
 {car:'WRECKER',truck:'medium',truckName:'Medium Wrecker',kind:'recovery',x:11,z:-28,vehicle:undefined,goal:{x:2,z:-28,r:3.85},
  text:'Car 2 of 3 (wrecker): this car is too deep in the pond to load. Park on the dry road, set the boom, hook it and winch it out into the green circle.'},
 {car:'ROLLBACK',truck:'flatbed',truckName:'Rollback Flatbed',kind:'flatbed',x:-3,z:-47,vehicle:'suv',goal:{x:0,z:23,r:3.85},
  text:'Car 3 of 3 (rollback): the last car is stuck under the overpass. Load it, strap it and deliver it to the depot.'}
]);
export const FLOOD_STAGE_PAY=1200;

// Which car the player is on. Module-level so it survives the scene being rebuilt between cars.
export const floodProgress={level:-1,stage:0};
export const floodStage=()=>FLOOD_STAGES[clamp(floodProgress.stage,0,FLOOD_STAGES.length-1)];
// Returns the stage to move to after finishing the current one, or null when the level is complete.
export const nextFloodStage=stage=>stage<FLOOD_STAGES.length-1?stage+1:null;

const job={
 name:'Flooded Underpass',pay:FLOOD_STAGE_PAY,weight:3.2,
 get x(){return floodStage().x;},get z(){return floodStage().z;},get kind(){return floodStage().kind;},
 get truck(){return floodStage().truck;},get vehicle(){return floodStage().vehicle;},
 get brief(){return 'Three stalled cars in the flood. Rollback for the two on the road, wrecker winch for the one in the pond. Clear all three. '+floodStage().text;}
};
// Water footprint follows the actual meshes. Keep the rollback road shallow,
 // and grade the pond shoulder down rather than using the unrelated ditch pose.
 export function floodHeight(x,z){
  const east=smooth(8.7,12.5,x)*(1-smooth(25,28,x));
  const along=smooth(-46,-42,z)*(1-smooth(-14,-10,z));
  return .04-.92*east*along;
 }
 export function floodSurface(x,z){
  const road=Math.abs(x)<=11&&z>=-68&&z<=-34;
  const pond=x>=9&&x<=27&&z>=-46&&z<=-10;
  const depth=road||pond?Math.max(0,.26-floodHeight(x,z)):0;
  if(depth>.42)return {name:'DEEP FLOOD',traction:.39,lateralGrip:.43,drag:1.65,depth};
  if(depth>0)return {name:'FLOODED ROAD',traction:.72,lateralGrip:.70,drag:.78,depth};
  return Math.abs(x)<=5?{name:'DRY ROAD',traction:.94,lateralGrip:.92,drag:.42,depth:0}:{name:'WET SHOULDER',traction:.72,lateralGrip:.70,drag:.85,depth:0};
 }
 const site={kind:'flood',height:floodHeight,surface:floodSurface,start:{x:0,z:7},bounds:{minX:-40,maxX:40,minZ:-90,maxZ:40},
 get goals(){return [floodStage().goal];}};

function buildSite(T,scene){
 const {box,make,mat,flat}=kit(T,scene);
 const obstacles=[];
 // Same ground heights as the original roadside jobs so the wrecker's ditch pose lines up.
 const terrain=new T.PlaneGeometry(82,132,164,132);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,-26);
 const positions=terrain.getAttribute('position');for(let i=0;i<positions.count;i++)positions.setY(i,floodHeight(positions.getX(i),positions.getZ(i))-.12);terrain.computeVertexNormals();
 const ground=make('flood plain',terrain,mat(0x58614a,1),0,0,0);ground.castShadow=false;
 box('road under flood',[10,.12,150],[0,-.02,-27],0x45494b);
 box('road shoulder',[5,.16,150],[7.1,-.07,-27],0x85785d);
 for(let z=42;z>-100;z-=8)flat('road centre dash',[.13,.025,3.4],[0,.06,z],0xe4dfc6);
 // Overpass with abutments on both sides of the road.
 box('overpass deck',[70,.95,11],[0,5.4,-57],0x8c8d86);
 for(const side of [-1,1]){
  box('overpass embankment',[26,5.5,11],[side*(12.8+13),2.7,-57],0x5f5d49);
  box('overpass abutment wall',[1.2,5.5,11],[side*12,2.7,-57],0x9a9a92);
  box('overpass rail',[70,.6,.25],[0,6.2,-57+side*5.3],0xb9bbb5);
  obstacles.push({x:side*12.4,z:-60,r:1.0,label:'abutment'},{x:side*12.4,z:-54,r:1.0,label:'abutment'});
 }
 // Structural girders, reflectors and closure markings clarify the low road.
 for(const z of [-61,-57,-53])box('overpass underside girder',[22,.44,.37],[0,4.71,z],0x626b70);
 for(const side of [-1,1])for(let z=-64;z<=-50;z+=3){
  box('abutment caution reflector',[.12,.18,.3],[side*11.32,1.1,z],0xe1b645);
 }
 for(const x of [-4.7,4.7])flat('road shoulder edge',[.12,.018,145],[x,.058,-27],0xd0cbb3);
 // Floodwater: shallow over the low road, deep pond to the east.
 const waterMat=new T.MeshStandardMaterial({color:0x37697a,roughness:.14,metalness:.15,transparent:true,opacity:.66,depthWrite:false});
 const normal=waterNormalMap(T);waterMat.normalMap=normal;waterMat.normalScale=new T.Vector2(.5,.5);
 const roadFlood=make('road floodwater',new T.PlaneGeometry(22,34),waterMat,0,.26,-51);roadFlood.rotation.x=-Math.PI/2;roadFlood.castShadow=false;
 const pond=make('roadside pond',new T.PlaneGeometry(18,36),waterMat,18,.26,-28);pond.rotation.x=-Math.PI/2;pond.castShadow=false;
 // Closure barricade, signs and a few cones at the entrance.
 box('closure barricade',[2.2,.22,.18],[-3.2,.98,-12],0xe5b84a);
 for(const dx of [-.85,.85])box('barricade stand',[.12,.95,.13],[-3.2+dx,.5,-12],0x66737e);
 obstacles.push({x:-3.2,z:-12,r:.9,label:'barricade'});
 box('flood warning sign',[1.3,.9,.1],[6.4,1.8,-14],0xe5b84a);box('flood sign pole',[.1,1.7,.1],[6.4,.85,-14],0x66737e);
 // The cars still waiting their turn.
 FLOOD_STAGES.forEach((st,i)=>{
  if(i<=floodProgress.stage)return;
  sceneryCar(T,scene,{x:st.x,z:st.z,yaw:.18,color:[0x7a2c2c,0x3b5d79,0x8a8d8f][i%3],name:'stalled car'});
  obstacles.push({x:st.x,z:st.z,r:1.1,label:'stalled car'});
 });
 return {ground,obstacles,waterNormal:normal};
}

function createRuntime(T,scene,host,s,ctx){
 const hud=createLevelHud(host);
 scene.background=new T.Color(0x7e8c96);scene.fog=new T.Fog(0x7e8c96,50,170);
 scene.traverse(o=>{if(o.isDirectionalLight)o.intensity=1.5;if(o.isHemisphereLight)o.intensity=1.7;});
 const stage=floodProgress.stage,st=FLOOD_STAGES[stage];
 const bar=hud.bar('CARS CLEARED','#4aa86a');
 let advancing=false;
 ctx.notify('CAR '+(stage+1)+' OF '+FLOOD_STAGES.length+' - '+st.truckName.toUpperCase()+'. '+st.text);
 return {
  update(s){
   hud.syncMenu();
   hud.set('FLOODED UNDERPASS',['Car '+(stage+1)+' of '+FLOOD_STAGES.length+' - '+st.truckName,st.text]);
   const cleared=s.jobDone?FLOOD_STAGES.length:stage;
   bar.set(cleared/FLOOD_STAGES.length,cleared+' of '+FLOOD_STAGES.length);
  },
  // Called when the normal job-complete rule has just been met for this car.
  // Returns true to hold the final completion while we move on to the next car.
  interceptComplete(s){
   if(nextFloodStage(stage)===null)return false;
   if(advancing)return true;
   advancing=true;
   const next=FLOOD_STAGES[nextFloodStage(stage)];
   ctx.advanceFlood(nextFloodStage(stage),next.truck,FLOOD_STAGE_PAY);
   return true;
  },
  reset(){},
  dispose(){hud.dispose();}
 };
}
export const floodedUnderpassLevel={job,site,buildSite,createRuntime};
