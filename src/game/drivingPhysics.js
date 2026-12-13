// Game-tuned vehicle controls, not real truck performance specifications.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function steeringStep(previous,input,sensitivity,speed,dt,heavy=false,urban=false){
 // Quicker steering: more lock at road speed and a faster turn-in for every rig.
 const profile=urban?{max:.82,falloff:.44,rate:3.9}:heavy?{max:.52,falloff:.30,rate:1.8}:{max:.66,falloff:.30,rate:3.8};
 const max=profile.max-Math.min(profile.falloff,Math.abs(speed)/24*profile.falloff);
 const target=clamp(input*sensitivity,-1,1)*max;
 const change=profile.rate*Math.max(0,dt);
 return previous+clamp(target-previous,-change,change);
}
export function brakeStep(speed,rate,dt){
 const remaining=Math.max(0,Math.abs(speed)-Math.max(0,rate)*Math.max(0,dt));
 return remaining===0?0:Math.sign(speed)*remaining;
}
export function chassisGrade(slope,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {pitch:clamp(-Math.atan(-s*slope.x+c*slope.z),-.30,.30),roll:clamp(Math.atan(c*slope.x+s*slope.z),-.48,.48)};
}
export function cameraGroundClearance(position,ground,clearance=1.15){
 // Never let touch orbit, zoom or a hook view put the camera below the mesh.
 return {...position,y:Math.max(position.y,ground(position.x,position.z)+clearance)};
}
