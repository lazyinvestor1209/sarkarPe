import test from 'node:test';
import assert from 'node:assert/strict';
import {sources,sections,tools,trust,supportEmail} from '../src/data/registry.ts';
import {sectionGuides,toolGuides} from '../src/data/guides.ts';
import {pageIndices} from '../src/lib/pdf-range.ts';
test('official source registry is unique, link-only and category-complete',()=>{
 assert.equal(new Set(sources.map(s=>s.id)).size,sources.length);
 for(const source of sources){
  const url=new URL(source.url);
  assert.equal(url.protocol,'https:');
  assert.ok(/(?:^|\.)(gov\.in|nic\.in|ac\.in)$/.test(url.hostname),source.id);
  assert.equal(source.method,'link-only');
  assert.ok(source.sections.every(id=>sections.some(s=>s.id===id)));
  assert.ok(!url.username&&!url.password&&!url.search&&!url.hash);
 }
 for(const section of sections)assert.ok(sources.some(s=>s.sections.includes(section.id)));
 assert.equal(new Set([...sections,...tools,...trust].map(x=>x.id)).size,sections.length+tools.length+trust.length);
});
test('PDF range parser preserves order and rejects invalid, duplicate, or over-limit pages',()=>{
 assert.deepEqual(pageIndices('3, 1-2',4),[2,0,1]);
 for(const text of ['','0','1-0','5','3-1','1,1','1-3,2','1e2','2.3','1-999999'])assert.throws(()=>pageIndices(text,4));
 assert.throws(()=>pageIndices('1-201',300));
});

test('contact registry uses explicitly approved inbox and privacy correspondence disclosure',()=>{
 assert.equal(supportEmail,'visionorbitmedia@gmail.com');
 const contact=trust.find(x=>x.id==='contact');
 assert.ok(contact.blocks.some(([title,copy])=>title==='Source or information corrections'&&copy.includes('support inbox')&&copy.includes('Do not send candidate information')));
 assert.ok(trust.find(x=>x.id==='privacy').blocks.some(([title,copy])=>title==='Support correspondence'&&copy.includes('email address and message')));
});

test('original guides cover all five sections and six tools with meaningful content and primary link-only sources',()=>{
 assert.deepEqual(Object.keys(sectionGuides).sort(),sections.map(x=>x.id).sort());
 assert.deepEqual(Object.keys(toolGuides).sort(),tools.map(x=>x.id).sort());
 for(const [id,guide] of Object.entries({...sectionGuides,...toolGuides})){
  assert.ok(guide.blocks.length>=2,id);
  const text=guide.blocks.flatMap(b=>b.paragraphs).join(' ');
  assert.ok(text.split(/\s+/).length>=130,id);
  assert.ok(guide.blocks.some(b=>/illustrative|example|private/i.test(b.heading)),id);
  for(const sourceId of guide.sourceIds??[])assert.ok(sources.some(s=>s.id===sourceId&&s.method==='link-only'&&s.sections.includes(id)),id);
  if(sectionGuides[id])assert.ok(guide.sourceIds.length>=2,id);
 }
});

test('do not directly link sources requiring prior authorization without evidence',()=>{
 assert.ok(!sources.some(s=>['aiims','myscheme'].includes(s.id)||['aiimsexams.ac.in','www.myscheme.gov.in'].includes(new URL(s.url).hostname)));
 for(const guide of Object.values(sectionGuides))assert.ok(!guide.sourceIds.some(id=>['aiims','myscheme'].includes(id)));
 assert.equal(tools.find(x=>x.id==='image-to-pdf').label,'JPG to PDF Converter');
});
