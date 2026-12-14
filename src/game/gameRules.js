// Testable completion and navigation rules for all seven dispatches.
export function canCompleteJob(kind,{reached,loaded,strapped,hook,recoveryConnected,delivered}) {
 if(!reached) return false;
 if(kind==='tracked')return Boolean(loaded&&!hook);
 if(kind==='tow') return Boolean(delivered&&!loaded&&!strapped);
 if(kind==='woodland') return Boolean(delivered&&!loaded&&!strapped&&!hook);
 if(kind==='flatbed') return Boolean(delivered&&!loaded&&!strapped&&!hook);
 if(kind==='heavy') return Boolean(recoveryConnected);
 if(kind==='recovery') return Boolean(!loaded&&!strapped&&(hook||delivered));
 return Boolean(hook);
}
export const minimapX=x=>70+x*1.5;
export const minimapY=z=>105+z*.9;

// Both front tires must be positioned within the wheel grid before closing the L-arms.
export function wheelLiftCaptureReady({leftError,rightError,facing,height}) {
 return Number.isFinite(leftError)&&Number.isFinite(rightError)&&
  leftError<=1.05&&rightError<=1.05&&facing>=.60&&height<.38;
}

// A synthetic cable wears out above 95% of its rating and parts at full wear.
// Below the band it cools down, so a short spike is survivable.
export function cableOverloadStep(wear,load,limit,seconds){
 if(![wear,load,limit,seconds].every(Number.isFinite)||limit<=0||seconds<=0)return 0;
 const share=load/limit;
 if(share<.95)return Math.max(0,wear-seconds*.60);
 return Math.min(1,wear+((share-.95)/.05)*seconds*.55);
}
export const cableParted=wear=>Number.isFinite(wear)&&wear>=1;
export const TIP_WARNING=.55;

// A rig on outriggers tips when its support stays past the stability limit
// while a winch pulls. Releasing the load recovers the risk over a few seconds.
export function tipOverStep(risk,ratio,seconds,engaged){
 if(!engaged||![risk,ratio,seconds].every(Number.isFinite)||seconds<=0)return 0;
 if(ratio<=1)return Math.max(0,risk-seconds*.55);
 return Math.min(1,risk+(ratio-1)*seconds*2.2);
}
export const truckTipped=risk=>Number.isFinite(risk)&&risk>=1;

// Repair damage is charged in dollars and never exceeds the dispatch pay.
export const addDispatchDamage=(damage,amount,pay)=>Math.max(0,Math.min(Math.max(0,pay),Math.max(0,damage)+Math.max(0,amount)));

// Tension in kN against the game's rated winch capacity.
export function winchLoadBand(tension,limit){const fraction=Number.isFinite(tension)&&Number.isFinite(limit)&&limit>0?Math.max(0,Math.min(1,tension/limit)):0;return {fraction,level:fraction>=.85?'danger':fraction>=.60?'warning':'normal'};}
export const poweredWinchForce=(active,force)=>active&&Number.isFinite(force)?Math.max(0,force):0;
// Fast rolling resistance when the winch motor stops; seconds are frame-delta.
export function stopWinchCoast(speed,seconds){if(!Number.isFinite(speed)||!Number.isFinite(seconds))return 0;const v=Math.max(0,Math.abs(speed)-16*Math.max(0,seconds));return v<.035?0:Math.sign(speed)*v;}

// An idle recovery drum is braked, not free-spooling. A taut cable can therefore
// take opposing load even while its own motor is off. relativeSpeed is positive
// when the vehicle is approaching the guide and negative when moving away.
export function recoveryCableTension(distance,spool,relativeSpeed=0,limit=42000){
 if(![distance,spool,relativeSpeed,limit].every(Number.isFinite)||limit<=0)return 0;
 const stretch=distance-spool;
 if(stretch<=0)return 0;
 return Math.max(0,Math.min(limit,stretch*7200-relativeSpeed*1000));
}
export const canPowerBothRecoveryLines=(lines,ready)=>Boolean(ready&&Array.isArray(lines)&&lines.length===2&&lines.every(line=>line.connected));

// Presets use truck-relative orientation and can zoom without changing the target.
export function cameraPresetPose(mode,truck,yaw,vehicle,zoom=13){
 const scale=Math.max(.4,Math.min(3,zoom/13));
 const f={x:Math.sin(yaw),z:-Math.cos(yaw)},right={x:Math.cos(yaw),z:Math.sin(yaw)};
 const offset=(forward,side,height,lookX=truck.x,lookZ=truck.z,lookY=1.4)=>({
  position:{x:truck.x+f.x*forward*scale+right.x*side*scale,y:height*scale+1,z:truck.z+f.z*forward*scale+right.z*side*scale},
  target:{x:lookX,y:lookY,z:lookZ}
 });
 switch(mode){
  case 'chase':return offset(-7.5,0,3.1,truck.x+f.x*2.8,truck.z+f.z*2.8,1.7);
  case 'reverse':return offset(-3.3,0,6.6,truck.x-f.x*5.5,truck.z-f.z*5.5,.9);
  case 'front':return offset(8.3,0,2.9);
  case 'left':return offset(-1,-8.2,3.2);
  case 'right':return offset(-1,8.2,3.2);
  case 'top':return offset(-1.5,0,13.2);
  case 'hook':{
   const dx=truck.x-vehicle.x,dz=truck.z-vehicle.z,length=Math.max(.01,Math.hypot(dx,dz));
   return {position:{x:vehicle.x-dz/length*5.8*scale+dx/length*2*scale,y:3.6*scale+1,z:vehicle.z+dx/length*5.8*scale+dz/length*2*scale},target:{x:vehicle.x,y:1.35,z:vehicle.z}};
  }
  case 'wide':{
   const dx=vehicle.x-truck.x,dz=vehicle.z-truck.z,length=Math.max(.01,Math.hypot(dx,dz)),mid={x:(truck.x+vehicle.x)/2,z:(truck.z+vehicle.z)/2};
   const distance=Math.min(62,Math.max(11,length*.85+7))*scale;
   return {position:{x:mid.x-dz/length*distance,y:5+Math.min(24,length*.25)*scale,z:mid.z+dx/length*distance},target:{x:mid.x,y:1.4,z:mid.z}};
  }
  default:return offset(-9,0,5);
 }
}

// Outrigger deployment engages the parking brake; stowing riggers does not release it.
export const parkingBrakeForRiggers=(parkingBrake,riggersDeployed)=>Boolean(parkingBrake||riggersDeployed);

// Positive game yaw rotates the front (-Z) toward +X. Pure helpers for both winch systems.
export function recoveryYawMoment(offset,direction,pull){
 return (offset.x*direction.z-offset.z*direction.x)*Math.max(0,pull);
}

export function recoveryEyeSpeed(velocity,offset,direction,yawRate,rollRate=0,yaw=0){
 // The cable responds to the moving eye, not just the chassis center.
 const wx=-Math.sin(yaw)*rollRate, wz=Math.cos(yaw)*rollRate;
 return (velocity.x-yawRate*offset.z-wz*offset.y)*direction.x+
        (velocity.y+wz*offset.x-wx*offset.z)*direction.y+
        (velocity.z+yawRate*offset.x+wx*offset.y)*direction.z;
}

// Game-tuned lateral cable feedback, separate from the casualty's eye torque.
export function sideSlipYawMoment(casualtyVel,pullDirection,tension,scale=.00012){
 if(!casualtyVel||!pullDirection||![casualtyVel.x,casualtyVel.z,pullDirection.x,pullDirection.z,tension,scale].every(Number.isFinite)||tension<=0)return 0;
 const sideSlip=casualtyVel.x*-pullDirection.z+casualtyVel.z*pullDirection.x;
 return sideSlip*tension*scale;
}

// Convert feedback to a small truck yaw rate; planted riggers strongly resist twisting.
export function recoveryTruckSlipYawRate(feedback,traction,supportRatio,rigged){
 if(![feedback,traction,supportRatio].every(Number.isFinite))return 0;
 const grip=Math.max(0,Math.min(1,traction));
 const overload=Math.max(0,Math.min(1,supportRatio-.65));
 const mobility=rigged?.012+.045*(1-grip)+.055*overload:.035+.055*(1-grip);
 const cap=rigged?.035+.045*(1-grip)+.04*overload:.12;
 return Math.max(-cap,Math.min(cap,feedback*mobility));
}

export function recoveryYawStep(rate,moment,mass,seconds,powered){
 // Game-tuned yaw inertia (dispatch tonnes), viscous damping and a speed limit.
 // Braked drums still exert torque; idle winches damp residual movement more strongly.
 const damping=powered?2.6:9;
 const decay=Math.exp(-damping*seconds);
 const next=rate*decay+(moment/(Math.max(1,mass)*1450))*(1-decay)/damping;
 return Math.abs(next)<.0001?0:Math.max(-1.8,Math.min(1.8,next));
}

export function recoveryGroundVelocity(x,z,yaw,roll,seconds){
 // Upright tires resist lateral scrub more than an overturned chassis.
 const rightX=Math.cos(yaw),rightZ=Math.sin(yaw);
 const side=x*rightX+z*rightZ;
 const lateralDrag=3.2+4.8*Math.pow(Math.max(0,Math.cos(roll)),4);
 const removed=side*(1-Math.exp(-lateralDrag*seconds));
 return {x:x-removed*rightX,z:z-removed*rightZ};
}

// Unloaded lift positioning is independent of the parking brake at walking speed.
// A captured axle may only be raised/lowered while stopped and parked.
export function wheelLiftMotionReady({speed,loaded,parkingBrake}){
 return Number.isFinite(speed)&&speed>=0&&(loaded?Boolean(parkingBrake)&&speed<.25:speed<=2.3);
}
export function wheelLiftLockReady({speed,parkingBrake}){
 return Boolean(parkingBrake)&&Number.isFinite(speed)&&speed>=0&&speed<.25;
}

// Both wheel-lift trucks use the same capture/secure interlocks.
export function wheelLiftStrapReady({hasLift,deployed,loaded,armsClosed,height,speed,parkingBrake}){
 return Boolean(hasLift&&deployed&&loaded&&armsClosed&&Number.isFinite(height)&&height>=.45&&wheelLiftLockReady({speed,parkingBrake}));
}


// A captured vehicle can only travel with its axle raised and tires secured.
export function wheelLiftTransportReady({loaded,armsClosed,strapped,height}){
 return !loaded||Boolean(armsClosed&&strapped&&Number.isFinite(height)&&height>=.45);
}
