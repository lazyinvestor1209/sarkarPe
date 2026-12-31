import type {ActionNotice} from '../data/action-notices';
type RelatedNoticeLink=Pick<ActionNotice,'id'|'title'|'agency'|'publishedAt'> & {href:string};
// Input is the exact set of generated detail routes, never all discovery cards.
export function relatedNoticeLinks(current:ActionNotice,published:readonly ActionNotice[]):RelatedNoticeLink[]{
 const seen=new Set([current.id]);
 const match=(n:ActionNotice)=>(n.kind===current.kind?2:0)+(n.agency===current.agency?1:0);
 return [...published].sort((a,b)=>match(b)-match(a)||b.publishedAt.localeCompare(a.publishedAt)||a.id.localeCompare(b.id))
  .filter(n=>{if(seen.has(n.id))return false;seen.add(n.id);return true})
  .slice(0,5).map(({id,title,agency,publishedAt})=>({id,title,agency,publishedAt,href:'/updates/'+id+'/'}));
}
