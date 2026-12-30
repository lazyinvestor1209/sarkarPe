import fs from 'node:fs/promises';
import {responseHeaderText,PUBLIC_ROUTES} from '../src/lib/index-policy.mjs';
const source=new URL('../public/_headers',import.meta.url);
const output=new URL('../dist/',import.meta.url);
for(const route of PUBLIC_ROUTES) {
 const stat=await fs.stat(new URL(route.slice(1)+'index.html',output));
 if(!stat.isFile() || !stat.size)throw new Error('Missing built public page: '+route);
}
for(const relative of ['404.html','robots.txt','sitemap.xml']) {
 const stat=await fs.stat(new URL(relative,output));
 if(!stat.isFile() || !stat.size)throw new Error('Missing built public metadata or fallback: '+relative);
}
await fs.writeFile(new URL('_headers',output),responseHeaderText(await fs.readFile(source,'utf8')));

// Include the complete third-party Apache-2.0 license from the pinned npm package.
await fs.mkdir(new URL('_licenses/',output),{recursive:true});
await fs.copyFile(new URL('../node_modules/pdfjs-dist/LICENSE',import.meta.url),new URL('_licenses/pdfjs-dist.txt',output));
