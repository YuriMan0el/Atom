import test from 'node:test';
import assert from 'node:assert/strict';
import {adaptPose,BLAZE_TO_COCO} from '../src/vision/pose-adapter.js';
import {solveArm} from '../src/scene/arm-constraints.js';
const sample=()=>({keypoints:Array.from({length:33},(_,i)=>({x:i,y:i*2,score:.8})),keypoints3D:Array.from({length:33},(_,i)=>({x:i/100,y:i/50,z:-i/100,score:.9}))});
test('BlazePose maps 33 points to the existing 17 anatomical slots',()=>{const out=adaptPose(sample());assert.equal(out.length,17);assert.deepEqual(out.map(p=>p.x),BLAZE_TO_COCO);assert.equal(out[7].x,13);assert.equal(out[8].x,14);assert.equal(out[9].x,15);assert.equal(out[10].x,16);});
test('3D conversion preserves front-positive depth and mirrored camera coordinates',()=>{const out=adaptPose(sample());assert.deepEqual(out[9].world,{x:-.15,y:-.3,z:.15,score:.9});});
test('missing or invalid 3D points never become invented depths',()=>{const p=sample();p.keypoints3D[13]=undefined;p.keypoints3D[14].z=NaN;const out=adaptPose(p);assert.equal(out[7].world,null);assert.equal(out[8].world,null);assert.deepEqual(adaptPose(null),[]);});
test('world points with no separate score use screen confidence',()=>{const p=sample();delete p.keypoints3D[11].score;assert.equal(adaptPose(p)[5].world.score,.8);});
test('3D solver preserves opposite depth bends without forced front priority',()=>{const s=[0,0,0],w=[0,-1.4,0],state={};for(const z of [.6,-.6,.6]){const e=[0,-.7,z];const r=solveArm(s,e,w,1,state,{measured3D:true,confidence:.95});assert.ok(Math.abs(r.elbow[2]-z)<1e-8);assert.ok(r.flexion>=2&&r.flexion<=150);}});
test('3D solver preserves a forward reach',()=>{const s=[0,0,0],e=[0,-.6,.6],w=[0,-.1,1.2];const r=solveArm(s,e,w,1,{}, {measured3D:true,confidence:.9});assert.ok(r.wrist[2]>1);assert.ok(Math.abs(r.elbow[2]-.6)<1e-8);});

test('hand landmarks follow correct wrist and preserve confidence',()=>{const p=adaptPose(sample());assert.equal(p[9].hand.index.x,19);assert.equal(p[10].hand.pinky.x,18);assert.equal(p[10].hand.thumb.x,22);assert.equal(p[9].hand.index.world.score,.9);});
test('missing hand landmarks allow forearm fallback',()=>{const pose=sample();pose.keypoints3D[19]=undefined;assert.equal(adaptPose(pose)[9].hand.index.world,null);});
