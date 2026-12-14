import {kit,createLevelHud} from './levelKit.js';
import {createUrbanClearanceRuntime} from './urbanClearanceRuntime.js';
import {addDispatchDamage} from './gameRules.js';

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
// Peak dust now has teeth: a slow crosswind shoves the rig off line and the
// view closes in, so a fast run in the storm risks a rim or a rock.
export function lunarStormGust(seconds){
 const intensity=lunarStormIntensityAt(seconds);
 if(intensity<=0)return {x:0,z:0,strength:0};
 const t=((seconds%STORM_CYCLE)+STORM_CYCLE)%STORM_CYCLE,strength=1.35*intensity;
 return {x:strength*Math.sin(t*.9+1.1),z:strength*.45*Math.sin(t*.57),strength};
}
let stormIntensity=0;
export function setLunarStormIntensity(value){stormIntensity=Math.max(0,Math.min(1,Number(value)||0));}
// Deep craters with steep walls. Their rims sit clear of the marked route, so
// the drive line stays open but each bowl is a real drop you can fall into.
const craters=[[-11.6,-17,5.2,3.4],[10.8,-31,5.6,4.0],[-12.2,-43,5.6,3.1],[11.4,-52,5.8,4.4],[-10.6,-6,4.6,2.6]];
// Metres the crater bowl lowers the ground at this point (0 outside every crater).
export const lunarCraterDrop=(x,z)=>craters.reduce((sum,[cx,cz,r,d])=>{const q=Math.hypot(x-cx,z-cz)/r;return sum+d*(1-smooth(.55,.92,q));},0);
// The lunar wrecker has no winch, so a rig in a crater needs a way out.
// This finds firm, clear ground for the recovery drone: the marked route first,
// then the nearest level spot beside the bowl. null means no escape is possible.
export function craterEscapePoint(x,z,obstacles=[]){
 if(lunarCraterDrop(x,z)<=.05)return null;
 const clear=(px,pz)=>px>-22&&px<22&&pz>-56&&pz<30&&lunarCraterDrop(px,pz)<=.02&&
  !obstacles.some(o=>Math.hypot(px-o.x,pz-o.z)<2.6);
 for(let dz=0;dz<=40;dz+=1)for(const pz of [z-dz,z+dz])for(const px of [-2.6,2.6])if(clear(px,pz))return {x:px,z:pz};
 for(let radius=4;radius<=22;radius+=1.5)for(let i=0;i<24;i++){
  const a=i/24*Math.PI*2,px=x+Math.cos(a)*radius,pz=z+Math.sin(a)*radius;
  if(clear(px,pz))return {x:px,z:pz};
 }
 return null;
}
export const CRATER_EXTRACT_FEE=250;
// The optional detour: a survey sample sits on the floor of the nearest crater.
// Drop in, collect it, then RECOVER RIG back to firm ground. The job pays the
// bonus on top of the dispatch fee.
export const SAMPLE={x:-11.6,z:-17};
export const SAMPLE_BONUS=600;
export const sampleReached=(x,z)=>Math.hypot(x-SAMPLE.x,z-SAMPLE.z)<2.8;
const height=(x,z)=>{
 // Keep the marked recovery corridor gently rolling; deep craters sit off-route.
 const route=1-smooth(3.5,7,Math.abs(x));
 const rough=.12*Math.sin(x*.57+z*.31)+.08*Math.cos(x*.34-z*.47);
 // A low raised rim reads as broken rock, not a circle, and marks the edge.
 const rim=craters.reduce((sum,[cx,cz,r])=>{const q=Math.hypot(x-cx,z-cz)/r,k=(q-1.02)/.15;return sum+.30*Math.exp(-k*k);},0);
 // Craters cut the ground everywhere; only the fine roughness fades on the route.
 return .04+rough*(1-route)+rim-lunarCraterDrop(x,z);
};
const surface=(x,z)=>{
 const route=Math.abs(x)<4.7&&z<5&&z>-54;
 return route
  ?{name:'COMPACTED REGOLITH',traction:.61*(1-.24*stormIntensity),lateralGrip:.56*(1-.28*stormIntensity),drag:.94*(1+.18*stormIntensity),depth:0}
  :{name:'LOOSE REGOLITH',traction:.43*(1-.24*stormIntensity),lateralGrip:.39*(1-.28*stormIntensity),drag:1.48*(1+.18*stormIntensity),depth:0};
};
const job={
 name:'Lunar Rover Recovery',x:2.2,z:-48,pay:4200,kind:'tow',truck:'urban',vehicle:'suv',weight:1.65,
 brief:'Recover a disabled lunar rover from the regolith survey track. Follow the marked route around crater rims and scattered rocks, use the Urban Wrecker wheel-lift to secure the rover, then return it to the habitat depot. A survey sample on the near crater floor pays a bonus. Loose regolith has limited traction, and peak dust storms gust and close the view.'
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
 // The optional survey sample sits on the nearest crater floor, marked by a
 // small beacon so the detour reads from the route.
 const sampleGroup=new T.Group();sampleGroup.name='lunar survey sample';scene.add(sampleGroup);
 const sampleY=height(SAMPLE.x,SAMPLE.z);
 make('lunar sample canister',new T.CylinderGeometry(.26,.30,.62,10),gold,SAMPLE.x,sampleY+.36,SAMPLE.z,sampleGroup);
 make('lunar sample beacon mast',new T.CylinderGeometry(.05,.05,.95,6),white,SAMPLE.x,sampleY+.95,SAMPLE.z,sampleGroup);
 box('lunar sample beacon flag',[.52,.30,.05],[SAMPLE.x+.26,sampleY+1.34,SAMPLE.z],gold,sampleGroup);
 // The live casualty at the pickup is the rover: TowingGame paints the tow
 // vehicle white and adds the lunar kit, so no second car sits in the same spot.
 // Depot apron and habitat silhouettes sit behind the start point, clear of the service bay.
 flat('habitat depot bay left line',[.13,.025,8],[-3,.07,23],white);flat('habitat depot bay right line',[.13,.025,8],[3,.07,23],white);
 for(const [x,z] of [[-13,27],[13,27]]){
  const habitat=make('lunar habitat module',new T.CylinderGeometry(2.4,2.4,5.2,16),white,x,2.6,z);habitat.rotation.z=Math.PI/2;
  box('habitat airlock',[2.2,2.7,2.4],[x,1.35,z-3.3],gold);
  box('habitat solar panel',[3.1,.10,4.2],[x+(x<0?-4.0:4.0),2.8,z],dark);
 }
 return {ground,obstacles};
}
// Persistent tyre tracks: loose regolith keeps a mark. One fixed ribbon per read
// frame pair, so this stays at two draw calls however far the rig drives.
function createTyreTracks(T,scene,groundHeight){
 const MAX=180,positions=new Float32Array(MAX*4*3),index=[];
 for(let i=0;i<MAX;i++){const b=i*4;index.push(b,b+1,b+2,b+2,b+1,b+3);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setIndex(index);
 const material=new T.MeshBasicMaterial({color:0x35312c,transparent:true,opacity:.45,depthWrite:false,side:T.DoubleSide});
 const mesh=new T.Mesh(geometry,material);mesh.name='lunar tyre tracks';mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
 let cursor=0,previous=null;
 const put=(x,z,offset)=>{positions[offset]=x;positions[offset+1]=groundHeight(x,z)+.045;positions[offset+2]=z;};
 return {
  add(a,b){
   if(previous){
    const o=cursor*12;
    put(previous.a.x,previous.a.z,o);put(previous.b.x,previous.b.z,o+3);
    put(a.x,a.z,o+6);put(b.x,b.z,o+9);
    cursor=(cursor+1)%MAX;geometry.attributes.position.needsUpdate=true;
   }
   previous={a:{x:a.x,z:a.z},b:{x:b.x,z:b.z}};
  },
  clear(){positions.fill(0);cursor=0;previous=null;geometry.attributes.position.needsUpdate=true;},
  dispose(){scene.remove(mesh);geometry.dispose();material.dispose();}
 };
}
function createRuntime(T,scene,host,s,ctx){
 scene.background=new T.Color(0x10182b);scene.fog=new T.Fog(0x10182b,105,240);
 scene.traverse(o=>{if(o.isDirectionalLight)o.intensity=1.15;if(o.isHemisphereLight)o.intensity=1.35;});
 const clearance=createUrbanClearanceRuntime(host,ctx,{heading:'LUNAR ROVER RECOVERY',limit:3,objective:'Low gravity reduces slope pull; avoid rocks and crater rims, recover the rover, return to habitat.'});
 const hud=createLevelHud(host);hud.el.style.top='calc(164px + env(safe-area-inset-top))';
 const sampleBar=hud.bar('SAMPLE','#65d8bd'),stormBar=hud.bar('DUST STORM','#d7a84b');
 const sample=scene.getObjectByName('lunar survey sample'),tracks=createTyreTracks(T,scene,site.height);
 const trackLeft=new T.Vector3(),trackRight=new T.Vector3();
 // The game audio reads these flags: no air carries sound here, and the storms
 // are announced on the suit radio.
 s.airless=true;
 let stuck=false,lastObstacles=[],sampleTaken=false,trackFrom=null;
 // Emergency way out of a crater: the drone winches the rig back to firm ground.
 // The fee is a repair cost, so it never exceeds the dispatch pay.
 const recoverButton=hud.button('RECOVER RIG',()=>{
  if(!stuck)return;
  const spot=craterEscapePoint(s.pos.x,s.pos.z,lastObstacles);
  if(!spot){ctx.notify('NO FIRM GROUND WITHIN REACH. MENU → RESTART JOB.');return;}
  s.pos.set(spot.x,site.height(spot.x,spot.z),spot.z);
  s.vel.set(0,0,0);s.pickVel?.set(0,0,0);s.pickPos.y=site.height(s.pickPos.x,s.pickPos.z);
  s.fallVel=0;s.grounded=true;s.fallStart=s.pos.y;s.pitNotice=false;
  s.recoveryDamage=addDispatchDamage(s.recoveryDamage,CRATER_EXTRACT_FEE,job.pay);
  ctx.notify('RECOVERY DRONE: rig winched out of the crater. −$'+CRATER_EXTRACT_FEE+' damage.');
 });
 recoverButton.style.display='none';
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
   clearance.update(state,dt,obstacles);lastObstacles=obstacles;elapsed+=Math.max(0,dt||0);
   const intensity=lunarStormIntensityAt(elapsed);setLunarStormIntensity(intensity);
   const step=Math.max(0,dt||0);
   const attr=geometry.attributes.position,array=attr.array;
   for(let i=0;i<count;i++){
    const j=i*3;array[j]+=step*(1.1+3.7*intensity)*speeds[i];array[j+2]+=step*(.35+1.3*intensity)*speeds[i];
    if(array[j]>34)array[j]=-34;if(array[j+2]>36)array[j+2]=-62;
   }
   attr.needsUpdate=true;material.opacity=.025+.43*intensity;material.size=.24+.16*intensity;
   // Peak dust shoves a moving rig and closes the view. Parked rigs still feel it.
   const gust=lunarStormGust(elapsed);
   if(gust.strength>0){state.vel.x+=gust.x*step;state.vel.z+=gust.z*step;}
   scene.fog.near=105-52*intensity;scene.fog.far=240-165*intensity;
   state.lunarStorm=intensity;
   if(!sampleTaken&&sampleReached(state.pos.x,state.pos.z)){
    sampleTaken=true;if(sample)sample.visible=false;
    state.bonusPay=(state.bonusPay??0)+SAMPLE_BONUS;
    ctx.notify('LUNAR SAMPLE SECURED +$'+SAMPLE_BONUS+' BONUS. Press RECOVER RIG to leave the crater.');
   }
   sampleBar.set(sampleTaken?1:0,sampleTaken?'SECURED +$'+SAMPLE_BONUS:'ON CRATER FLOOR',sampleTaken?'#65d8bd':'#d7a84b');
   stormBar.set(intensity,intensity>=.8?'PEAK · GUSTS · LOW GRIP':intensity>.05?'BLOWING · SLOW DOWN':'CLEAR');
   // Falls use the real 0.17 g, so the readout reports height while in the air.
   const above=state.pos.y-site.height(state.pos.x,state.pos.z),air=(state.fallVel??0)!==0&&above>.05;
   stuck=(state.fallVel??0)===0&&lunarCraterDrop(state.pos.x,state.pos.z)>.85&&!state.siteFailed&&!state.jobDone;
   recoverButton.style.display=stuck?'':'none';
   if(state.jobDone){
    hud.set('MISSION COMPLETE',[sampleTaken?'Sample secured +$'+SAMPLE_BONUS:'Sample left on the floor','Rover delivered to the habitat']);
   }else{
    hud.set(stuck?'RIG STUCK IN CRATER':air?'AIRBORNE · LOW GRAVITY':'LOW GRAVITY · '+site.gravityScale.toFixed(2)+' G',
     [stuck?'Press RECOVER RIG to winch out':air?'FALL '+above.toFixed(1)+' M':sampleTaken?'Sample secured — return to depot':'Sample in the near crater: +$'+SAMPLE_BONUS]);
   }
   // Tyre tracks are laid only while the rig is on the ground and still working.
   const wheels=state.truck?.userData?.wheels;
   if(wheels&&wheels.length>=4&&(state.fallVel??0)===0){
    const rear=wheels.filter(w=>w.position.z>0).sort((a,b)=>a.position.x-b.position.x);
    if(rear.length>=2){
     const left=state.truck.localToWorld(trackLeft.set(rear[0].position.x,.02,rear[0].position.z));
     const right=state.truck.localToWorld(trackRight.set(rear[rear.length-1].position.x,.02,rear[rear.length-1].position.z));
     const mx=(left.x+right.x)/2,mz=(left.z+right.z)/2;
     if(!trackFrom||Math.hypot(mx-trackFrom.x,mz-trackFrom.z)>.8){tracks.add(left,right);trackFrom={x:mx,z:mz};}
    }
   }
   hud.syncMenu();
  },
  reset(){
   clearance.reset();elapsed=0;stuck=false;lastObstacles=[];sampleTaken=false;trackFrom=null;
   if(sample)sample.visible=true;tracks.clear();s.bonusPay=0;s.lunarStorm=0;s.pitNotice=false;
   recoverButton.style.display='none';setLunarStormIntensity(0);scene.fog.near=105;scene.fog.far=240;
  },
  dispose(){
   clearance.dispose();hud.dispose();tracks.dispose();sample?.removeFromParent();
   scene.remove(dust);geometry.dispose();material.dispose();setLunarStormIntensity(0);
  }
 };
}
export const lunarRecoveryLevel={job,site,buildSite,createRuntime};
