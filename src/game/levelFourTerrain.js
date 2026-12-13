// Shared steep ravine heightfield for advanced heavy-recovery dispatches. Identical height function drives the scene mesh,
// winch targets, truck suspension, placed anchors and steep-slope forces.
// Eighteen metres (about 59 feet) deep: an eroded steep-sided gorge, not a ditch.
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
export const LEVEL_FOUR_DEPTH_METRES=18;
export const LEVEL_FOUR_STAGING={x:0,z:-49};
// Two collapsed sinkholes in the ravine floor. The truck can drive into them and
// must winch back out; the bowl is part of the shared heightfield.
export const RAVINE_SINKHOLES=Object.freeze([
 {x:-16,z:-70,r:4.6,depth:2.4},
 {x:-19.5,z:-104,r:4.1,depth:2.1}
]);
function sinkholeDrop(x,z){
 let drop=0;
 for(const hole of RAVINE_SINKHOLES){
  const q=Math.hypot(x-hole.x,z-hole.z)/hole.r;
  if(q<1)drop=Math.max(drop,hole.depth*(1-smooth(.34,1,q)));
 }
 return drop;
}
// Metres the sinkhole lowers the ground at this point (0 outside every pit).
export const ravineSinkholeDepth=(x,z)=>sinkholeDrop(x,z);
export function levelFourHeight(x,z){
 const distance=-z,west=-x;
 // Channel is cut beside the west road shoulder. It has tapered head and tail
 // and a narrow, shaded river bottom, with the far bank climbing to a ridge.
 const reach=smooth(34,48,distance)*(1-smooth(99,122,distance));
 const lip=6.2+.55*Math.sin((z+63)*.115);
 const nearWall=.70*smooth(lip,lip+4.7,west)+.30*smooth(lip+4.7,lip+13.4,west);
 const oppositeBank=smooth(29,45,west)*LEVEL_FOUR_DEPTH_METRES*reach;
 const mountain=23*smooth(42,78,west)*(.82+.18*Math.sin(z*.035+1.3));
 const erosion=(Math.sin(x*.27+z*.13)+Math.sin(x*.55-z*.23)*.5)*.16*smooth(6.3,15,west);
 return -.12-LEVEL_FOUR_DEPTH_METRES*nearWall*reach+oppositeBank+mountain+erosion-sinkholeDrop(x,z);
}
export function levelFourSlope(x,z){
 const h=.35;
 return {x:(levelFourHeight(x+h,z)-levelFourHeight(x-h,z))/(2*h),
         z:(levelFourHeight(x,z+h)-levelFourHeight(x,z-h))/(2*h)};
}
export function levelFourDownhillAcceleration(x,z,strength=1){
 const slope=levelFourSlope(x,z),d=1+slope.x*slope.x+slope.z*slope.z;
 return {x:-9.81*strength*slope.x/d,z:-9.81*strength*slope.z/d};
}
