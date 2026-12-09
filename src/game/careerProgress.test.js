import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareerProfile,normalizeCareerProfile,canLaunchCareerJob,buyCareerTruck,completeCareerJob,acceptCareerJob} from './careerProgress.js';

const jobs=[{truck:'light'},{truck:'flatbed'},{truck:'medium'}];
const truckIds=['light','flatbed','medium'];

test('new career starts with one starter truck and only the first contract unlocked',()=>{
 const profile=createCareerProfile('light',jobs.length);
 assert.equal(profile.mode,'career');
 assert.deepEqual(profile.owned,['light']);
 assert.equal(profile.unlockedJobs,1);
 assert.equal(canLaunchCareerJob(profile,0,jobs[0]),true);
 assert.equal(canLaunchCareerJob(profile,1,jobs[1]),false);
});

test('career payout unlocks only the next sequential contract and holds the completed job',()=>{
 const first=createCareerProfile('light',jobs.length);
 const after=completeCareerJob(first,0,450,jobs.length);
 assert.equal(after.cash,450);
 assert.equal(after.completed,1);
 assert.equal(after.job,0);
 assert.equal(after.unlockedJobs,2);
 assert.equal(canLaunchCareerJob(after,1,jobs[1]),false,'assigned truck must be owned');
});

test('career can buy an assigned truck only with enough earnings',()=>{
 const profile={...completeCareerJob(createCareerProfile('light',3),0,450,3)};
 const short=buyCareerTruck(profile,'flatbed',500);
 assert.equal(short.ok,false);
 assert.equal(short.reason,'funds');
 assert.equal(profile.cash,450,'failed purchase does not mutate balance');
 const bought=buyCareerTruck(profile,'flatbed',400);
 assert.equal(bought.ok,true);
 assert.equal(bought.profile.cash,50);
 assert.deepEqual(bought.profile.owned,['light','flatbed']);
 assert.equal(canLaunchCareerJob(bought.profile,1,jobs[1]),true);
});

test('test mode cannot use career truck-purchase helper',()=>{
 const result=buyCareerTruck({mode:'test',cash:5000,owned:[]},'rotator',1);
 assert.equal(result.ok,false);
 assert.equal(result.reason,'not-career');
});

test('career job acceptance rejects locked or unowned dispatches and selects its assigned truck',()=>{
 const profile=createCareerProfile('light',3);
 assert.equal(acceptCareerJob(profile,1,jobs[1]).reason,'locked');
 const unlocked=completeCareerJob(profile,0,450,3);
 const missing=acceptCareerJob(unlocked,1,jobs[1]);
 assert.equal(missing.reason,'truck');
 const owned={...unlocked,owned:['light','flatbed']};
 const accepted=acceptCareerJob(owned,1,jobs[1]);
 assert.equal(accepted.ok,true);
 assert.equal(accepted.profile.job,1);
 assert.equal(accepted.profile.selected,'flatbed');
});

test('career completion is awarded only after the final contract',()=>{
 const profile={...createCareerProfile('light',2),unlockedJobs:2};
 assert.equal(completeCareerJob(profile,0,10,2).careerComplete,false);
 assert.equal(completeCareerJob(profile,1,20,2).careerComplete,true);
});

test('career save normalization filters invalid trucks and clamps progression',()=>{
 const normalized=normalizeCareerProfile({mode:'test',cash:-5,job:99,unlockedJobs:99,owned:['light','unknown'],selected:'unknown',engine:8},{jobCount:3,truckIds,starterTruck:'light'});
 assert.equal(normalized.mode,'career');
 assert.equal(normalized.cash,0);
 assert.equal(normalized.job,2);
 assert.equal(normalized.unlockedJobs,3);
 assert.deepEqual(normalized.owned,['light']);
 assert.equal(normalized.selected,'light');
 assert.equal(normalized.engine,3);
});
