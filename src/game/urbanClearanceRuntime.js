import {createLevelHud} from './levelKit.js';

// Circle versus oriented footprint, including the corners of a trailing vehicle.
export function footprintContact(pos,yaw,halfWidth,halfLength,obstacle,margin=0){
 const dx=obstacle.x-pos.x,dz=obstacle.z-pos.z,c=Math.cos(yaw),s=Math.sin(yaw);
 const x=dx*c+dz*s,z=-dx*s+dz*c;
 const gapX=Math.max(0,Math.abs(x)-halfWidth),gapZ=Math.max(0,Math.abs(z)-halfLength);
 return Math.hypot(gapX,gapZ)<=(obstacle.r??.35)+margin;
}
export function createUrbanClearanceRuntime(host,ctx,{heading,limit=3,objective}){
 const hud=createLevelHud(host),bar=hud.bar('STRIKES','#e35f52'),touching=new Set();
 let strikes=0,failed=false;
 const near=(s,o,margin=0)=>{
  const truck=footprintContact(s.pos,s.yaw,1.08,2.35,o,margin);
  const k=s.pickup?.userData?.scale??1;
  const casualty=s.loaded&&footprintContact(s.pickPos,s.pickYaw,1.06*k,2.2*k,o,margin);
  return truck||casualty;
 };
 const contact=(s,o)=>{
  if(!o.hazard||touching.has(o)||failed||s.jobDone)return;
  touching.add(o);strikes++;
  ctx.notify('CLEARANCE CONTACT '+strikes+'/'+limit+' • '+(o.label??'marked obstacle')+'. Slow down and leave more room.');
  if(strikes>=limit){failed=true;s.siteFailed=true;s.vel.set(0,0,0);s.pickVel?.set(0,0,0);s.parkingBrake=true;s.throttle=0;ctx.notify('JOB FAILED: too many clearance contacts. MENU > RESTART JOB.');}
 };
 return {
  obstacleContact(s,o){if(near(s,o,.10))contact(s,o);},
  update(s,_h,obstacles=[]){
   for(const o of touching)if(!near(s,o,.35))touching.delete(o);
   for(const o of obstacles)if(o.hazard&&near(s,o))contact(s,o);
   if(failed){s.siteFailed=true;s.parkingBrake=true;s.throttle=0;s.vel.set(0,0,0);}
   bar.set(strikes/limit,`${strikes}/${limit}`);hud.syncMenu();
   hud.set(heading,failed?['Job failed — restart from MENU']:s.jobDone?['Vehicle delivered. Dispatch complete.']:[objective,`${limit-strikes} clearance contacts remaining`]);
  },
  snapshot(){return {kind:'urban-clearance',strikes,failed};},
  restore(v){if(v?.kind!=='urban-clearance')return;strikes=Math.max(0,Math.min(limit,Number.isInteger(v.strikes)?v.strikes:0));failed=v.failed===true||strikes>=limit;touching.clear();},
  interceptComplete(){return false;},
  reset(){strikes=0;failed=false;touching.clear();},
  dispose(){hud.dispose();}
 };
}
