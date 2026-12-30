import registry from './auto-source-registry.json' with {type:'json'};
import data from './automated-notices.json' with {type:'json'};
import {validateAutoArtifact} from './auto-notice-validator.mjs';
const checked=validateAutoArtifact(data,registry);
export type AutomaticDetail={reviewedAt:string;intro:string;sourceUrl:string;sections:{field:string;value:string|string[];locator:string}[]};
export const automatedNotices=checked.records.map((r:any)=>r.notice);
export const automatedDetails=new Map<string,AutomaticDetail>(checked.records.map((r:any)=>[r.notice.id,r.detail]));
const automaticById=new Map(automatedNotices.map((n:any)=>[n.id,n]));
export function automaticDetailFor(n:{id:string}){return automaticById.get(n.id)===n?automatedDetails.get(n.id):undefined;}
export function automaticDetailHref(n:{id:string}){return automaticDetailFor(n)?'/updates/'+n.id+'/':undefined;}

