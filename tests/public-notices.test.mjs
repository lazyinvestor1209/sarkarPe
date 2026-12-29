import test from 'node:test';
import assert from 'node:assert/strict';
import {resultCategories,resultSources,resultNotices,validateOfficialEntries} from '../src/data/public-notices.ts';
test('result catalogue separates direct official directory links from archived releases',()=>{
 assert.doesNotThrow(()=>validateOfficialEntries([...resultSources,...resultNotices]));
 assert.equal(new Set(resultCategories.map(c=>c.id)).size,resultCategories.length);
 for(const category of resultCategories)assert.ok(resultSources.some(s=>s.category===category.id));
 assert.ok(resultSources.every(s=>s.status==='directory'&&!s.publishedAt));
 assert.ok(resultNotices.every(s=>s.recordType==='notice'&&s.publishedAt<=s.checkedAt));
 assert.equal(resultNotices.filter(s=>s.status==='verified').length,1);
 assert.equal(resultNotices[0].kind,'answer-key');
 assert.match(resultNotices[0].summary,/not a final result/);
});
test('public data registry fails closed on unverified URL, duplicate ID, forged dates or candidate query',()=>{
 const sample={...resultNotices[0],id:'synthetic-only',recordType:'notice',status:'archived'};
 assert.doesNotThrow(()=>validateOfficialEntries([sample]));
 for(const sourceUrl of ['https://aiimsexams.ac.in/career/recruitment-notice','https://results.cbse.nic.in/','https://neet.nta.nic.in/score-card-for-neet-ug-2026/','https://ecounselling.nic.in/results/','https://nta.gov.in/unreviewed-path/','http://ssc.gov.in/','https://gov.in.evil.example/','https://user:pwd@ssc.gov.in/','https://ssc.gov.in/?roll=private','https://ssc.gov.in/#private'])assert.throws(()=>validateOfficialEntries([{...sample,sourceUrl}]));
 for(const publishedAt of ['2026-02-30','2026-13-01','2027-01-01','today'])assert.throws(()=>validateOfficialEntries([{...sample,publishedAt}]));
 assert.throws(()=>validateOfficialEntries([sample,sample]));
 assert.throws(()=>validateOfficialEntries([{...resultSources[0],status:'verified'}]));
 assert.throws(()=>validateOfficialEntries([{...sample,sourceUrl:resultSources[0].sourceUrl}]));
});