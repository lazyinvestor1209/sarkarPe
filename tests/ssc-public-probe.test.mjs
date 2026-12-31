import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRecord, compareSnapshot, classify, parseSourceDate, officialNoticeUrl } from '../scripts/ssc-public-probe.mjs';

// Minimal aggregate fields observed twice in SSC public visible DOM, 2026-12-31.
// The list does not contain or download candidate data; preview destinations verified.
const first = {title:'Important Notice-Date of CHT Exam, 2026 (Paper-II)',date:'New\nDec\n29\n2026',displaySize:'(530.16 KB)',sourceUrl:'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/NOTICE_CHT2026_29122026.pdf'};
const second = {title:'\u200bCorrigendum in respect of Phase-XIV/2026/Selection Posts.',date:'New\nDec\n28\n2026',displaySize:'(253.01 KB)',sourceUrl:'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Corrigendum_selectionposts2026_28122026.pdf'};
test('empty isolated state admits two actual aggregate notice rows; same snapshot adds none',()=>{
  const initial=compareSnapshot([], [first,second]);
  assert.equal(initial.count,2);
  assert.deepEqual(initial.changes.map(x=>x.action),['new','new']);
  assert.equal(initial.changes[0].record.publishedDate,'2026-12-29');
  assert.equal(initial.changes[1].record.reference,'Phase-XIV/2026');
  assert.equal(initial.changes[0].record.kind,'exam-date');
  assert.equal(initial.changes[1].record.kind,'corrigendum');
  const repeat=compareSnapshot(initial.state,[second,first]);
  assert.deepEqual(repeat.changes,[]);
  assert.deepEqual(repeat.state,initial.state);
});
test('synthetic size/date changed observation reuses ID, new URL adds separate record; missing row is not deletion',()=>{
  const initial=compareSnapshot([], [first,second]);
  const amended={...first,date:'Dec 30 2026',displaySize:'(531.00 KB)'};
  const newRecord={...first,title:'Important Notice-Date of CHT Exam, 2027 (Paper-II)',date:'Jan 2 2027',sourceUrl:'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/SYNTHETIC_TEST_ONLY.pdf'};
  const next=compareSnapshot(initial.state,[amended,newRecord]);
  assert.deepEqual(next.changes.map(x=>x.action),['changed','new']);
  assert.equal(next.changes[0].record.id,initial.changes[0].record.id);
  assert.notEqual(next.changes[0].record.fingerprint,initial.changes[0].record.fingerprint);
  assert.equal(next.state.length,3);
  assert.deepEqual(compareSnapshot(next.state,[newRecord]).changes,[]);
});
test('unsafe/unknown titles never resolve candidate files or store personal fields',()=>{
  for(const title of ['Uploading of marks and response sheets','List of candidate names','Results with roll numbers','Departmental competitive examination notice','Unknown public announcement']){
    assert.equal(classify(title),null);
    assert.equal(buildRecord({title,sourceUrl:'https://example.invalid/private'}),null);
  }
  assert.deepEqual(Object.keys(buildRecord({...first,candidateName:'synthetic-test-only'})).sort(), ['id','fingerprint','source','agency','kind','exam','reference','publishedDate','sourceUrl','displaySize'].sort());
});
test('malformed dates, external or candidate URL, duplicate, and excessive snapshot fail closed',()=>{
  for(const url of ['https://ssc.gov.in.evil.invalid/api/attachment/uploads/masterData/NoticeBoards/a.pdf','https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/../a.pdf','https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/a.pdf?token=private','https://ssc.gov.in/api/attachment/uploads/masterData/Others/a.pdf','https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/a%2fb.pdf']){
    assert.throws(()=>officialNoticeUrl(url));
  }
  assert.throws(()=>parseSourceDate('Feb 30 2026'));
  assert.throws(()=>compareSnapshot([], [first,first]));
  assert.throws(()=>compareSnapshot([],Array(11).fill(first)));
  assert.throws(()=>buildRecord({...first,displaySize:'unknown'}));
});
