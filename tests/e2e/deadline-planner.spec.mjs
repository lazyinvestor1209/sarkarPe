import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const KEY='sarkarpe-local-deadlines-v1';
for(const width of [320,390,1440])test('local deadline planner and genuine ICS '+width,async({page,context})=>{
 const requests=[];page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 await page.setViewportSize({width,height:900});await page.goto('/tools/deadline-planner/');
 await expect(page.getByRole('heading',{level:1})).toHaveText('Free Application Deadline Planner');await expect(page.locator('#deadline-fields')).toBeEnabled();
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/deadline-planner/');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 await context.setOffline(true);
 await page.locator('#deadline-title').fill('Synthetic fee; reminder, not real');
 await page.locator('#deadline-date').fill('2027-01-15');await page.locator('#deadline-time').fill('17:00');
 await expect(page.locator('#deadline-zone')).toHaveValue('330');
 const download=page.waitForEvent('download');await page.locator('#deadline-export').focus();await page.keyboard.press('Enter');
 const file=await download;expect(file.suggestedFilename()).toBe('sarkarpe-deadline.ics');const ics=await fs.readFile(await file.path(),'utf8');
 expect(ics).toContain('DTSTART:20270115T113000Z\r\n');expect(ics).toContain('Synthetic fee\\; reminder\\, not real');expect(ics).not.toContain('BEGIN:VALARM');
 expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBeNull();
 await page.locator('#deadline-save').click();await expect(page.locator('#deadline-list li')).toHaveCount(1);
 await page.locator('#deadline-save').click();await expect(page.locator('#deadline-status')).toHaveText('This deadline is already saved.');
 await page.getByRole('button',{name:'Clear form'}).click();await expect(page.locator('#deadline-title')).toHaveValue('');await expect(page.locator('#deadline-list li')).toHaveCount(1);
 await page.locator('#deadline-title').fill('Synthetic all-day date');await page.locator('#deadline-date').fill('2028-02-29');await expect(page.locator('#deadline-zone')).toBeDisabled();
 const another=page.waitForEvent('download');await page.locator('#deadline-export').click();const allDay=await fs.readFile(await (await another).path(),'utf8');expect(allDay).toContain('DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301');
 await page.locator('#deadline-save').click();await expect(page.locator('#deadline-list li')).toHaveCount(2);
 await page.getByRole('button',{name:'Delete deadline: Synthetic all-day date'}).click();await expect(page.locator('#deadline-list li')).toHaveCount(1);
 await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await expect(page.locator('#deadline-title')).toHaveValue('');
 await context.setOffline(false);await page.reload();await expect(page.locator('#deadline-list li')).toHaveCount(1);await expect(page.locator('#deadline-title')).toHaveValue('');
 await page.getByRole('button',{name:'Clear saved list'}).click();await expect(page.locator('#deadline-list li')).toHaveCount(0);expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBeNull();
 expect(requests.every(r=>r.method==='GET'&&(r.url.startsWith('http://127.0.0.1:4321')||r.url.startsWith('blob:http://127.0.0.1:4321/')))).toBeTruthy();
 expect(await page.evaluate(()=>[sessionStorage.length,location.search])).toEqual([0,'']);
});
test('without JS the guide is usable and input cannot be submitted',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto('/tools/deadline-planner/');
 await expect(page.getByRole('heading',{name:'How to avoid missing an application deadline'})).toBeVisible();await expect(page.locator('#deadline-export')).toBeDisabled();await expect(page.locator('#deadline-save')).toBeDisabled();await expect(page.locator('form [name]')).toHaveCount(0);await context.close();
});
test('corrupt storage is not overwritten and explicit clear is required',async({page})=>{
 await page.addInitScript(key=>localStorage.setItem(key,'malformed synthetic fixture'),KEY);await page.goto('/tools/deadline-planner/');
 await expect(page.locator('#deadline-save')).toBeDisabled();await expect(page.locator('#deadline-list-status')).toContainText('could not be read');
 expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBe('malformed synthetic fixture');
 await page.getByRole('button',{name:'Clear saved list'}).click();await expect(page.locator('#deadline-save')).toBeEnabled();expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBeNull();
});
test('native application helper links, exact sitemap, privacy disclosure',async({page,request})=>{
 for(const path of ['/','/tools/']){await page.goto(path);await expect(page.locator('a[href="/tools/deadline-planner/"]')).toBeVisible()}
 await page.locator('a[href="/tools/deadline-planner/"]').click();await expect(page).toHaveURL(/\/tools\/deadline-planner\/$/);
 const xml=await request.get('/sitemap.xml');expect(xml.ok()).toBeTruthy();expect(await xml.text()).toContain('<loc>https://sarkarpe.com/tools/deadline-planner/</loc>');
 await page.goto('/privacy/');await expect(page.getByRole('heading',{name:'Local deadline planner'})).toBeVisible();await expect(page.getByText('If you explicitly choose Save on this device',{exact:false})).toContainText('local storage');
});
