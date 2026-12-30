import {test,expect} from '@playwright/test';
for(const width of [320,390,1440])test('private date calculator at '+width,async({page,context})=>{
 const requests=[];page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
 await page.setViewportSize({width,height:900});await page.goto('/tools/age-calculator/');
 await expect(page.getByRole('heading',{level:1})).toHaveText('Free Age Calculator for Exam Cutoff Dates');
 await expect(page.locator('#age-fields')).toBeEnabled();
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sarkarpe.com/tools/age-calculator/');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,follow');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 await context.setOffline(true);
 await page.locator('#age-dob').fill('2002-07-15');await page.locator('#age-cutoff').fill('2026-01-01');
 await page.locator('#age-min').fill('18');await page.locator('#age-max').fill('25');
 await page.getByRole('button',{name:'Calculate age'}).focus();await page.keyboard.press('Enter');
 await expect(page.locator('#age-y')).toHaveText('23');await expect(page.locator('#age-m')).toHaveText('5');await expect(page.locator('#age-d')).toHaveText('17');
 await expect(page.locator('#age-range')).toHaveText('Within your entered completed-year limits.');
 await page.locator('#age-max').fill('22');await expect(page.locator('#age-output')).toBeHidden();await page.getByRole('button',{name:'Calculate age'}).click();await expect(page.locator('#age-range')).toHaveText('Outside your entered completed-year limits.');
 await page.locator('#age-cutoff').fill('2000-01-01');await page.getByRole('button',{name:'Calculate age'}).click();await expect(page.locator('#age-status')).toContainText('before the date of birth');await expect(page.locator('#age-output')).toBeHidden();
 await page.locator('#age-dob').fill('2100-12-31');await page.locator('#age-cutoff').fill('2100-12-31');await page.getByRole('button',{name:'Calculate age'}).click();await expect(page.locator('#age-status')).toContainText('cannot be in the future');await expect(page.locator('#age-output')).toBeHidden();
 await page.locator('#age-dob').fill('2004-02-29');await page.locator('#age-cutoff').fill('2025-02-28');await page.getByRole('button',{name:'Calculate age'}).click();await expect(page.locator('#age-y')).toHaveText('21');await expect(page.locator('#age-m')).toHaveText('0');await expect(page.locator('#age-d')).toHaveText('0');
 await page.getByRole('button',{name:'Clear',exact:true}).click();await expect(page.locator('#age-dob')).toHaveValue('');await expect(page.locator('#age-min')).toHaveValue('');await expect(page.locator('#age-max')).toHaveValue('');await expect(page.locator('#age-output')).toBeHidden();await expect(page.locator('#age-dob')).toBeFocused();
 await page.locator('#age-dob').fill('2002-07-15');await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await expect(page.locator('#age-dob')).toHaveValue('');await expect(page.locator('#age-cutoff')).toHaveValue('');
 expect(requests.every(r=>r.method==='GET'&&r.url.startsWith('http://127.0.0.1:4321'))).toBeTruthy();
 expect(await page.evaluate(()=>[Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])),sessionStorage.length,location.search])).toEqual([{'sarkarpe-language-v1':'en'},0,'']);
});
test('age guide remains useful with JS disabled and native controls cannot submit DOB',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto('/tools/age-calculator/');
 await expect(page.getByRole('heading',{name:'How to calculate age for an examination'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Calculate age'})).toBeDisabled();await expect(page.locator('form input[name]')).toHaveCount(0);await context.close();
});
test('native discovery links and sitemap include the exact standalone age route',async({page,request})=>{
 for(const path of ['/','/tools/']){await page.goto(path);await expect(page.locator('a[href="/tools/age-calculator/"]')).toBeVisible();}
 await page.locator('a[href="/tools/age-calculator/"]').click();await expect(page).toHaveURL(/\/tools\/age-calculator\/$/);
 const xml=await request.get('/sitemap.xml');expect(xml.ok()).toBeTruthy();expect(await xml.text()).toContain('<loc>https://sarkarpe.com/tools/age-calculator/</loc>');
});
