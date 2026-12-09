export const CAREER_MODE='career';
export const TEST_MODE='test';

export function createCareerProfile(starterTruck='light',jobCount=0){
 return {mode:CAREER_MODE,cash:0,completed:0,engine:0,winch:0,owned:[starterTruck],selected:starterTruck,job:0,jobCount,unlockedJobs:1};
}

export function normalizeCareerProfile(profile,{jobCount,truckIds,starterTruck='light'}={}){
 const safe=createCareerProfile(starterTruck,jobCount??profile?.jobCount??0);
 const owned=[...new Set((Array.isArray(profile?.owned)?profile.owned:[]).filter(id=>truckIds?.includes(id)))];
 if(!owned.includes(starterTruck))owned.unshift(starterTruck);
 const maxJobs=Math.max(1,jobCount??profile?.jobCount??1);
 const job=Math.max(0,Math.min(maxJobs-1,Number.isInteger(profile?.job)?profile.job:0));
 const unlockedJobs=Math.max(1,Math.min(maxJobs,Number.isInteger(profile?.unlockedJobs)?profile.unlockedJobs:1));
 return {...safe,...profile,mode:CAREER_MODE,jobCount:maxJobs,job,unlockedJobs,owned,
  selected:owned.includes(profile?.selected)?profile.selected:starterTruck,
  cash:Math.max(0,Number.isFinite(profile?.cash)?profile.cash:0),
  completed:Math.max(0,Number.isInteger(profile?.completed)?profile.completed:0),
  engine:Math.max(0,Math.min(3,Number.isInteger(profile?.engine)?profile.engine:0)),
  winch:Math.max(0,Math.min(3,Number.isInteger(profile?.winch)?profile.winch:0))};
}

export function canLaunchCareerJob(profile,index,job){
 return profile?.mode===CAREER_MODE&&Number.isInteger(index)&&index>=0&&index<profile.unlockedJobs&&!!job&&profile.owned.includes(job.truck);
}

export function buyCareerTruck(profile,truckId,price){
 if(profile?.mode!==CAREER_MODE)return {ok:false,reason:'not-career',profile};
 if(profile.owned.includes(truckId))return {ok:false,reason:'owned',profile};
 if(!Number.isFinite(price)||price<0||profile.cash<price)return {ok:false,reason:'funds',profile};
 return {ok:true,profile:{...profile,cash:profile.cash-price,owned:[...profile.owned,truckId]}};
}

export function completeCareerJob(profile,jobIndex,reward,jobCount=profile.jobCount){
 const maxJobs=Math.max(1,jobCount||1);
 const finalJob=jobIndex>=maxJobs-1;
 return {...profile,mode:CAREER_MODE,cash:Math.max(0,profile.cash+Math.max(0,reward)),completed:profile.completed+1,
  job:jobIndex,jobCount:maxJobs,unlockedJobs:Math.min(maxJobs,Math.max(profile.unlockedJobs,Math.min(maxJobs,jobIndex+2))),
  careerComplete:finalJob&&profile.unlockedJobs>=maxJobs};
}

export function acceptCareerJob(profile,index,job){
 if(!canLaunchCareerJob(profile,index,job))return {ok:false,reason:index>=profile?.unlockedJobs?'locked':'truck',profile};
 return {ok:true,profile:{...profile,job:index,selected:job.truck}};
}
