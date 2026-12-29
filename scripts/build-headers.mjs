import fs from 'node:fs/promises';
const path='dist/_headers';
let text=await fs.readFile(path,'utf8');
if(process.env.SITE_INDEXABLE!=='true')text=text.replace(/^\/\*\n/,'/*\n  X-Robots-Tag: noindex, nofollow\n');
await fs.writeFile(path,text);
