// Live "what is next" checklist for every dispatch family. Pure and testable.
// Milestones run in order, so a finished later step also clears the steps before it.
const flag=step=>Boolean(step);

const TEMPLATES={
 tow:[
  ['capture','Lower the wheel lift and back under the front tires',s=>flag(s.captured)||flag(s.loaded)],
  ['secure','Close the L-arms, raise the lift and fit the tire straps',s=>flag(s.loaded)&&flag(s.strapped)],
  ['deliver','Tow the car to the green depot bay',s=>flag(s.reached)]
 ],
 flatbed:[
  ['ramp','Park, slide the bed out and tilt the ramp down',s=>flag(s.rampReady)||flag(s.loaded)],
  ['aboard','Hook the car and winch it onto the deck',s=>flag(s.loaded)],
  ['secure','Fit all four wheel straps',s=>flag(s.strapped)],
  ['deliver','Tilt up, slide in and drive to the depot',s=>flag(s.reached)],
  ['release','Unload the car, unhook it and stow the deck',s=>flag(s.delivered)]
 ],
 recovery:[
  ['rig','Park on the road and raise the boom',s=>flag(s.parked)&&flag(s.boom)],
  ['connect','Connect the winch hook to the pickup',s=>flag(s.hooked)],
  ['pull','Winch the pickup into the green bay',s=>flag(s.reached)]
 ],
 woodland:[
  ['extract','Winch the truck out of the mud onto firm trail',s=>flag(s.extracted)],
  ['capture','Park, align the wheel lift and raise the front axle',s=>flag(s.loaded)],
  ['secure','Fit the tire straps',s=>flag(s.strapped)],
  ['deliver','Tow back to the trailhead and unload the truck',s=>flag(s.reached)||flag(s.delivered)]
 ],
 heavy:[
  ['rig','Park, deploy the riggers and raise the boom',s=>flag(s.parked)&&flag(s.riggers)&&flag(s.boom)],
  ['connect','Connect the recovery line to the casualty',s=>flag(s.hooked)||(s.lines|0)>0],
  ['right','Winch the casualty back onto its wheels',s=>flag(s.upright)],
  ['zone','Bring every vehicle into the green recovery zone',s=>flag(s.reached)]
 ],
 tracked:[
  ['rig','Park, lower the spade and deploy the line',s=>flag(s.parked)&&flag(s.boom)],
  ['pull','Winch the tank onto firm ground',s=>flag(s.hooked)||flag(s.reached)],
  ['couple','Service the track and couple the tow bar',s=>flag(s.loaded)],
  ['zone','Tow the tank to the outpost',s=>flag(s.reached)]
 ],
 site:[
  ['rig','Rig the truck, connect the line and take the load',s=>flag(s.hooked)||(s.lines|0)>0],
  ['zone','Bring the casualty into the marked zone',s=>flag(s.reached)]
 ]
};

export function dispatchObjectives(kind,state={}){
 const template=TEMPLATES[kind]??TEMPLATES.site;
 const steps=template.map(([id,label,done])=>({id,label,done:Boolean(done(state))}));
 // Milestones are sequential: the furthest finished step clears the ones before it.
 let furthest=-1;
 steps.forEach((step,index)=>{if(step.done)furthest=index;});
 steps.forEach((step,index)=>{if(index<furthest)step.done=true;});
 return steps;
}

// The first unfinished step is the one to show large. Null means the job is done.
export function objectiveProgress(steps){
 const total=Array.isArray(steps)?steps.length:0;
 const done=Array.isArray(steps)?steps.filter(step=>step.done).length:0;
 return {total,done,current:done<total?done:null,next:done<total?steps[done]:null,complete:total>0&&done===total};
}
