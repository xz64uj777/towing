import {kit} from './levelKit.js';
import {createUrbanClearanceRuntime} from './urbanClearanceRuntime.js';

const height=()=>.04;
const surface=()=>({name:'CITY ASPHALT',traction:.93,lateralGrip:.91,drag:.42,depth:0});
const job={
 name:'Back-Alley Shuttle',x:14,z:-50,pay:2100,kind:'tow',truck:'urban',vehicle:'suv',weight:1.8,
 brief:'Take the short-wheelbase Urban Wrecker through the avenue’s two tight turns and retrieve the compact SUV from the service alley. Use the wheel-lift, weave around fire-lane bollards, and return to the marked depot. Three marked contacts fail the dispatch.'
};
const site={kind:'urban_alley',start:{x:0,z:9},goals:[{x:0,z:23,r:4}],bounds:{minX:-18,maxX:25,minZ:-58,maxZ:34},height,surface};

function buildSite(T,scene){
 const {mat,make,box,flat}=kit(T,scene),obstacles=[];
 const base=mat(0x555d5e,1),asphalt=mat(0x343b40,.92),brick=mat(0x877d70),brickDark=mat(0x625c55),concrete=mat(0x8b8a80),yellow=mat(0xe5b747),lamp=mat(0xffd878);
 const ground=make('urban neighborhood ground',new T.PlaneGeometry(150,135),base,2,-.18,-12);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 // Avenue, cross street, and the narrow east-side delivery alley.
 box('north avenue',[14,.10,78],[0,-.01,-5],asphalt);
 box('east-west cross street',[34,.10,14],[10,-.01,-5],asphalt);
 box('single-truck service alley',[7.2,.10,59],[14,-.01,-33],asphalt);
 for(const x of [-6.9,6.9])flat('avenue edge stripe',[.12,.018,62],[x,.052,-5],yellow);
 for(let z=19;z>-32;z-=8)flat('avenue lane dash',[.14,.02,3.2],[0,.055,z],lamp);
 // The storefronts frame the turn; continuous alley walls visually narrow the approach.
 box('corner market',[2.8,7,14],[8.6,3.5,-16],brick);
 box('corner market awning',[2.9,.24,.8],[8.6,5.25,-8.55],yellow);
 box('brick apartment west',[4.2,8,39],[6.9,4,-34],brickDark);
 box('brick apartment east',[5.2,9,43],[21.2,4.5,-32],brick);
 box('alley retaining wall west',[.20,3.7,53],[10.25,1.85,-32],concrete);
 box('alley retaining wall east',[.20,3.7,53],[17.75,1.85,-32],concrete);
 // Subtle curb lips and a marked depot in front of the garage.
 for(const x of [10.05,17.95])box('alley curb',[.28,.16,57],[x,.02,-32],concrete);
 flat('depot bay line left',[.12,.018,8],[-3,.055,23],lamp);flat('depot bay line right',[.12,.018,8],[3,.055,23],lamp);
 // Crosswalk, depot end lines and facade details improve navigation without new obstacles.
 for(let x=-5.5;x<=5.5;x+=1.1)flat('crosswalk stripe',[.52,.016,2.4],[x,.061,4.5],lamp);
 for(const z of [19,27])flat('depot bay end line',[6,.018,.12],[0,.056,z],lamp);
 for(const z of [-49,-41,-33,-25,-17]){
  box('east facade service window',[.08,1.45,2.1],[18.55,5.1,z],0x354c57);
  box('east facade sill',[.2,.12,2.2],[18.48,4.34,z],concrete);
 }
 // Collision guides keep the truck inside the alley; they do not count as strike hazards.
 for(let z=-8;z>=-55;z-=3.2)for(const x of [10.25,17.75]){
  const post=box('alley wall guide post',[.20,1.4,.20],[x,.70,z],concrete);post.castShadow=false;
  obstacles.push({x,z,r:.42,hazard:false,label:'alley wall'});
 }
 // Alternating bollards force a deliberate left-right path through the last half of the alley.
 for(const [x,z,label] of [[13.1,-17,'west bollard'],[15.0,-29,'east bollard'],[13.0,-41,'west bollard']]){
  box('reflective fire-lane bollard',[.38,1.0,.38],[x,.50,z],yellow);
  box('bollard reflector',[.40,.12,.40],[x,1.03,z],lamp);
  obstacles.push({x,z,r:.29,hazard:true,label});
 }
 // Streetlights and simple shop windows provide scale without cluttering the driving line.
 for(const [x,z] of [[-8,3],[7,-1],[23,-12],[23,-44]]){
  box('streetlight pole',[.14,4.6,.14],[x,2.3,z],brickDark);
  box('streetlight head',[.55,.16,.3],[x,4.58,z],lamp);
 }
 for(const [x,z] of [[8.8,-21],[8.8,-25],[21.2,-20],[21.2,-24]])box('storefront window',[.06,1.7,2.4],[x,2.65,z],0x45626b);
 return {ground,obstacles};
}
function createRuntime(T,scene,host,s,ctx){
 return createUrbanClearanceRuntime(host,ctx,{heading:'BACK-ALLEY SHUTTLE',limit:3,objective:'Thread the alley, wheel-lift the SUV, then return to the depot.'});
}
export const urbanAlleyLevel={job,site,buildSite,createRuntime};
