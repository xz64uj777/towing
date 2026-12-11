// Level: Trench Excavator. A tracked excavator has tipped onto its side in a trench.
// Use the heavy rotator's two lines to roll it upright, then pull it up the ramp and out.
import {kit,createLevelHud,clamp,smooth} from './levelKit.js';

export const TRENCH_HALF_WIDTH=4.6;
export const TRENCH_DEPTH=1.5;
export const TRENCH_START_ROLL=1.45;     // radians on its side
export const TRENCH_UPRIGHT_ROLL=.28;    // same upright rule the game uses for every rollover
// How far below ground level a point is. The trench floor runs z -92 to -64 with a ramp up to z -58.
export function trenchDepth(x,z){
 const across=1-smooth(TRENCH_HALF_WIDTH-.5,TRENCH_HALF_WIDTH+.2,Math.abs(x));
 const along=smooth(-94,-91,z)*(1-smooth(-65,-58,z));
 return TRENCH_DEPTH*across*along;
}
export const uprightFraction=roll=>clamp(1-Math.abs(roll)/TRENCH_START_ROLL,0,1);
export const isUpright=roll=>Math.abs(roll)<TRENCH_UPRIGHT_ROLL;

const job={
 name:'Trench Excavator',x:0,z:-77,pay:5200,kind:'heavy',truck:'rotator',weight:16,roll:TRENCH_START_ROLL,
 brief:'A tracked excavator tipped onto its side in a trench. Rig LINE A and B from the heavy rotator, roll the excavator upright, then winch it up the ramp and into the green zone. Go slowly so it does not roll back.'
};
const site={height:(x,z)=>-trenchDepth(x,z),kind:'trench',start:{x:0,z:-30},goals:[{x:0,z:-47,r:4.2}],bounds:{minX:-14,maxX:14,minZ:-110,maxZ:34}};

function buildSite(T,scene){
 const {box,make,mat,flat}=kit(T,scene);
 const obstacles=[];
 const soil=0x6a5a42;
 const geometry=new T.PlaneGeometry(36,156,144,156);
 geometry.rotateX(-Math.PI/2);
 geometry.translate(0,0,-40);
 const positions=geometry.getAttribute('position');
 for(let i=0;i<positions.count;i++)positions.setY(i,site.height(positions.getX(i),positions.getZ(i)));
 const colors=[];const dry=new T.Color(0x9b815c),cut=new T.Color(0x66503a);
 for(let i=0;i<positions.count;i++){const x=positions.getX(i),z=positions.getZ(i),d=trenchDepth(x,z)/TRENCH_DEPTH;const color=dry.clone().lerp(cut,d).multiplyScalar(.91+.09*Math.sin(x*3.1+z*.9));colors.push(color.r,color.g,color.b);}
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const ground=make('trench terrain',geometry,mat(0xffffff,1,.0,{vertexColors:true}),0,0,0);
 ground.castShadow=false;
 // Exposed cut layers and ramp markers stay outside the winching path.
 for(const side of [-1,1])for(let z=-90;z<=-68;z+=4){
  box('trench shoring timber',[.18,.32,2.5],[side*4.48,-.30,z],0x826341);
  box('trench edge reflector',[.12,.12,.22],[side*5.3,.74,z],0xf2c85b);
 }
 // Access road, spoil piles, shoring planks and a utility pipe.
 box('access road',[8,.04,60],[0,.01,-8],0x45494b);
 for(let z=20;z>-45;z-=8)flat('road centre dash',[.13,.02,3.2],[0,.04,z],0xe4dfc6);
 for(const [x,z] of [[-11,-70],[11,-80]]){
  const pile=make('spoil pile',new T.ConeGeometry(3.2,2.4,12),mat(0x6b5a40,1),x,1.2,z);pile.scale.set(1,1,1.4);
  obstacles.push({x,z,r:2.8,label:'spoil pile'});
 }
 for(const z of [-68,-80,-90])for(const side of [-1,1])box('barrier post',[.12,1,.12],[side*(TRENCH_HALF_WIDTH+.7),.5,z],0xe5b84a);
 const pipe=make('pipe section',new T.CylinderGeometry(.35,.35,5,14),mat(0x2f3a40,.5,.4),-8.5,.4,-64);pipe.rotation.z=Math.PI/2;
 return {ground,obstacles,waterNormal:null};
}

// Replace the generic pickup body with a yellow tracked excavator (forward is -z).
function dressExcavator(T,pickup,scene){
 for(const c of [...pickup.children])c.visible=false;
 const {box,make,mat}=kit(T,scene);
 const g=new T.Group();g.name='tracked excavator';pickup.add(g);
 const yellow=0xe5a623,dark=0x25282a,steel=0x4a4f52;
 for(const x of [-1.2,1.2]){
  box('excavator track',[.85,.78,4.2],[x,.39,0],dark,g);
  for(let z=-1.94;z<=1.95;z+=.28)box('track tread shoe',[.87,.055,.16],[x,.81,z],steel,g);
  for(const z of [-2.1,2.1]){const sp=make('track sprocket',new T.CylinderGeometry(.43,.43,.9,14),mat(0x3b4043,.6,.3),x,.43,z,g);sp.rotation.z=Math.PI/2;}
  for(const z of [-1.2,0,1.2]){const r=make('track roller',new T.CylinderGeometry(.26,.26,.95,12),mat(0x6a7276,.5,.4),x,.3,z,g);r.rotation.z=Math.PI/2;}
 }
 box('undercarriage frame',[2.3,.45,3.4],[0,.85,0],0x303436,g);
 make('swing ring',new T.CylinderGeometry(.95,.95,.22,20),mat(0x2b2f31,.5,.4),0,1.15,0,g);
 box('excavator house',[2.7,1.0,3.3],[0,1.75,.2],yellow,g);
 box('engine hood',[2.2,.4,1.6],[0,2.4,1.2],0xc98d1a,g);
 box('counterweight',[2.5,1.05,.85],[0,1.8,2.1],0x2f3234,g);
 box('operator cab',[1.25,1.5,1.5],[-.75,2.7,-.85],yellow,g);
 box('cab glass',[1.18,.95,.06],[-.75,2.85,-1.63],mat(0x1d252b,.2,.4),g);
 box('cab side glass',[.06,.95,1.1],[-1.4,2.85,-.85],mat(0x1d252b,.2,.4),g);
 const exhaust=make('exhaust stack',new T.CylinderGeometry(.08,.08,.8,8),mat(0x222222),.8,2.9,1.5,g);exhaust.castShadow=true;
 // Boom, stick and bucket.
 const boom=new T.Group();boom.position.set(.35,2.0,-1.4);boom.rotation.x=.55;g.add(boom);
 box('boom',[.5,.6,3.8],[0,0,-1.9],yellow,boom);
 const stick=new T.Group();stick.position.set(0,0,-3.8);stick.rotation.x=-1.5;boom.add(stick);
 box('stick',[.38,.45,2.5],[0,0,-1.25],yellow,stick);
 const bucket=new T.Group();bucket.position.set(0,0,-2.5);bucket.rotation.x=-.8;stick.add(bucket);
 box('bucket',[1.1,.8,.9],[0,-.3,-.4],steel,bucket);
 for(let i=-2;i<=2;i++)box('bucket tooth',[.1,.25,.14],[i*.22,-.78,-.78],0x777f83,bucket);
 return g;
}

function createRuntime(T,scene,host,s,ctx){
 const hud=createLevelHud(host);
 dressExcavator(T,s.pickup,scene);
 // The collision outline must follow the excavator, not the pickup it replaced.
 s.pickup.userData.rollHull=ctx.rollHull(T,s.pickup);
 const uprightBar=hud.bar('UPRIGHT','#4aa86a');
 let announced=false;
 ctx.notify('TRENCH: the excavator is on its side. Rig LINE A and B, roll it upright, then pull it out of the trench.');
 return {
  update(s){
   hud.syncMenu();
   const upright=isUpright(s.pickRoll),inTrench=trenchDepth(s.pickPos.x,s.pickPos.z)>.05;
   if(upright&&!announced){announced=true;ctx.notify('UPRIGHT! Now winch the excavator up the ramp to the green zone.');}
   if(!upright)announced=false;
   uprightBar.set(uprightFraction(s.pickRoll),Math.round(Math.abs(s.pickRoll)*180/Math.PI)+'\u00b0 tilt');
   hud.set('TRENCH EXCAVATOR',s.jobDone?['Excavator is out. Job complete.']:!upright?['Excavator is on its side.','Use both lines to roll it upright.']:inTrench?['Upright. Pull it up the ramp out of the trench.']:['Out of the trench. Finish in the green zone.']);
  },
  interceptComplete(){return false;},
  reset(){announced=false;},
  dispose(){hud.dispose();}
 };
}
export const trenchExcavatorLevel={job,site,buildSite,createRuntime};
