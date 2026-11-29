const { chromium } = require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 for(const width of [375,820]){
 const ctx=await browser.newContext({viewport:{width,height:850},colorScheme:width===375?'light':'dark'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');await page.locator('nav button').first().waitFor();
 for(const name of ['Planner','Learning','Insights','More','Today']){await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();assert.ok(await page.locator('main').innerText());}
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
 await ctx.setOffline(true);await page.reload();await page.locator('nav button').first().waitFor();
 await page.getByRole('button',{name:'More',exact:true}).click();await page.getByRole('button',{name:'音楽',exact:true}).click();assert.equal(await page.locator('.music-track').count(),8);
 assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});