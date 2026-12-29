import {sections,tools,trust} from '../data/registry';
import {PUBLIC_ROUTES,CANONICAL_ORIGIN} from '../lib/index-policy.mjs';
const actual=['/','/tools/',...sections.map(x=>'/'+x.id+'/'),...trust.map(x=>'/'+x.id+'/'),...tools.map(x=>'/tools/'+x.id+'/')];
if(actual.length!==PUBLIC_ROUTES.length || new Set(actual).size!==actual.length || actual.some(path=>!PUBLIC_ROUTES.includes(path)))throw new Error('Public sitemap routes need explicit index policy review');
export const GET = () => new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+actual.map(path=>'<url><loc>'+CANONICAL_ORIGIN+path+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8'}});
