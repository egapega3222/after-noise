import {chromium} from 'playwright-core';
import chrome from '@sparticuz/chromium';
import sharp from 'sharp';
import {mkdir,writeFile,copyFile} from 'node:fs/promises';
import {address} from './public/press/portfolio-data.js';
const dest='public/press/home/';
await mkdir(dest,{recursive:true});
const results={};
const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:chrome.args.filter(x=>x!=="--single-process"),headless:true});
const context=await browser.newContext({viewport:{width:1360,height:846},locale:'ru-RU',reducedMotion:'reduce'});
const entries=Array.from({length:20},(_,i)=>String(i+1).padStart(2,'0'));
async function capture(id){
 const page=await context.newPage();
 try{
  const url=address({id});
  const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000});
  if(!r.ok()||new URL(page.url()).host!==new URL(url).host)throw Error('Bad home '+r.status());
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(id==='06'?4000:2100);
  const t=(await page.locator('body').innerText()).trim();
  if(!t||/временно недоступен|не удалось открыть\s*\n|FUNCTION_INVOCATION_FAILED|ошибка загрузки|Protected Deployment/i.test(t))throw Error('Incomplete screen');
  await sharp(await page.screenshot({animations:'disabled',timeout:15000})).webp({quality:88}).toFile(dest+id+'.webp');
  console.log('Captured',id,await page.title());
  results[id]=true;
 }finally{await page.close()}
}
try { for (const id of entries) await capture(id) } finally { await browser.close() }
