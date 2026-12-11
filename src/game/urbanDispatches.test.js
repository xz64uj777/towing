import test from 'node:test';
import assert from 'node:assert/strict';
import {urbanAlleyLevel} from './levelUrbanAlley.js';
import {parkadeRecoveryLevel} from './levelParkadeRecovery.js';
import {EXTRA_LEVELS} from './extraLevels.js';

test('both tight-access contracts are assigned to the urban wheel-lift wrecker',()=>{
 for(const level of [urbanAlleyLevel,parkadeRecoveryLevel]){
  assert.equal(level.job.kind,'tow');
  assert.equal(level.job.truck,'urban');
  assert.equal(level.job.vehicle,'suv');
  assert.match(level.job.brief,/wheel-lift/i);
  assert.ok(level.site.bounds.maxX>level.site.bounds.minX);
 }
 assert.equal(urbanAlleyLevel.job.name,'Back-Alley Shuttle');
 assert.equal(parkadeRecoveryLevel.job.name,'Parkade Pillar Run');
});

test('specialist dispatches append after existing extra levels and parkade turn has lower grip',()=>{
 assert.deepEqual(EXTRA_LEVELS.slice(0,4).map(level=>level.job.name),[
  'Night Repo Grab','Flooded Underpass','Low Bridge Box Truck','Trench Excavator'
 ]);
 assert.equal(EXTRA_LEVELS[4],urbanAlleyLevel);
 assert.equal(EXTRA_LEVELS[5],parkadeRecoveryLevel);
 assert.ok(parkadeRecoveryLevel.site.surface(-6,-8).lateralGrip<parkadeRecoveryLevel.site.surface(0,15).lateralGrip);
 assert.ok(urbanAlleyLevel.site.surface(14,-30).traction>.85);
});

import {footprintContact} from './urbanClearanceRuntime.js';
test('urban clearance detects vehicle corners, rotated noses and misses',()=>{
 const pos={x:0,z:0};
 assert.equal(footprintContact(pos,0,1,2,{x:.9,z:2.15,r:.25}),true);
 assert.equal(footprintContact(pos,0,1,2,{x:1.6,z:0,r:.25}),false);
 assert.equal(footprintContact(pos,Math.PI/2,1,2,{x:2.15,z:0,r:.25}),true);
});
