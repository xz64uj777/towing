import test from 'node:test';
import assert from 'node:assert/strict';
import {steeringStep} from './drivingPhysics.js';

test('urban wrecker gains steering angle faster than the standard truck',()=>{
 const ordinary=steeringStep(0,1,1,0,.2,false,false);
 const urban=steeringStep(0,1,1,0,.2,false,true);
 assert.ok(urban>ordinary,'compact wheelbase should respond more quickly');
 assert.ok(urban<=.78);
});

test('urban wrecker has a larger low-speed steering lock but still loses lock with speed',()=>{
 const standard=steeringStep(0,1,1,0,1,false,false);
 const urban=steeringStep(0,1,1,0,1,false,true);
 const urbanFast=steeringStep(0,1,1,12,1,false,true);
 assert.ok(urban>standard);
 assert.ok(urbanFast<urban,'high speed should reduce steering lock');
 assert.ok(urbanFast>0);
});
