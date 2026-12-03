import test from 'node:test';
import assert from 'node:assert/strict';
import {suppressShadows} from '../src/vision/shadows.js';
const rgba=(...a)=>new Uint8Array(a.flatMap(x=>[...x,255]));
test('same-color darkening is suppressed',()=>{const m=new Uint8Array([255]);assert.equal(suppressShadows(m,rgba([100,75,50]),rgba([200,150,100])),1);assert.equal(m[0],0);});
test('chromatic change is preserved',()=>{const m=new Uint8Array([255]);assert.equal(suppressShadows(m,rgba([150,25,30]),rgba([200,150,100])),0);assert.equal(m[0],255);});
test('strong darkening, brightening and dark backgrounds are preserved',()=>{const m=new Uint8Array([255,255,255]);suppressShadows(m,rgba([10,10,10],[210,210,210],[10,10,10]),rgba([200,200,200],[150,150,150],[20,20,20]));assert.deepEqual([...m],[255,255,255]);});
test('zero tolerance disables filter and existing zeros stay zero',()=>{const m=new Uint8Array([255,0]);suppressShadows(m,rgba([100,75,50],[100,75,50]),rgba([200,150,100],[200,150,100]),0);assert.deepEqual([...m],[255,0]);});
