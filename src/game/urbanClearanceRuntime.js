import {createLevelHud} from './levelKit.js';

// Game rule: strikes represent gameplay contact with marked hazards, not real vehicle damage.
export function createUrbanClearanceRuntime(host,ctx,{heading,limit=3,objective}){
 const hud=createLevelHud(host),bar=hud.bar('CLEARANCE STRIKES','#e35f52'),touching=new Set();
 let strikes=0,failed=false;
 const near=(s,o)=>Math.hypot(s.pos.x-o.x,s.pos.z-o.z)<(o.r??.35)+2.05;
 return {
  obstacleContact(s,o){
   if(!o.hazard||touching.has(o)||failed)return;
   touching.add(o);strikes++;
   ctx.notify('CLEARANCE CONTACT '+strikes+'/'+limit+' • '+(o.label??'marked obstacle')+'. Slow down and leave more room.');
   if(strikes>=limit){failed=true;s.siteFailed=true;s.vel.set(0,0,0);ctx.notify('JOB FAILED: too many clearance contacts. MENU > RESTART JOB.');}
  },
  update(s){
   for(const o of touching)if(!near(s,o))touching.delete(o);
   bar.set(strikes/limit,`${strikes}/${limit}`);hud.syncMenu();
   hud.set(heading,failed?['Job failed — restart from MENU']:s.jobDone?['Vehicle delivered. Dispatch complete.']:[objective,`${limit-strikes} clearance contacts remaining`]);
  },
  interceptComplete(){return false;},
  reset(){strikes=0;failed=false;touching.clear();},
  dispose(){hud.dispose();}
 };
}
