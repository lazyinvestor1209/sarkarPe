const MAX_PAGES=200;
const fail=(message:string):never=>{throw new Error(message)};
export function pageIndices(text:string,count:number):number[]{
 if(!text.trim()||text.length>400)fail('Enter a valid page number or range.');
 const result:number[]=[],seen=new Set<number>();
 for(const term of text.split(',')){
  const m=term.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!m)fail('Use ascending numbers or ranges, for example 1-3, 5.');
  const start=Number(m[1]),end=Number(m[2]??m[1]);
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<1||end<start||end>count||end-start>MAX_PAGES)fail('Page range is outside the document or not ascending.');
  for(let n=start;n<=end;n++){if(seen.has(n))fail('Do not repeat page numbers.');seen.add(n);result.push(n-1);}
 }
 if(!result.length||result.length>MAX_PAGES)fail('The selected output exceeds the page limit.');
 return result;
}
