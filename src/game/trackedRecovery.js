// Game-tuned recovery dynamics. The values are for the simulation.
export const DESERT_INDEX=9;
export const DESERT_SITE={kind:'desert',start:{x:0,z:-70},goals:[{x:0,z:-65,r:7}],bounds:{minX:-35,maxX:35,minZ:-164,maxZ:-55}};
export function desertSurface(x,z){
 const sand=Math.max(0,Math.min(1,(Math.abs(x)-4)/8));
 return {name:sand>.5?'LOOSE SAND':'HARDPACK',traction:.92-.49*sand,lateralGrip:.84-.45*sand,drag:.55+1.7*sand,depth:0,sand};
}
export function desertHeight(x,z){
 const ridge=3.7*Math.exp(-(((z+112)/15)**2));
 return .04+ridge+desertSurface(x,z).sand*(.65*Math.sin(z*.14+x*.23)+.37*Math.cos(x*.51)-.6);
}
export function trackMotion(throttle,steer,speed,grip){
 return {left:throttle+steer*.8,right:throttle-steer*.8,yaw:steer*(.48+Math.min(1,Math.abs(speed)*.14))*grip};
}
export function cableBreaks(distance,spool,pathSpeed,limit){
 return distance>spool&&Math.max(0,distance-spool)*7200+Math.max(0,pathSpeed)*1000>limit*1.48;
}

// The damaged track scrubs against the ground. Apply resistance to the
// predicted speed so a stationary casualty does not creep down shallow grades.
export function damagedTrackSpeed(speed,sand,powered,seconds){
 const drag=powered?.14+.29*sand:3.8+.9*sand;
 return Math.max(0,speed-drag*seconds);
}

export function tankAhead(x,z,yaw){
 return x*Math.sin(yaw)-z*Math.cos(yaw)>3 && Math.abs(x*Math.cos(yaw)+z*Math.sin(yaw))<5;
}

export function trackServiceReady(surface,truckSpeed,tankSpeed,distance,parked,connected){
 return surface.sand<=.44&&truckSpeed<.25&&tankSpeed<.25&&distance<=18&&parked&&!connected;
}

// Local coordinates in the game models. The tow constraint uses the pintle's
// longitudinal offset and the distance to the Abrams' center.
export const HERCULES_PINTLE={x:0,y:1.03,z:3.28};
export const ABRAMS_TOW_LUG={x:1.08,y:.96,z:3.14};
export const TANK_TOW_DISTANCE=8.65;

export function tankTowAlignment(lateral,distance,yawError){
 return Math.abs(lateral)<=1 && Math.abs(distance-TANK_TOW_DISTANCE)<=1.15 && Math.abs(Math.cos(yawError))>=.96;
}
