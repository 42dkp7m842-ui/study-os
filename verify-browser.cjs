const { chromium } = require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 for(const width of [375,820]){
 const ctx=await browser.newContext({viewport:{width,height:850},colorScheme:width===375?'light':'dark'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');await page.locator('nav button').first().waitFor();
 for(const name of ['予定','教材','分析','その他','今日']){await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();assert.ok(await page.locator('main').innerText());}
 const system=width===375?'light':'dark', opposite=system==='dark'?'light':'dark';
 const currentTheme=()=>page.locator('html').getAttribute('data-theme');
 const settings=async()=>{await page.getByRole('button',{name:'その他',exact:true}).click();await page.getByRole('button',{name:'設定・バックアップ'}).click();};
 await settings();
 assert.equal(await currentTheme(),system);
 await page.getByLabel('画面の配色').selectOption(opposite);
 assert.equal(await currentTheme(),opposite);
 await page.reload();await settings();
 assert.equal(await page.getByLabel('画面の配色').inputValue(),opposite);
 await page.getByLabel('画面の配色').selectOption('system');
 assert.equal(await currentTheme(),system);
 await page.emulateMedia({colorScheme:opposite});
 await page.waitForFunction(t=>document.documentElement.dataset.theme===t,opposite);
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
 await ctx.setOffline(true);await page.reload();await page.locator('nav button').first().waitFor();
 await page.getByRole('button',{name:'その他',exact:true}).click();assert.equal(await page.locator('nav svg').count(),5);assert.equal(await page.getByText('関連アプリ',{exact:true}).count(),0);await page.getByRole('button',{name:'音楽',exact:true}).click();assert.equal(await page.locator('.music-track').count(),8);
 assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});