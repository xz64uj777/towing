// Game-only capacities for portable anchors and tree slings.
export function anchorCapacity(surface,slope,tree=false){
 if(tree)return 68000;
 if(surface.depth>.2||slope>.85)return 0;
 if(surface.name.includes('MUD'))return 4500;
 if(surface.name.includes('GRAVEL'))return slope>.45?5000:9000;
 if(surface.name.includes('RUT'))return 5500;
 if(surface.name.includes('GRASS')||surface.name.includes('FOREST'))return 14000;
 if(surface.name==='ICE'||surface.name==='PACKED SNOW')return 18000;
 if(surface.name==='CONCRETE'||surface.name==='BRIDGE DECK'||surface.name==='PAVEMENT')return 44000;
 return slope>.45?10000:22000;
}

export function redirectLoad(tension,previous,anchor,next){
 const a=Math.hypot(previous.x-anchor.x,previous.y-anchor.y,previous.z-anchor.z);
 const b=Math.hypot(next.x-anchor.x,next.y-anchor.y,next.z-anchor.z);
 if(!a||!b)return 0;
 return tension*Math.hypot((previous.x-anchor.x)/a+(next.x-anchor.x)/b,
  (previous.y-anchor.y)/a+(next.y-anchor.y)/b,(previous.z-anchor.z)/a+(next.z-anchor.z)/b);
}

// Game-tuned pullout: irreversible travel accumulates under overload.
export function anchorSlip(load,capacity,travel,dt){
 const ratio=load/Math.max(1,capacity);
 const distance=ratio>1?Math.min(2.5,.45*(ratio-1))*Math.max(0,dt):0;
 return {distance,travel:travel+distance,failed:travel+distance>=.65};
}

// Dig-in / set progress (0 → 1).
// Anchors start at partial capacity and reach full strength after ~0.55 s under load or just sitting.
// Call this every frame while the anchor exists. Returns the effective capacity multiplier.
export function anchorSetProgress(currentProgress, dt, underLoad = false) {
  if (!Number.isFinite(currentProgress)) currentProgress = 0;
  const rate = underLoad ? 2.4 : 1.6;           // reaches 1.0 in ~0.4–0.6 s
  const next = Math.min(1, currentProgress + Math.max(0, dt) * rate);
  return next;
}

// Convenience: returns the capacity the anchor can currently hold.
export function effectiveAnchorCapacity(baseCapacity, setProgress) {
  const p = Number.isFinite(setProgress) ? Math.max(0, Math.min(1, setProgress)) : 0;
  // Starts at 35 % and ramps to 100 %
  return baseCapacity * (0.35 + 0.65 * p);
}
