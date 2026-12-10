import {kit} from './levelKit.js';
import {createUrbanClearanceRuntime} from './urbanClearanceRuntime.js';

const height=()=>.04;
const surface=(x,z)=>Math.hypot(x+6,z+8)<5.2
 ?{name:'PAINTED CONCRETE',traction:.69,lateralGrip:.56,drag:.49,depth:0}
 :{name:'PARKADE CONCRETE',traction:.91,lateralGrip:.88,drag:.43,depth:0};
const job={
 name:'Parkade Pillar Run',x:-13,z:-42,pay:2600,kind:'tow',truck:'urban',vehicle:'suv',weight:2.0,
 brief:'Recover a disabled crossover from the lower parking deck. Take the switchback between the concrete columns, slow down on the slick painted turn, secure the front axle on the wheel-lift, and bring it back to the depot. Two marked column strikes fail the dispatch.'
};
const site={kind:'urban_parkade',start:{x:0,z:9},goals:[{x:0,z:23,r:4}],bounds:{minX:-22,maxX:14,minZ:-52,maxZ:32},height,surface};

function buildSite(T,scene){
 const {mat,make,box,flat}=kit(T,scene),obstacles=[];
 const concrete=mat(0x757b7c,.96),deck=mat(0x555c60,.91),pillar=mat(0x9c9d96),yellow=mat(0xe6b94b),white=mat(0xd8dedc),oil=mat(0x56646b,.34,.13);
 const ground=make('parking structure lower floor',new T.PlaneGeometry(120,115),concrete,0,-.18,-10);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 // A narrow entry aisle, left-hand cross aisle, then a second turn into the retrieval row.
 box('parkade entry aisle',[9,.14,54],[0,-.01,-8],deck);
 box('parkade cross aisle',[28,.14,9],[-6,-.01,-8],deck);
 box('lower service aisle',[7,.14,43],[-13,-.01,-31],deck);
 box('recovery bay aisle',[16,.14,8],[-12,-.01,-43],deck);
 // Low overhead structure and painted concrete headers: the compact cab has useful roof clearance.
 for(const [x,z,w,d] of [[0,-4,9,.45],[-6,-12,28,.45],[-13,-19,7,.45],[-13,-37,7,.45]]){
  box('low parkade crossbeam',[w,.25,d],[x,3.05,z],pillar);
  for(const dx of [-w/2+.7,w/2-.7])box('fluorescent service light',[.55,.07,.12],[x+dx,2.90,z],white);
 }
 // Perimeter walls keep the concrete levels visually legible.
 box('north garage wall',[34,4,.45],[-5,2,-35],concrete);
 box('west garage wall',[.45,4,42],[-19.5,2,-22],concrete);
 box('east garage wall',[.45,4,42],[7.5,2,-22],concrete);
 // Support columns; their close placement makes the two turns a clearance test.
 const columns=[[-10.9,-17],[-15.1,-24],[-10.9,-31],[-15.1,-38],[-8.4,-11]];
 for(const [x,z] of columns){
  box('square concrete support column',[.66,3.0,.66],[x,1.5,z],pillar);
  box('column safety band',[.72,.22,.72],[x,.55,z],yellow);
  obstacles.push({x,z,r:.42,hazard:true,label:'support column'});
 }
 // Additional non-penalty wall guides provide consistent collision boundaries in the narrow row.
 for(let z=-16;z>=-49;z-=4.2)for(const x of [-16.8,-9.2]){
  const post=box('parking row wall guide',[.18,1.5,.18],[x,.75,z],concrete);post.castShadow=false;
  obstacles.push({x,z,r:.38,hazard:false,label:'parking wall'});
 }
 // Direction arrows and a small marked depot.
 for(const [x,z,a] of [[0,5,0],[-6,-8,-Math.PI/2],[-13,-20,0],[-13,-37,0]]){
  const arrow=flat('one-way floor arrow',[.22,.018,2.2],[x,.065,z],white);arrow.rotation.y=a;
 }
 flat('depot bay line left',[.12,.018,8],[-3,.06,23],yellow);flat('depot bay line right',[.12,.018,8],[3,.06,23],yellow);
 // Painted slip patch at the first turn.
 const slick=box('slick painted turn patch',[8,.018,6],[-6,.072,-8],oil);slick.castShadow=false;
 for(const x of [-9.9,-2.1])for(const z of [-10.6,-5.4])box('painted patch warning line',[.10,.02,1.0],[x,.085,z],yellow);
 return {ground,obstacles};
}
function createRuntime(T,scene,host,s,ctx){
 return createUrbanClearanceRuntime(host,ctx,{heading:'PARKADE PILLAR RUN',limit:2,objective:'Follow arrows through both turns; retrieve the crossover and return.'});
}
export const parkadeRecoveryLevel={job,site,buildSite,createRuntime};
