import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRows,compareSnapshots} from './hppsc_metadata_probe.mjs';
const d='2026-12-31',href='/CommonControls/CMSFileView?qs=abcd1234%2B%3D';
const ad={title:'Advertisement No. 71/12-2026 for a public recruitment',date:'22/12/2026',href};
const key={title:'Provisional Answer Key for public recruitment screening test',date:'16/12/2026',href};
test('strict public metadata projection and deterministic revision',()=>{
  const a=projectRows('ad',[ad],d), b=projectRows('key',[key],d);
  assert.equal(a.length,1); assert.equal(b.length,1);
  assert.equal(a[0].id,'hp-psc:ad:71/12-2026'); assert.equal(a[0].date,'2026-12-22'); assert.equal(b[0].stage,'provisional');
  for(const record of [...a,...b]) { assert.equal(record.revision.length,64); assert.ok(!('title' in record)&&!('href' in record)); }
  assert.deepEqual(compareSnapshots([],[]),{new:0,changed:0,removed:0});
  assert.deepEqual(compareSnapshots(a,a),{new:0,changed:0,removed:0});
  assert.deepEqual(compareSnapshots(a,[...a,...b]),{new:1,changed:0,removed:0});
  assert.deepEqual(compareSnapshots(a,projectRows('ad',[{...ad,date:'23/12/2026'}],d)),{new:0,changed:1,removed:0});
  assert.deepEqual(compareSnapshots(a,[]),{new:0,changed:0,removed:1});
});
test('reject private, off-origin, malformed and ambiguous rows',()=>{
  for(const title of ['Candidate Merit List','Selected-Candidates','Provisional Answer Key for student response sheet','Final Answer Key individual-result','Merit-list Advertisement No. 71/12-2026'])assert.equal(projectRows('key',[{...key,title}],d).length,0);
  for(const h of ['https://example.com/CommonControls/CMSFileView?qs=abcd1234','/private?qs=abcd1234','/CommonControls/CMSFileView?qs=abcd1234&other=x','/CommonControls/CMSFileView?qs=abcd1234#x','//user@hppsc.hp.gov.in/CommonControls/CMSFileView?qs=abcd1234'])assert.equal(projectRows('ad',[{...ad,href:h}],d).length,0);
  for(const date of ['31/02/2026','01/01/2027','not a date'])assert.equal(projectRows('ad',[{...ad,date}],d).length,0);
  assert.throws(()=>projectRows('ad',[ad,ad],d),/duplicate/);
  assert.throws(()=>projectRows('ad',Array(21).fill(ad),d),/bounded/);
});
