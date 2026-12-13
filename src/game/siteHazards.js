// Ground hazards on the off-road sites: rock strikes and sinkhole grip.
// Pure gameplay rules so the values stay testable; the scene only draws them.
export const ROCK_STRIKE_MIN_SPEED=2.2;   // m/s below which a bump costs nothing
export const ROCK_STRIKE_MAX_DAMAGE=420;  // dollars for a full-speed hit
export const PIT_GRIP_MIN=.16;            // share of traction left in a deep pit

export function rockImpactDamage(speed){
 if(!Number.isFinite(speed)||speed<=ROCK_STRIKE_MIN_SPEED)return 0;
 return Math.min(ROCK_STRIKE_MAX_DAMAGE,Math.round((speed-ROCK_STRIKE_MIN_SPEED)*46));
}

export function pitGrip(depth){
 if(!Number.isFinite(depth)||depth<=0)return 1;
 return Math.max(PIT_GRIP_MIN,1-depth*.62);
}

// A rig sitting in a pit cannot climb out on engine power alone.
export function sunkInPit(depth,speed){
 return Number.isFinite(depth)&&Number.isFinite(speed)&&depth>.85&&speed<1.4;
}
