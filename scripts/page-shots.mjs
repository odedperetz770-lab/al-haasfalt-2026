// Screenshots of pages at 390 and 1280 (stage 5, 13.11). Usage: node scripts/page-shots.mjs <base> <out-dir> <path>... (FULL=1 for full page)
import { chromium } from 'playwright-core';import fs from 'node:fs';
const [base,out,...paths]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',headless:true});
for(const p of paths){for(const w of [390,1280]){const ctx=await b.newContext({viewport:{width:w,height:w<768?844:900}});const pg=await ctx.newPage();
await pg.goto(base+p,{waitUntil:'networkidle'}).catch(()=>{});await pg.waitForTimeout(600);
const c=pg.locator('#cookie-consent-banner button').last();if(await c.isVisible().catch(()=>false))await c.click().catch(()=>{});
const tag=p.replace(/^\/|\/$/g,'').replace(/[\/?=&]/g,'_')||'home';await pg.screenshot({path:`${out}/${tag}-${w}.png`,fullPage:process.env.FULL==='1'});await ctx.close();}}
await b.close();
