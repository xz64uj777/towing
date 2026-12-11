// Level: Low Bridge Box Truck. A box truck is wedged under an overpass.
// Let air out of all four tires to lower it, then winch or tow it out with the rotator.
// Pulling hard while it is still wedged scrapes the roof and builds up damage.
import {kit,createLevelHud,clamp,smooth} from './levelKit.js';

export const BRIDGE_WEDGE_Z=-60;          // where the truck is stuck
export const BRIDGE_OVERLAP=.30;          // metres the roof is too tall for the bridge
export const BRIDGE_DROP_PER_TIRE=.09;    // metres of roof height gained when one tire is fully flat
export const BRIDGE_DEFLATE_SECONDS=2.6;  // time to let one tire down
export const BRIDGE_SLACK=.35;            // metres it can rock while wedged
export const BRIDGE_PULL_START=8000;      // newtons of cable pull before the roof scrapes
export const BRIDGE_DAMAGE_RATE=9;        // damage % per second at a full-strength pull

export const roofLowering=tires=>tires.reduce((sum,v)=>sum+clamp(v,0,1)*BRIDGE_DROP_PER_TIRE,0);
export const roofOverlap=tires=>Math.max(0,BRIDGE_OVERLAP-roofLowering(tires));
export const isWedged=tires=>roofOverlap(tires)>1e-6;
// Let one tire down a little; `selected` tires deflate toward flat.
export const deflateStep=(tires,selected,dt)=>tires.map((v,i)=>selected[i]?clamp(v+dt/BRIDGE_DEFLATE_SECONDS,0,1):v);
// While wedged the truck can only rock a little. Returns clamped z and the damage added this step.
export function wedgeStep({z,pull,wedged,dt}){
 if(!wedged)return {z,damage:0,blocked:false};
 const nextZ=clamp(z,BRIDGE_WEDGE_Z-BRIDGE_SLACK,BRIDGE_WEDGE_Z+BRIDGE_SLACK);
 const over=Math.max(0,pull-BRIDGE_PULL_START)/50000;
 return {z:nextZ,damage:Math.min(1,over)*BRIDGE_DAMAGE_RATE*dt,blocked:nextZ!==z||over>0};
}

const job={
 name:'Low Bridge Box Truck',x:0,z:BRIDGE_WEDGE_Z,pay:4400,kind:'heavy',truck:'rotator',weight:9,roll:0,boxTruck:true,
 brief:'A box truck is jammed under a low bridge. Tap the tire buttons to let the air out and lower the roof, then use LINE A and B to pull it out into the green zone. Pulling hard before the roof is clear scrapes it and adds damage. Too much damage fails the job.'
};
const site={kind:'lowbridge',start:{x:0,z:-26},goals:[{x:0,z:-42,r:4.2}],bounds:{minX:-12,maxX:12,minZ:-100,maxZ:34}};

let deckMesh=null,clearanceBeam=null;
function buildSite(T,scene){
 const {box,make,mat,flat}=kit(T,scene);
 const obstacles=[];
 const ground=make('low bridge ground',new T.PlaneGeometry(260,260),mat(0x59644a,1),0,-.04,-30);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 box('road asphalt',[11,.1,150],[0,-.01,-30],0x42474a);
 for(const x of [-5.2,5.2])flat('road edge line',[.12,.02,150],[x,.05,-30],0xdad8c0);
 for(let z=42;z>-104;z-=8)flat('road centre dash',[.13,.02,3.4],[0,.05,z],0xe4dfc6);
 // The bridge: abutments each side, deck with its underside set to the truck's roof by the runtime.
 for(const side of [-1,1]){
  box('bridge abutment',[3,5.2,13],[side*9.2,2.6,-60],0x9a9a92);
  box('bridge embankment',[22,5.2,13],[side*(10.7+11),2.6,-60],0x5f5d49);
  obstacles.push({x:side*9.6,z:-64,r:1.1,label:'abutment'},{x:side*9.6,z:-56,r:1.1,label:'abutment'});
 }
 deckMesh=box('low bridge deck',[60,1.1,13],[0,4.6,-60],0x8c8d86);
 clearanceBeam=box('low bridge clearance beam',[14,.35,.3],[0,3.9,-53.4],0xe5b84a);
 // Roadside warning markings, visible from the approach.
 for(let x=-4.8;x<=4.8;x+=1.2)flat('clearance warning road stripe',[.55,.016,.24],[x,.061,-48],0xe5b84a);
 for(const side of [-1,1])for(const z of [-65,-55]){
  box('abutment reflector',[.13,.48,.18],[side*7.68,1.2,z],0xe5b84a);
 }
 // Warning signs and cones before the bridge.
 box('low clearance sign',[1.4,.9,.1],[6.2,2.1,-45],0xe5b84a);box('sign pole',[.1,2,.1],[6.2,1,-45],0x66737e);
 for(const [x,z] of [[-4,-46],[-4,-44],[4,-46]]){
  const cone=make('cone',new T.ConeGeometry(.28,.7,12),mat(0xe0742c,.7),x,.35,z);cone.castShadow=true;
  obstacles.push({x,z,r:.4,label:'cone'});
 }
 return {ground,obstacles,waterNormal:null};
}

function createRuntime(T,scene,host,s,ctx){
 const hud=createLevelHud(host);
 // Put the underside of the deck a little below the roof so the truck is visibly wedged.
 const roof=new T.Box3().setFromObject(s.pickup).max.y;
 if(deckMesh){deckMesh.position.y=roof-BRIDGE_OVERLAP+.55;if(clearanceBeam)clearanceBeam.position.y=deckMesh.position.y-.55+.175;}
 let tires=[0,0,0,0],selected=[false,false,false,false],damage=0,failed=false,freedNotified=false,lastZ=s.pickPos.z;
 const wheels=s.pickup.userData.wheels||[];
 const labels=['FRONT LEFT','FRONT RIGHT','REAR LEFT','REAR RIGHT'],short=['FL','FR','RL','RR'];
 const tireBar=hud.bar('TIRE AIR OUT','#4aa8d9'),damageBar=hud.bar('ROOF DAMAGE','#d9534f');
 labels.forEach((label,i)=>hud.button(short[i],()=>{selected[i]=true;ctx.notify('SSSS... letting air out of the '+label.toLowerCase()+' tire.');}));
 hud.button('ALL',()=>{selected=[true,true,true,true];ctx.notify('SSSS... letting air out of all four tires.');});
 ctx.notify('LOW BRIDGE: the box truck is wedged. Let the air out of all four tires to lower it, then pull it out gently.');
 return {
  update(s,h){
   hud.syncMenu();
   tires=deflateStep(tires,selected,h);
   const lowering=roofLowering(tires),wedged=isWedged(tires);
   // Flatten the tires a little and sink the body by the lowering amount.
   s.pickup.position.y-=lowering;
   wheels.forEach((w,i)=>{const d=tires[i%4];w.scale.set(1-.16*d,1,1-.16*d);});
   if(!failed&&!s.jobDone){
    const pull=s.recoveryLines.reduce((sum,l)=>sum+(l.connected?Math.max(0,l.tension||0):0),0);
    const r=wedgeStep({z:s.pickPos.z,pull,wedged,dt:h});
    if(wedged){
     if(r.z!==s.pickPos.z){s.pickPos.z=r.z;s.pickVel.set(0,0,0);}
     damage=Math.min(100,damage+r.damage);
     if(r.damage>0&&Math.floor(damage/25)!==Math.floor((damage-r.damage)/25))ctx.notify('SCRAPE! The roof is catching the bridge. Let more air out before pulling.');
    }else if(!freedNotified){freedNotified=true;ctx.notify('ROOF CLEAR. The truck can roll free. Pull it out to the green zone.');}
    if(damage>=100){failed=true;s.siteFailed=true;for(const l of s.recoveryLines){l.connected=false;l.motor=0;l.tension=0;}ctx.notify('JOB FAILED: the roof was torn up under the bridge. MENU > RESTART JOB.');}
   }
   lastZ=s.pickPos.z;
   const avg=tires.reduce((a,b)=>a+b,0)/4;
   tireBar.set(avg,Math.round(avg*100)+'%');damageBar.set(damage/100,Math.round(damage)+'%');
   hud.set('LOW BRIDGE BOX TRUCK',failed?['JOB FAILED - restart from MENU']:s.jobDone?['Truck is out. Job complete.']:wedged?['Wedged: roof '+Math.ceil(roofOverlap(tires)*100)+' cm too tall. Tap FL/FR/RL/RR or ALL to let air out.']:['Roof is clear. Pull the truck out to the green zone.']);
  },
  snapshot(){return {kind:'lowbridge',tires:tires.map(v=>Math.round(v*1000)/1000),selected:[...selected],damage:Math.round(damage*10)/10,failed};},
  restore(v){if(v?.kind!=='lowbridge')return;if(Array.isArray(v.tires)&&v.tires.length===4)tires=v.tires.map(n=>clamp(Number.isFinite(n)?n:0,0,1));if(Array.isArray(v.selected)&&v.selected.length===4)selected=v.selected.map(n=>n===true);damage=clamp(Number.isFinite(v.damage)?v.damage:0,0,100);failed=v.failed===true||damage>=100;freedNotified=!isWedged(tires);},
  interceptComplete(){return false;},
  reset(){
   tires=[0,0,0,0];selected=[false,false,false,false];damage=0;failed=false;freedNotified=false;
   wheels.forEach(w=>w.scale.set(1,1,1));
  },
  dispose(){hud.dispose();deckMesh=null;clearanceBeam=null;}
 };
}
export const lowBridgeLevel={job,site,buildSite,createRuntime};
