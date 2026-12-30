import test from 'node:test';
import assert from 'node:assert/strict';
import {cropRect,defaultCrop} from '../src/lib/join-crop.ts';
test('crop is explicit; contain keeps the original even with retained slider state',()=>{
 const margins={left:20,right:20,top:10,bottom:10};
 assert.deepEqual(cropRect(100,100,{mode:'contain',margins},100,100),{sx:0,sy:0,sw:100,sh:100});
 assert.deepEqual(cropRect(100,100,{mode:'crop',margins},100,100),{sx:20,sy:10,sw:60,sh:80});
 assert.deepEqual(cropRect(100,100,{mode:'fill',margins},100,100),{sx:20,sy:20,sw:60,sh:60});
 assert.deepEqual(cropRect(100,60,{...defaultCrop(),mode:'fill'},50,100),{sx:35,sy:0,sw:30,sh:60});
 assert.throws(()=>cropRect(100,100,{mode:'crop',margins:{left:80,right:20,top:0,bottom:0}},100,100));
 assert.throws(()=>cropRect(100,100,{mode:'crop',margins:{left:-1,right:0,top:0,bottom:0}},100,100));
 assert.deepEqual(cropRect(1,1,{mode:'crop',margins:{left:99,right:0,top:99,bottom:0}},1,1),{sx:0,sy:0,sw:1,sh:1});
});
