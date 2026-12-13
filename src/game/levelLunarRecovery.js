import {kit,createLevelHud} from './levelKit.js';
import {createUrbanClearanceRuntime} from './urbanClearanceRuntime.js';

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const STORM_CYCLE=48;
export function lunarStormIntensityAt(seconds){
 const t=((seconds%STORM_CYCLE)+STORM_CYCLE)%STORM_CYCLE;
 if(t<14||t>=42)return 0;
 if(t<19)return (t-14)/5;
 if(t<37)return 1;
 return 1-(t-37)/5;
}
export function lunarWinchLoad(strain){
 const percent=Math.max(0,Number.isFinite(strain)?strain:0);
 return {percent,level:percent>=85?'OVERLOAD':percent>=60?'CAUTION':'NOMINAL'};
}
let stormIntensity=0;
export function setLunarStormIntensity(value){stormIntensity=Math.max(0,Math.min(1,Number(value)||0));}
// Deep craters with a steep wall, so the lip is a real drop and not a dish.
const craters=[[-11,-17,5.2,3.1],[10,-28,6.4,3.6],[-13,-43,5.8,2.9],[11,-51,7.2,3.9],[1,-7,4.4,2.2]];
// Metres the crater bowl lowers the ground at this point (0 outside every crater).
export const lunarCraterDrop=(x,z)=>craters.reduce((sum,[cx,cz,r,d])=>{const q=Math.hypot(x-cx,z-cz)/r;return sum+d*(1-smooth(.58,1.0,q));},0);
const height=(x,z)=>{
 // Keep the marked recovery corridor gently rolling; deep craters sit off-route.
 const route=1-smooth(3.5,7,Math.abs(x));
 const rough=.12*Math.sin(x*.57+z*.31)+.08*Math.cos(x*.34-z*.47);
 // A low raised rim reads as broken rock, not a circle, and marks the edge.
 const rim=craters.reduce((sum,[cx,cz,r])=>{const q=Math.hypot(x-cx,z-cz)/r,k=(q-1.02)/.15;return sum+.30*Math.exp(-k*k);},0);
 return .04+rough*(1-route)+(rim-lunarCraterDrop(x,z))*(1-route);
};
const surface=(x,z)=>{
 const route=Math.abs(x)<4.7&&z<5&&z>-54;
 return route
  ?{name:'COMPACTED REGOLITH',traction:.61*(1-.24*stormIntensity),lateralGrip:.56*(1-.28*stormIntensity),drag:.94*(1+.18*stormIntensity),depth:0}
  :{name:'LOOSE REGOLITH',traction:.43*(1-.24*stormIntensity),lateralGrip:.39*(1-.28*stormIntensity),drag:1.48*(1+.18*stormIntensity),depth:0};
};
const job={
 name:'Lunar Rover Recovery',x:2.2,z:-48,pay:3200,kind:'tow',truck:'urban',vehicle:'suv',weight:1.65,
 brief:'Recover a disabled lunar rover from the regolith survey track. Follow the marked route around crater rims and scattered rocks, use the Urban Wrecker wheel-lift to secure the rover, then return it to the habitat depot. Loose regolith has limited traction.'
};
const site={kind:'lunar_recovery',gravityScale:.165,start:{x:0,z:9},goals:[{x:0,z:23,r:4}],bounds:{minX:-25,maxX:25,minZ:-60,maxZ:33},height,surface};

function buildSite(T,scene){
 const {mat,make,box,flat}=kit(T,scene),obstacles=[];
 const base=mat(0x77766f,1),regolith=mat(0x928a7a,.98),routeMat=mat(0xaaa18c,.96),rock=mat(0x514f4a),stoneMat=mat(0x6f6a60,.98),white=mat(0xe2dfd1),gold=mat(0xd7a84b),dark=mat(0x343a3c);
 const geo=new T.PlaneGeometry(118,112,96,92);geo.rotateX(-Math.PI/2);geo.translate(0,0,-12);
 const pos=geo.attributes.position,colors=[];const darkC=new T.Color(0x726c62),lightC=new T.Color(0xa79e8c);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,height(x,z));
  const c=darkC.clone().lerp(lightC,.46+.15*Math.sin(x*.21+z*.17));colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const ground=make('lunar cratered regolith terrain',geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}),0,0,0);ground.castShadow=false;
 // A readable, compacted traverse line links the habitat depot and recovery site.
 box('compacted lunar rover route',[7.4,.09,67],[0,-.01,-11],routeMat);
 for(let z=17;z>=-45;z-=7){
  flat('survey route left marker',[.16,.025,.42],[-3.25,.055,z],gold);
  flat('survey route right marker',[.16,.025,.42],[3.25,.055,z],gold);
 }
 const moonMat=mat(0xb8b8b1,.9),sky=mat(0x111a31,.9),earthMat=mat(0x3f91c4,.45,.12),earthCloud=mat(0xdcebf0,.5);
 // Low distant ridgelines and a dark lunar sky establish an open, airless setting.
 for(const [x,z,sx,sy,sz] of [[-41,-39,21,7,13],[42,-44,24,8,14],[-35,-5,18,5,11],[39,8,19,6,12]]){
  const ridge=make('distant lunar ridge',new T.DodecahedronGeometry(1,1),moonMat,x,height(x,z)+sy*.18,z);ridge.scale.set(sx,sy,sz);
 }
 const earth=make('Earth above the lunar horizon',new T.SphereGeometry(3.4,20,14),earthMat,-26,21,-43);earth.scale.set(1,1,.35);
 const cloud=make('Earth cloud band',new T.TorusGeometry(2.95,.10,5,28),earthCloud,-26,21,-43);cloud.rotation.x=.36;cloud.scale.set(1,1,.35);
 // Crater rims and a rock field flank the route without closing the drive line or pickup.
 for(const [cx,cz,r] of craters){
  const rimRadius=r*1.02;
  // Broken stone rim instead of a smooth ring. The stones follow the raised lip.
  for(let i=0;i<20;i++){
   const angle=i/20*Math.PI*2+((i*37)%13)*.04,spread=1+((i*53)%19)/100-.09;
   const x=cx+Math.cos(angle)*rimRadius*spread,z=cz+Math.sin(angle)*rimRadius*spread,s=.30+((i*29)%40)/100;
   const stone=make('crater rim stone',new T.DodecahedronGeometry(1,0),stoneMat,x,height(x,z)+s*.22,z);
   stone.scale.set(s*1.6,s*.75,s*1.05);stone.rotation.set(.2+i*.7,i*.9,i*.35);
  }
  // The rim is a distinct marked hazard: contact at the edge counts like a rock strike.
  // Four coarse collision points prevent a dense ring of overlapping strike triggers.
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const x=cx+Math.cos(angle)*rimRadius,z=cz+Math.sin(angle)*rimRadius;
   const marker=make('crater rim hazard marker',new T.CylinderGeometry(.24,.30,.11,8),gold,x,height(x,z)+.12,z);marker.rotation.x=Math.PI/2;
   obstacles.push({x,z,r:.48,hazard:true,label:'crater rim'});
  }
 }
 const rockGeo=new T.DodecahedronGeometry(1,0);
 const rockSites=[[-8,5,.9],[-10,-5,1.2],[8,-9,.85],[9,-19,1.05],[-8,-24,1.1],[-10,-34,.75],[9,-39,1.1],[-8,-51,.95],[15,-12,.72],[-16,-27,.86],[16,-47,1.2]];
 for(const [x,z,r] of rockSites){
  const h=height(x,z);const mesh=make('lunar surface rock',rockGeo,rock,x,h+r*.40,z);mesh.scale.set(r*1.25,r*.76,r);mesh.rotation.set(.12,x*.27,z*.19);
  obstacles.push({x,z,r:r*.82,hazard:true,label:'surface rock'});
 }
 // Visually distinct, stationary rover shell at the mission pickup; the live casualty is the standard tow vehicle.
 const roverX=job.x,roverZ=job.z,roverY=height(roverX,roverZ),rover=new T.Group();rover.name='disabled lunar rover at pickup';rover.position.set(roverX,roverY,roverZ);scene.add(rover);
 box('lunar rover chassis',[1.9,.48,2.7],[0,.85,0],gold,rover);
 box('lunar rover instrument deck',[1.5,.25,1.45],[0,1.22,-.12],white,rover);
 for(const x of [-1,1])for(const z of [-1,1]){
  const wheel=make('lunar rover wheel',new T.CylinderGeometry(.40,.40,.22,12),dark,x,.43,z*.9,rover);wheel.rotation.z=Math.PI/2;
 }
 for(const x of [-.58,.58]){
  const strut=box('lunar rover antenna mast',[.055,1.15,.055],[x,1.95,-.55],dark,rover);
  const dish=make('lunar rover antenna dish',new T.SphereGeometry(.19,10,6),white,x,2.55,-.55,rover);dish.scale.set(1,.30,1);
 }
 // Depot apron and habitat silhouettes sit behind the start point, clear of the service bay.
 flat('habitat depot bay left line',[.13,.025,8],[-3,.07,23],white);flat('habitat depot bay right line',[.13,.025,8],[3,.07,23],white);
 for(const [x,z] of [[-13,27],[13,27]]){
  const habitat=make('lunar habitat module',new T.CylinderGeometry(2.4,2.4,5.2,16),white,x,2.6,z);habitat.rotation.z=Math.PI/2;
  box('habitat airlock',[2.2,2.7,2.4],[x,1.35,z-3.3],gold);
  box('habitat solar panel',[3.1,.10,4.2],[x+(x<0?-4.0:4.0),2.8,z],dark);
 }
 return {ground,obstacles};
}
function createRuntime(T,scene,host,s,ctx){
 scene.background=new T.Color(0x10182b);scene.fog=new T.Fog(0x10182b,105,240);
 scene.traverse(o=>{if(o.isDirectionalLight)o.intensity=1.15;if(o.isHemisphereLight)o.intensity=1.35;});
 const clearance=createUrbanClearanceRuntime(host,ctx,{heading:'LUNAR ROVER RECOVERY',limit:3,objective:'Low gravity reduces slope pull; avoid rocks and crater rims, recover the rover, return to habitat.'});
 const hud=createLevelHud(host);hud.el.style.top='calc(164px + env(safe-area-inset-top))';
 const tensionBar=hud.bar('REINFORCED LINE','#65d8bd'),stormBar=hud.bar('DUST STORM','#d7a84b');
 // One batched particle draw keeps the blowing regolith inexpensive on mobile GPUs.
 const count=320,positions=new Float32Array(count*3),speeds=new Float32Array(count);
 for(let i=0;i<count;i++){
  const seed=i+1;positions[i*3]=-34+((seed*37)%680)/10;positions[i*3+1]=.12+((seed*19)%590)/100;positions[i*3+2]=-62+((seed*53)%980)/10;speeds[i]=.7+((seed*29)%100)/100;
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 const material=new T.PointsMaterial({color:0xc9b89b,size:.24,transparent:true,opacity:.025,depthWrite:false,sizeAttenuation:true});
 const dust=new T.Points(geometry,material);dust.name='lunar dust storm particles';scene.add(dust);
 let elapsed=0;setLunarStormIntensity(0);
 return {
  ...clearance,
  update(state,dt,obstacles=[]){
   clearance.update(state,dt,obstacles);elapsed+=Math.max(0,dt||0);
   const intensity=lunarStormIntensityAt(elapsed);setLunarStormIntensity(intensity);
   const attr=geometry.attributes.position,array=attr.array;
   const step=Math.max(0,dt||0);
   for(let i=0;i<count;i++){
    const j=i*3;array[j]+=step*(1.1+3.7*intensity)*speeds[i];array[j+2]+=step*(.35+1.3*intensity)*speeds[i];
    if(array[j]>34)array[j]=-34;if(array[j+2]>36)array[j+2]=-62;
   }
   attr.needsUpdate=true;material.opacity=.025+.43*intensity;material.size=.24+.16*intensity;
   const line=lunarWinchLoad(state.cableStrain),lineColor=line.level==='OVERLOAD'?'#f06352':line.level==='CAUTION'?'#e9bb53':'#65d8bd';
   tensionBar.set(line.percent/100,`${line.percent.toFixed(0)}% · ${line.level}`,lineColor);
   stormBar.set(intensity,intensity>=.8?'PEAK · LOW GRIP':intensity>.05?'BLOWING · SLOW DOWN':'CLEAR');hud.syncMenu();
  },
  reset(){clearance.reset();elapsed=0;setLunarStormIntensity(0);},
  dispose(){clearance.dispose();hud.dispose();scene.remove(dust);geometry.dispose();material.dispose();setLunarStormIntensity(0);}
 };
}
export const lunarRecoveryLevel={job,site,buildSite,createRuntime};
