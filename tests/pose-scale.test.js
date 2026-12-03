import test from 'node:test';
import assert from 'node:assert/strict';
import {BODY,estimateScale,poseAnchor} from '../src/scene/pose-scale.js';
test('uniform zoom does not change normalized body dimensions',()=>{
  for(const factor of [.5,1,2,4]){
    const scale=estimateScale(BODY.shoulders*factor,BODY.length*factor);
    assert.ok(Math.abs(scale-factor)<1e-9);
    assert.ok(Math.abs(BODY.shoulders*factor/scale-BODY.shoulders)<1e-9);
  }
});
test('close cropped frame with very wide shoulders does not widen avatar',()=>{
  const scale=estimateScale(3.5,2.2);
  assert.ok(3.5/scale<=BODY.shoulders+1e-9);
});
test('torso height preserves zoom estimate when shoulders foreshorten',()=>{
  assert.equal(estimateScale(.4,1.92),2);
});
test('shoulders alone and missing measurements have finite fallbacks',()=>{
  assert.equal(estimateScale(1.28,undefined),2);
  assert.equal(estimateScale(0,undefined,2),2);
  assert.ok(poseAnchor(10,10,.3).every(Number.isFinite));
});
