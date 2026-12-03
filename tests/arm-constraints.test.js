import test from 'node:test';
import assert from 'node:assert/strict';
import {solveArm} from '../src/scene/arm-constraints.js';
const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const check=(s,r)=>{assert.ok([...r.elbow,...r.wrist].every(Number.isFinite));assert.ok(r.flexion>=1.999&&r.flexion<=150.001);assert.ok(Math.abs(d(s,r.elbow)-r.upper)<1e-6);assert.ok(Math.abs(d(r.elbow,r.wrist)-r.lower)<1e-6);};
test('preserves valid frontal 90-degree bend',()=>{const s=[0,0,0],e=[0,-1,0],w=[1,-1,0],r=solveArm(s,e,w,1);check(s,r);assert.ok(d(e,r.elbow)<1e-6);assert.ok(d(w,r.wrist)<1e-6);});
test('straight and fully folded are limited',()=>{const s=[0,0,0];for(const w of [[0,-2,0],[0,0,0]])check(s,solveArm(s,[0,-1,0],w,1));});
test('rejects near-straight ambiguous pole reversal',()=>{const state={};solveArm([0,0,0],[.06,-1,0],[0,-2,0],1,state);const r=solveArm([0,0,0],[-.06,-1,0],[0,-2,0],1,state,{confidence:.3});assert.ok(r.elbow[0]>0);});
test('allows deliberate pole reversal across multiple frames',()=>{const state={};solveArm([0,0,0],[1,-1,0],[0,-2,0],1,state);let r;for(let i=0;i<60;i++)r=solveArm([0,0,0],[-1,-1,0],[0,-2,0],1,state,{confidence:1,dt:1/60});assert.ok(r.elbow[0]<-.9);});
test('front clearance when feasible',()=>{const s=[0,0,0];const r=solveArm(s,[0,-1,0],[1,-1,0],1,{}, {clearance:.4});check(s,r);assert.ok(r.elbow[2]>=.399);});
test('degenerate points stay finite',()=>{const s=[0,0,0];check(s,solveArm(s,s,s,1));});
test('varied poses retain segment lengths and flexion limits',()=>{let seed=123;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32*4-2;};const state={};for(let i=0;i<1000;i++){const s=[rand(),rand(),rand()];check(s,solveArm(s,[rand(),rand(),rand()],[rand(),rand(),rand()],1,state,{confidence:.5,clearance:.5}));}});
const side=(s,e,w)=>(w[0]-s[0])*(e[1]-s[1])-(w[1]-s[1])*(e[0]-s[0]);
test('clear observed reversal overrides stale pole immediately on both arms',()=>{
  for(const mirror of [-1,1]){
    const s=[0,0,0],w=[0,-1.5,0],oldE=[mirror*.65,-.75,0],e=[-mirror*.65,-.75,0],state={};
    solveArm(s,oldE,w,1,state);
    const r=solveArm(s,e,w,1,state,{confidence:.95,dt:1/60});
    check(s,r);assert.ok(side(s,r.elbow,r.wrist)*side(s,e,w)>0);
  }
});
test('artificial chest depth cannot override a reliable planar bend',()=>{
  for(const mirror of [-1,1]){
    const s=[mirror*.4,0,.07],e=[mirror*.8,-.45,.65],w=[-mirror*.3,-.1,.88];
    const projectedPose={shoulder:[s[0],s[1],0],elbow:[e[0],e[1],0],wrist:[w[0],w[1],0]};
    const state={pole:[0,1,0]};
    const r=solveArm(s,e,w,.51,state,{confidence:.9,dt:1/60,clearance:.79,projectedPose});
    check(s,r);assert.ok(side(s,r.elbow,r.wrist)*side(s,e,w)>0);
  }
});
test('low confidence cannot flip the observed bend in a single frame',()=>{
  const s=[0,0,.07],w=[0,-1.5,.12],state={};
  solveArm(s,[.65,-.75,.1],w,1,state,{confidence:.95});
  const r=solveArm(s,[-.65,-.75,.1],w,1,state,{confidence:.3,clearance:.7});
  check(s,r);assert.ok(r.elbow[0]>0);
});
