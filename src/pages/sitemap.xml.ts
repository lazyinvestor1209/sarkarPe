import {sections,tools,trust} from '../data/registry';
import {PUBLIC_ROUTES,CANONICAL_ORIGIN,UNREVIEWED_GUIDE_ROUTES,HELD_QUALITY_ROUTES} from '../lib/index-policy.mjs';
import {governmentServices} from '../data/government-services';
const guideRoutes=['/government-services/',...governmentServices.map(g=>'/government-services/'+g.id+'/')];
if(guideRoutes.length!==UNREVIEWED_GUIDE_ROUTES.length || new Set(guideRoutes).size!==guideRoutes.length || guideRoutes.some(path=>!UNREVIEWED_GUIDE_ROUTES.includes(path)||PUBLIC_ROUTES.includes(path)))throw new Error('Government service candidate route policy mismatch');
if(HELD_QUALITY_ROUTES.some(path=>PUBLIC_ROUTES.includes(path)||!sections.some(x=>'/'+x.id+'/'===path)))throw new Error('Quality-held category route policy mismatch');
const actual=['/','/tools/','/tools/age-calculator/','/tools/deadline-planner/','/tools/qr-code-generator/',...sections.map(x=>'/'+x.id+'/').filter(path=>!HELD_QUALITY_ROUTES.includes(path)),...trust.map(x=>'/'+x.id+'/'),...tools.map(x=>'/tools/'+x.id+'/')];
if(actual.length!==PUBLIC_ROUTES.length || new Set(actual).size!==actual.length || actual.some(path=>!PUBLIC_ROUTES.includes(path)))throw new Error('Public sitemap routes need explicit index policy review');
export const GET = () => new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+actual.map(path=>'<url><loc>'+CANONICAL_ORIGIN+path+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8'}});
