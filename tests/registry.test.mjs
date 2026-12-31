import test from 'node:test';
import assert from 'node:assert/strict';
import {sources,sections,tools,trust,supportEmail,toolGuideSourceIds} from '../src/data/registry.ts';
import {trustHindi} from '../src/data/hindi.ts';
import {sectionGuides,toolGuides} from '../src/data/guides.ts';
import {pageIndices} from '../src/lib/pdf-range.ts';
test('official source registry is unique, link-only except exact named RRB citation and category-complete',()=>{
 assert.equal(new Set(sources.map(s=>s.id)).size,sources.length);
 for(const source of sources){
  const url=new URL(source.url);
  assert.equal(url.protocol,'https:');
  assert.ok(/(?:^|\.)(gov\.in|nic\.in|ac\.in)$/.test(url.hostname),source.id);
  assert.equal(source.method,source.id==='rrb'?'citation-only':'link-only');if(source.id==='rrb')assert.equal(source.url,'https://rrb.indianrailways.gov.in/');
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

test('original guides cover all sections and tools with meaningful content and primary link-only sources',()=>{
 assert.deepEqual(Object.keys(sectionGuides).sort(),sections.map(x=>x.id).sort());
 assert.deepEqual(Object.keys(toolGuides).sort(),tools.map(x=>x.id).sort());
 // A tool may cite an already approved authority without making it a notice category.
 // Require this one reviewed exact link-only relationship, not arbitrary cross-category links.
 assert.deepEqual(toolGuideSourceIds,{signature:['ssc']});
 for(const [id,guide] of Object.entries({...sectionGuides,...toolGuides})){
  assert.ok(guide.blocks.length>=2,id);
  const text=guide.blocks.flatMap(b=>b.paragraphs).join(' ');
  assert.ok(text.split(/\s+/).length>=130,id);
  assert.ok(guide.blocks.some(b=>/illustrative|example|private/i.test(b.heading)),id);
  if(toolGuides[id])assert.deepEqual(guide.sourceIds??[],toolGuideSourceIds[id]??[],id);
  for(const sourceId of guide.sourceIds??[])assert.ok(sources.some(s=>s.id===sourceId&&(s.method==='link-only'||s.id==='rrb'&&s.method==='citation-only'&&s.url==='https://rrb.indianrailways.gov.in/')&&(s.sections.includes(id)||id==='signature'&&sourceId==='ssc'&&toolGuideSourceIds.signature.includes(sourceId)&&s.method==='link-only'&&s.url==='https://ssc.gov.in/home/notice-board')),id);
  if(sectionGuides[id])assert.ok(guide.sourceIds.length>=2,id);
 }
});

test('do not directly link sources requiring prior authorization without evidence',()=>{
 assert.ok(!sources.some(s=>['aiims','myscheme'].includes(s.id)||['aiimsexams.ac.in','www.myscheme.gov.in'].includes(new URL(s.url).hostname)));
 for(const guide of Object.values(sectionGuides))assert.ok(!guide.sourceIds.some(id=>['aiims','myscheme'].includes(id)));
 assert.equal(tools.find(x=>x.id==='image-to-pdf').label,'Free JPG to PDF Converter');
});

test('free local tool labels and unique human-readable SEO descriptions',()=>{
 const descriptions=new Set();
 for(const tool of tools){
  assert.match(tool.label,/^Free /);
  assert.equal((tool.label.match(/\bFree\b/gi)||[]).length,1,tool.id);
  assert.ok(tool.seoDescription.length>=70&&tool.seoDescription.length<=170,tool.id);
  assert.match(tool.seoDescription,/\bfree\b/i);
  assert.match(tool.seoDescription,/browser|local(?:ly)?/i);
  descriptions.add(tool.seoDescription);
 }
 assert.equal(descriptions.size,tools.length);
});
import {governmentServices} from '../src/data/government-services.ts';
import {UNREVIEWED_GUIDE_ROUTES,PUBLIC_ROUTES,indexableRoute,responseHeaderText} from '../src/lib/index-policy.mjs';
test('government services are substantive, original, source-tiered and explicitly noindex pending review',()=>{
 assert.equal(governmentServices.length,8);
 assert.deepEqual(UNREVIEWED_GUIDE_ROUTES,['/government-services/',...governmentServices.map(g=>'/government-services/'+g.id+'/')]);
 assert.equal(new Set(governmentServices.map(g=>g.id)).size,8);
 const live={SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'};
 const headers=responseHeaderText('/*\n  X-Content-Type-Options: nosniff\n',live);
 assert.match(headers,/X-Robots-Tag: noindex, nofollow/);
 for(const route of UNREVIEWED_GUIDE_ROUTES){assert.ok(!headers.includes('https://sarkarpe.com'+route+'\n'));assert.ok(!PUBLIC_ROUTES.includes(route));assert.equal(indexableRoute(route,{SITE_INDEXABLE:'true',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'}),false);}
 for(const g of governmentServices){
  assert.match(g.id,/^[a-z0-9-]+$/);assert.match(g.reviewed,/^\d{4}-\d{2}-\d{2}$/);
  assert.ok(g.documents.length>=3&&g.steps.length>=4&&g.privacy.length>=60);
  assert.ok([g.summary,g.route,...g.documents,...g.steps,g.fees,g.followup,g.privacy].join(' ').split(/\s+/).length>=200,g.id);
  for(const s of g.sources){const url=new URL(s.url);assert.equal(url.protocol,'https:');assert.ok(!url.username&&!url.password&&!url.search&&!url.hash);assert.ok(['link','citation'].includes(s.mode));if(s.mode==='link')assert.ok(['uidai.gov.in','www.uidai.gov.in','dilrmp.gov.in'].includes(url.hostname));}
  if(g.id==='instant-e-pan'){const d=g.sources.find(s=>s.url==='https://www.digilocker.gov.in/web/about/faq');assert.ok(d&&d.mode==='citation');}
  if(g.stepSources!==undefined){assert.equal(g.stepSources.length,g.steps.length);for(const refs of g.stepSources){assert.ok(Array.isArray(refs));assert.equal(new Set(refs).size,refs.length);for(const n of refs)assert.ok(Number.isInteger(n)&&n>=0&&n<g.sources.length);}}
  for(const id of g.tools)assert.ok(tools.some(t=>t.id===id));
 }
});

test('email update guide reflects July rollout and explicitly limited app-only waiver',()=>{
 const g=governmentServices.find(x=>x.id==='aadhaar-photo-email-update');
 assert.match(g.route,/Email: official Aadhaar app/);assert.match(g.route,/otherwise use a centre/);assert.match(g.fees,/31 December 2026/);assert.match(g.fees,/After that date, check the current app fee/);assert.match(g.steps.join(' '),/announced online email updates from 1 July 2026/);
});

// The pilot checks an approved public listing; a source check does not itself publish a notice.
test('bilingual About disclosure distinguishes automated source checks and publication',()=>{
 const en=trust.find(x=>x.id==='about').blocks.find(([title])=>title==='How sources are selected')[1];
 const hi=trustHindi.about.blocks.find(([title])=>title==='स्रोत कैसे चुने जाते हैं')[1];
 assert.match(en,/limited automated pilot.*Satish Dhawan Space Centre SHAR/);
 assert.match(en,/Checking a source does not publish a notice/);
 assert.match(en,/If an automatically checked update is published, its details explain that the facts were checked automatically/);
 assert.match(en,/not an exhaustive live feed/);
 assert.match(en,/not a claim that a source was checked today/);assert.doesNotMatch(en,/show when the source was checked/);assert.doesNotMatch(hi,/स्रोत जाँचने की तारीख दिखाती हैं/);
 assert.doesNotMatch(en,/do not automatically collect notices/);
 assert.match(hi,/सीमित स्वचालित परीक्षण.*SDSC SHAR/);
 assert.match(hi,/स्रोत की जाँच होने से सूचना अपने आप वेबसाइट पर प्रकाशित नहीं होती/);
 assert.match(hi,/अगर ऐसी कोई सूचना वेबसाइट पर प्रकाशित होती है, तो उसकी पूरी जानकारी में बताया जाएगा कि तथ्यों की जाँच अपने आप हुई है/);
 assert.match(hi,/यह हर सूचना की पूरी लाइव फ़ीड नहीं है/);
});
