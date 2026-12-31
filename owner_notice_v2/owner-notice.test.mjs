import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA_FIELDS,emptyRelease,validateDraft,validateRelease,applyDraft,projectRecord,guardAgainstCollisions,releaseIdentities,validateIdentityIndex,safeOfficialUrl,BRANCH,FILE} from '../src/data/manual-notice-contract.mjs';
import {PublicRelease,validHook,requestBuild} from './public-release.mjs';
import {OwnerNoticeLedger} from './ledger.mjs';
import {createHandler} from './worker.mjs';
import {toB64} from '../owner_admin/auth.mjs';
import {digest} from '../owner_admin/ticket.mjs';
import {validateActionDetails,actionDetailFor} from '../src/data/action-details.ts';
import {noticeStatus} from '../src/data/action-timing.ts';
const NOW=Date.parse('2026-12-31T10:00:00Z');
const fixtureData=Object.fromEntries(DATA_FIELDS.map(([k])=>[k,'']));
Object.assign(fixtureData,{
 title:'Synthetic administrative recruitment fixture only',scope:'central',sourceUrl:'https://www.upsc.gov.in/uploads/2026/12/Synthetic-Notice.pdf#page=1',supportingUrl:'https://www.upsc.gov.in/advertisements/',syllabusUrl:'https://www.upsc.gov.in/uploads/2026/12/Synthetic-Syllabus.pdf#page=2',
 publishedAt:'2026-12-30',startDate:'2027-01-07',deadline:'2027-02-05',cutoffTime:'23:59',timing:'window',
 summary:'Synthetic original test summary describing an imagined recruitment publication; this fixture is never a real notice or released to a public website.',
 eligibility:'Adults meeting the hypothetical advertised conditions as described in the synthetic source document.',
 qualification:'A relevant degree from a recognized institution if the fictional source requires it.',region:'Synthetic region',vacancy:'Five tentative positions in this fictional example',salary:'Illustrative pay band only',age:'Hypothetical age condition',fee:'Illustrative fee only',syllabus:'Synthetic subject-area preparation description without claims about a real examination.',
 nextStep:'Check the fictional source reference before acting; this offline test example is not a real application.',
 context:'The imagined notice concerns a fictional administrative process. This original test paragraph explains that the hypothetical schedule applies to the stated stage only, and that no real person or examination record is part of this test. The offline fixture verifies the article headings and rendering model without creating a real notice.',
 check1:'Confirm that the synthetic reference corresponds to the imagined publication before considering the illustrative steps.',
 check2:'Compare the hypothetical eligibility and timing conditions with the fictional requirements in this offline example.',
 check3:'Preserve the imaginary confirmation for later reference; no personal records or payment details belong in this test fixture.',
 limitations:'The imagined document cannot establish individual eligibility or selection, and the synthetic dates are not real government deadlines.',
 officialLocator:'Synthetic page one, item two'
});
const draft={action:'add',agency:'upsc',reference:'SYNTHETIC 91/2026',kind:'job',id:'',expectedRevision:0,confirmation:'yes',data:fixtureData};
test('add/edit/retract preserve immutable identity and exact revision; projection is source-specific and uses real timing',async()=>{
 const d=await validateDraft(draft,NOW),one=await applyDraft(emptyRelease(),d,NOW),r=one.records[0],p=projectRecord(r);
 assert.equal(r.revision,1);assert.equal(one.sequence,1);assert.match(r.id,/^manual-[a-f0-9]{24}$/);
 assert.equal(p.notice.id,r.id);assert.equal(p.detail.facts.find(([k])=>k==='Pay or stipend')[1],fixtureData.salary);assert.equal(p.syllabusUrl,fixtureData.syllabusUrl);
 assert.equal(noticeStatus(p.notice,'2027-02-05','23:59'),'Past stated window');
 assert.doesNotThrow(()=>validateActionDetails({[r.id]:p.detail}));assert.equal(actionDetailFor(p.notice,{[r.id]:p.detail}),p.detail);
 await assert.rejects(()=>applyDraft(one,d,NOW));
 const edit=await validateDraft({...draft,action:'edit',id:r.id,expectedRevision:1,data:{...fixtureData,title:'Synthetic corrected administrative recruitment fixture'}},NOW);
 const two=await applyDraft(one,edit,NOW);assert.equal(two.records[0].id,r.id);assert.equal(two.records[0].revision,2);
 await assert.rejects(()=>applyDraft(two,edit,NOW));
 const ret=await validateDraft({...draft,action:'retract',id:r.id,expectedRevision:2,data:null},NOW);
 const three=await applyDraft(two,ret,NOW);assert.equal(three.records[0].status,'retracted');assert.equal(three.records[0].data,null);assert.equal(projectRecord(three.records[0]),null);
 assert.equal(three.sequence,3);await assert.rejects(()=>applyDraft(three,d,NOW));await assert.rejects(()=>validateRelease({...three,sequence:2},NOW));
});
test('private data, arbitrary URLs, forged fields and unknown dates fail closed',async()=>{
 for(const sourceUrl of ['https://evil.example/notice.pdf','https://www.upsc.gov.in.evil.example/uploads/2026/12/x.pdf','https://www.upsc.gov.in/uploads/2026/12/login.pdf','https://www.upsc.gov.in/uploads/2026/12/x.pdf?roll=123','https://www.upsc.gov.in/uploads/2026/12/x.pdf#candidate','https://www.upsc.gov.in/uploads/2026/12/x%2Fnotice.pdf','https://www.upsc.gov.in/'])await assert.rejects(()=>validateDraft({...draft,data:{...fixtureData,sourceUrl}},NOW));
 for(const patch of [{summary:'Contact applicant name Alice Example'},{summary:'<img src=x>'},{summary:'mail person@example.test'},{fee:'phone 1234567890'},{publishedAt:'2027-01-01'},{deadline:'2026-02-30'},{cutoffTime:'24:00'},{deadline:''},{check2:fixtureData.check1},{extra:'prohibited'}])await assert.rejects(()=>validateDraft({...draft,data:{...fixtureData,...patch}},NOW));
 // Candidate/individual result material can be in a PDF basename, not
 // only the first slash-delimited directory. All these are synthetic.
 for(const name of ['final-merit-list.pdf','selected_candidates.pdf','Exam-Candidate-Scorecard.pdf','Qualified-Candidates-List.pdf','SHORTLISTED_candidates.pdf','student-results.pdf','individual_result.pdf','individualResult.pdf','Roll-Number-List.pdf','roll_number_list.pdf','ExamCandidateScorecard.pdf','finalMeritList.pdf','student.score-card.pdf','selected-applicants.pdf','qualified_list.pdf','candidateList.pdf']){
  for(const [agency,base] of [['upsc','https://www.upsc.gov.in/uploads/2026/12/'],['nta','https://nta.gov.in/cms/uploads/']]){
   assert.throws(()=>safeOfficialUrl(base+name,agency),'Private-looking PDF basename must be rejected: '+name);
  }
 }
 for(const [agency,url] of [['upsc','https://www.upsc.gov.in/uploads/2026/12/Advertisement_16_2026.pdf#page=1'],['nta','https://nta.gov.in/cms/uploads/Exam_Schedule_Public_Notice.pdf'],['nta','https://nta.ac.in/Download/Notice/Notice_20261228203515.pdf#page=1']])assert.equal(safeOfficialUrl(url,agency),url);
 assert.throws(()=>safeOfficialUrl('https://www.upsc.gov.in/advertisements/','upsc'));
 assert.equal(safeOfficialUrl('https://www.upsc.gov.in/advertisements/','upsc',{directory:true}),fixtureData.supportingUrl);
 assert.throws(()=>safeOfficialUrl('https://nta.gov.in/cms/uploads/Synthetic.pdf','upsc'));
});
test('canonical source, agency/reference and near-identical titles do not generate duplicate updates',async()=>{
 const one=await applyDraft(emptyRelease(),await validateDraft(draft,NOW),NOW),n=releaseIdentities(one)[0];
 for(const existing of [{...n,id:'another',sourceUrl:n.sourceUrl.replace('#page=1','#page=2')},{...n,id:'another',sourceUrl:'https://www.upsc.gov.in/uploads/2026/12/different.pdf',title:'Different title',reference:'UPSC Advertisement 091/2026'.replace('091','91')},{...n,id:'another',sourceUrl:'https://www.upsc.gov.in/uploads/2026/12/different.pdf',title:n.title+' update',reference:'Another official reference'}])assert.throws(()=>guardAgainstCollisions([n],[existing]));
 assert.throws(()=>guardAgainstCollisions([n,n],[]));
 assert.throws(()=>validateIdentityIndex({version:1,generatedAt:'2026-12-28T10:00:00Z',records:[]},NOW));
});
const empty=()=>({doc:emptyRelease(),commit:'a'.repeat(40),blob:'b'.repeat(40),digest:'d'.repeat(64)});
class Storage{
 constructor(){this.map=new Map();this.tail=Promise.resolve()}
 async get(k){return this.map.get(k)}
 async put(k,v){this.map.set(k,structuredClone(v))}
 async delete(k){this.map.delete(k)}
 async setAlarm(t){this.alarm=t}
 async transaction(fn){const p=this.tail.then(()=>fn(this));this.tail=p.catch(()=>{});return p}
}
const internal=(ledger,path,value)=>ledger.fetch(new Request('https://owner-notice-v2.internal'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)}));
test('private draft stays local; explicit confirmed write exactly once, uncertain output never retries',async()=>{
 for(const fail of [false,true]){
  let writes=0,rebuilds=0;const storage=new Storage();let current=empty();
  const publisher={read:async()=>current,write:async(_old,doc)=>{writes++;if(fail)throw Error('unknown write');current={...current,doc,commit:'c'.repeat(40),digest:'e'.repeat(64)};return current}};
  const ledger=new OwnerNoticeLedger({storage},{OWNER_NOTICE_V2_ENABLED:'true'},{publisherFactory:()=>publisher,readIndex:async()=>[],rebuild:async()=>{rebuilds++;return 'build-id'},clock:()=>NOW});
  const preview=await (await internal(ledger,'/draft',{sub:'owner',draft})).json();
  assert.equal(writes,0);assert.equal(rebuilds,0);assert.equal(typeof preview.id,'string');assert.ok(storage.map.get('draft').draft.data.title);
  const denied=await internal(ledger,'/confirm',{sub:'not-owner',id:preview.id});assert.equal(denied.status,400);assert.equal(writes,0);
  const a=await (await internal(ledger,'/confirm',{sub:'owner',id:preview.id})).json();
  const b=await (await internal(ledger,'/confirm',{sub:'owner',id:preview.id})).json();
  assert.equal(writes,1);assert.equal(a.status,fail?'uncertain':'build-requested');assert.equal(b.status,a.status);assert.equal(rebuilds,fail?0:1);
  assert.equal(!!storage.map.get('lock'),fail);if(!fail){assert.equal(storage.map.get('draft'),undefined);assert.equal(current.doc.records.length,1)}
 }
});
test('changed release or existing source conflict fails before public write',async()=>{
 const storage=new Storage();let current=empty(),writes=0;
 const ledger=new OwnerNoticeLedger({storage},{OWNER_NOTICE_V2_ENABLED:'true'},{publisherFactory:()=>({read:async()=>current,write:async()=>{writes++;throw Error('must not write')}}),readIndex:async()=>[],rebuild:async()=>{throw Error('must not rebuild')},clock:()=>NOW});
 const preview=await (await internal(ledger,'/draft',{sub:'owner',draft})).json();current={...current,commit:'c'.repeat(40)};
 assert.equal((await internal(ledger,'/confirm',{sub:'owner',id:preview.id})).status,409);assert.equal(writes,0);
 assert.equal(storage.map.get('lock'),undefined);
});
test('fixed public repository/branch/file and canonical readback; no issue path, owner identity checked',async()=>{
 const calls=[],root='/repos/lazyinvestor1209/sarkarPe';let doc=emptyRelease(),commit='a'.repeat(40),blob='b'.repeat(40);
 const fetcher=async(url,options)=>{
  calls.push([url,options]);assert.equal(options.redirect,'error');
  const path=new URL(url).pathname;
  if(path==='/user')return Response.json({id:360935507,login:'lazyinvestor1209'});
  if(path===root)return Response.json({id:1516419686,owner:{id:360935507},full_name:'lazyinvestor1209/sarkarPe',private:false,default_branch:'main'});
  if(path===root+'/git/ref/heads/'+BRANCH)return Response.json({ref:'refs/heads/'+BRANCH,object:{type:'commit',sha:commit}});
  if(path===root+'/git/trees/'+commit)return Response.json({truncated:false,tree:[{path:FILE,type:'blob',mode:'100644',sha:blob}]});
  if(path===root+'/contents/'+FILE&&options.method==='PUT'){
   const body=JSON.parse(options.body);assert.equal(body.branch,BRANCH);assert.equal(body.sha,blob);
   doc=JSON.parse(Buffer.from(body.content,'base64').toString('utf8'));commit='c'.repeat(40);blob='f'.repeat(40);
   return Response.json({commit:{sha:commit},content:{sha:blob,path:FILE}});
  }
  if(path===root+'/contents/'+FILE){assert.equal(new URL(url).searchParams.get('ref'),commit);return Response.json({name:FILE,path:FILE,type:'file',sha:blob,encoding:'base64',content:Buffer.from(JSON.stringify(doc,null,2)+'\n').toString('base64')})}
  throw Error('unexpected request');
 };
 const p=new PublicRelease({fetcher,credential:'synthetic-owner-token',now:()=>NOW}),before=await p.read();
 const next=await applyDraft(before.doc,await validateDraft(draft,NOW),NOW),written=await p.write(before,next);
 assert.equal(written.doc.sequence,1);assert.equal(calls.filter(([,o])=>o.method==='PUT').length,1);assert.ok(calls.every(([u])=>!u.includes('/issues')));
 assert.equal(await digest(JSON.stringify(next,null,2)+'\n'),written.digest);
 await assert.rejects(()=>new PublicRelease({fetcher:async()=>Response.json({id:1}),now:()=>NOW}).read());
 assert.equal(validHook('https://evil.example/hook'),false);
});
test('disabled or unauthenticated Worker does not expose admin form or private ledger',async()=>{
 const h=createHandler({fetcher:async()=>{throw Error('network not expected')}});
 assert.equal((await h.fetch(new Request('https://admin.sarkarpe.com/'),{})).status,404);
 const env={OWNER_NOTICE_V2_ENABLED:'true',OWNER_NOTICE_CONTENT_TOKEN:'synthetic-owner-token',OWNER_NOTICE_DEPLOY_HOOK_URL:'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',OWNER_NOTICE_LEDGER:{get(){throw Error('ledger not expected')},idFromName(){throw Error('ledger not expected')}}};
 assert.equal((await h.fetch(new Request('https://sarkarpe.com/'),env)).status,404);
 assert.equal((await h.fetch(new Request('https://admin.sarkarpe.com/'),env)).status,403);
});

test('real signed owner Access, CSRF and confirm-only ticket gate the private form',async()=>{
 const ISS='https://owner-fixture.cloudflareaccess.com',AUD='a'.repeat(64),EMAIL='owner@example.test',SUB='owner-fixture',seconds=NOW/1000;
 const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',keys.publicKey),kid:'fixture',use:'sig',alg:'RS256'},enc=new TextEncoder();
 const claims={type:'app',iss:ISS,aud:[AUD],email:EMAIL,sub:SUB,iat:seconds-60,nbf:seconds-60,exp:seconds+600};
 const signed=toB64(enc.encode(JSON.stringify({alg:'RS256',kid:'fixture',typ:'JWT'})))+'.'+toB64(enc.encode(JSON.stringify(claims)));
 const access=signed+'.'+toB64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,enc.encode(signed))));
 const planned=await applyDraft(emptyRelease(),await validateDraft(draft,NOW),NOW),record=planned.records[0],calls=[];
 const stub={async fetch(url,options){const body=JSON.parse(options.body);calls.push([new URL(url).pathname,body]);assert.equal(body.sub,SUB);
  if(url.endsWith('/status'))return Response.json({records:[],last:null,locked:false});
  if(url.endsWith('/draft'))return Response.json({id:'a'.repeat(64),record,article:projectRecord(record)});
  if(url.endsWith('/confirm'))return Response.json({status:'build-requested',noticeId:record.id,revision:1});
  throw Error('unexpected path')
 }};
 const env={OWNER_NOTICE_V2_ENABLED:'true',OWNER_NOTICE_CONTENT_TOKEN:'synthetic-owner-token',OWNER_NOTICE_DEPLOY_HOOK_URL:'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',OWNER_NOTICE_LEDGER:{idFromName:()=>1,get:()=>stub},ACCESS_TEAM_DOMAIN:ISS,ACCESS_AUD:AUD,ADMIN_OWNER_EMAIL:EMAIL,ADMIN_TICKET_KEY:toB64(new Uint8Array(32).fill(7))};
 const h=createHandler({fetcher:async url=>{assert.equal(url,ISS+'/cdn-cgi/access/certs');return Response.json({keys:[jwk]})},clock:()=>NOW});
 const origin='https://admin.sarkarpe.com',header={'Cf-Access-Jwt-Assertion':access};
 const home=await h.fetch(new Request(origin+'/',{headers:header}),env);assert.equal(home.status,200);
 const csrf=(await home.text()).match(/name="csrf" value="([^"]+)"/)[1];
 const payload={csrf,action:'add',id:'',revision:'0',agency:draft.agency,reference:draft.reference,kind:draft.kind,confirmation:'yes',...fixtureData};
 const post=(path,fields,from=origin)=>new Request(origin+path,{method:'POST',headers:{...header,origin:from,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields)});
 assert.equal((await h.fetch(post('/preview',payload,'https://wrong.example'),env)).status,400);assert.equal(calls.length,1);
 const p=await h.fetch(post('/preview',payload),env);assert.equal(p.status,200);const html=await p.text();assert.match(html,/Confirm exact private preview/);assert.match(html,/Your next-step checklist/);assert.doesNotMatch(html,/Source checked/i);
 const ticket=html.match(/name="ticket" value="([^"]+)"/)[1],decoded=JSON.parse(Buffer.from(ticket.split('.')[0],'base64url').toString('utf8'));
 assert.deepEqual(decoded.payload,{id:'a'.repeat(64)});assert.ok(!html.includes('synthetic-owner-token'));
 assert.equal(calls.filter(([p])=>p==='/confirm').length,0);
 assert.equal((await h.fetch(post('/confirm',{ticket,approve:'no'}),env)).status,400);
 assert.equal((await h.fetch(post('/confirm',{ticket:ticket+'x',approve:'yes'}),env)).status,400);
 assert.equal(calls.filter(([p])=>p==='/confirm').length,0);
 assert.equal((await h.fetch(post('/confirm',{ticket,approve:'yes'}),env)).status,200);
 assert.equal(calls.filter(([p])=>p==='/confirm').length,1);
});
