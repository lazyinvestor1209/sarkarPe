import {test,expect} from '@playwright/test';
test('bilingual privacy discloses future advertising truthfully without live ad requests or placeholder verification',async({browser,request})=>{
 const ctx=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}}),page=await ctx.newPage();
 const external=[];page.on('request',r=>{const u=new URL(r.url());if(u.origin!=='http://127.0.0.1:4321'&&!['blob:','data:'].includes(u.protocol))external.push(r.url())});
 for(const [path,heading,active,conditional,personal,local] of [
  ['/privacy/','Advertising and cookies','Google AdSense is not active.','If we introduce advertising in the future','personalize ads based on visits to this and other websites','document files and tool inputs remain local'],
  ['/hi/privacy/','विज्ञापन और कुकी','Google AdSense अभी चालू नहीं है।','भविष्य में विज्ञापन शुरू होने पर','इस और दूसरी वेबसाइटों पर आपकी पिछली गतिविधि','दस्तावेज़ व टूल में डाली गई जानकारी आपके उपकरण पर ही रहे']
 ]){
  const response=await page.goto(path);expect(response.status()).toBe(200);
  const block=page.locator('section').filter({has:page.getByRole('heading',{name:heading,exact:true})});
  for(const phrase of [active,conditional,personal,local])await expect(block).toContainText(phrase);
  await expect(block.locator('a[href="https://policies.google.com/technologies/partner-sites"]')).toHaveAttribute('rel','noopener noreferrer');
  await expect(block.locator('a[href="https://myadcenter.google.com/"]')).toHaveAttribute('rel','noopener noreferrer');
  const analytics=page.locator('section').filter({has:page.getByRole('heading',{name:path.startsWith('/hi/')?'वेबसाइट का इस्तेमाल समझना':'Website analytics',exact:true})});
  await expect(analytics).toContainText('Cloudflare Web Analytics');
  await expect(analytics).toContainText(path.startsWith('/hi/')?'IP पता':'source IP');
  await expect(analytics.locator('a[href="https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/"]')).toHaveAttribute('rel','noopener noreferrer');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('meta[name="google-adsense-account"],script[src*="googlesyndication"],iframe[src*="doubleclick"]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
 }
 await page.goto('/');await expect(page.locator('meta[name="google-adsense-account"],script[src*="googlesyndication"]')).toHaveCount(0);
 await page.goto('/tools/qr-code-generator/');await expect(page.locator('script[src*="googlesyndication"],iframe[src*="doubleclick"]')).toHaveCount(0);
 expect(external).toEqual([]);
 const adsTxt=await request.get('/ads.txt');expect(adsTxt.status()).toBe(404);
 await ctx.close();
});
