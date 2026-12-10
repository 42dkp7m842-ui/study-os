const { chromium } = require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 for(const width of [320,375,430,820]){
 const ctx=await browser.newContext({viewport:{width,height:850},colorScheme:width===375?'light':'dark',isMobile:width<600,hasTouch:width<600,deviceScaleFactor:width<600?3:1});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');await page.locator('nav button').first().waitFor();
 for(const name of ['予定','教材','分析','その他','今日']){await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();assert.ok(await page.locator('main').innerText());}
 await page.getByRole('button',{name:'分析',exact:true}).click();
 assert.ok(await page.getByRole('heading',{name:'週次レビュー',exact:true}).isVisible());
 await page.getByRole('button',{name:'学習の傾向'}).click();
 await page.getByLabel('期間',{exact:true}).selectOption('month');
 assert.ok(await page.getByRole('heading',{name:'科目別の学習時間'}).isVisible());
 await page.getByRole('button',{name:'振り返り・改善'}).click();
 assert.ok(await page.getByText('改善実験',{exact:true}).isVisible());
 await page.getByRole('button',{name:'その他',exact:true}).click();
 const note=page.getByLabel('明日の教材・予想される障害');
 await note.fill('FAR問題集を準備');await note.press('Tab');
 await page.reload();await page.getByRole('button',{name:'その他',exact:true}).click();
 assert.equal(await note.inputValue(),'FAR問題集を準備');
 await page.getByRole('button',{name:'明日の計画を確認した'}).click();
 assert.equal(await page.getByRole('status').innerText(),'明日の計画を確認済み');
 await page.getByRole('button',{name:'明日に予定を追加'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.locator('[name=name]').fill('夜の計画テスト');
 await dialog.locator('[name=duration]').fill('10');
 await dialog.locator('[name=duration]').press('Tab');
 await dialog.locator('#agendaFree button').first().click();
 await dialog.getByRole('button',{name:'保存',exact:true}).click();
 assert.ok(await page.getByRole('button',{name:/夜の計画テスト/}).isVisible());
 assert.ok((await page.getByRole('status').innerText()).includes('予定が変わりました'));
 await page.getByRole('button',{name:'直前の予定編集を取消'}).click();
 assert.equal(await page.getByRole('status').innerText(),'明日の計画を確認済み');
 await page.getByRole('button',{name:'明日の時間割を開く'}).click();
 assert.equal(await page.locator('nav [aria-current="page"]').innerText(),'予定');
 assert.equal(await page.locator('a[href="shortcuts://run-shortcut?name=StudyOS-AppBlock"]').count(),1);
 const system=width===375?'light':'dark', opposite=system==='dark'?'light':'dark';
 const currentTheme=()=>page.locator('html').getAttribute('data-theme');
 const settings=async()=>{await page.getByRole('button',{name:'その他',exact:true}).click();await page.getByRole('button',{name:'設定・バックアップ'}).click();};
 await settings();
 assert.equal(await currentTheme(),system);
 await page.getByLabel('画面の配色').selectOption(opposite);
 assert.equal(await currentTheme(),opposite);
 const storage=await page.evaluate(()=>JSON.parse(localStorage.getItem('study-os-local-v1')));
 assert.ok(storage.tasks.length);
 await page.reload();await settings();
 assert.equal(await page.getByLabel('画面の配色').inputValue(),opposite);
 const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('study-os-local-v1')));
 for(const key of ['tasks','logs','events','reviews','habitMarks','agendaEdits'])assert.deepEqual(restored[key],storage[key]);
 await page.getByRole('button',{name:'今日',exact:true}).click();
 assert.ok(await page.locator('.summit-hero').isVisible());
 assert.ok(await page.locator('.summit-ring').isVisible());
 assert.ok(await page.getByRole('heading',{name:'今日のスケジュール'}).isVisible());
 assert.ok(await page.getByRole('button',{name:'＋ 予定追加'}).isVisible());
 if(width<600){
  assert.ok(await page.locator('.quick-status').first().evaluate(e=>e.getBoundingClientRect().height>=44));
  assert.ok(await page.locator('nav button').first().evaluate(e=>e.getBoundingClientRect().height>=44));
 }
 const ratios=await page.locator('.timetable-entry').evaluateAll(rows=>{
  const luminance=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
  const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  return rows.filter(r=>r.getClientRects().length).flatMap(r=>[...r.querySelectorAll('.entry-time,.entry-title,small,.quick-status')].map(e=>contrast(getComputedStyle(e).color,getComputedStyle(e.matches('select')?e:r).backgroundColor)));
 });
 assert.ok(ratios.length>0&&ratios.every(x=>x>=4.5),JSON.stringify(ratios));
 assert.ok(await page.evaluate(async()=>{const r=await fetch('./summit.jpg');return r.ok&&(await r.blob()).size>1000}));
 await settings();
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
require('./verify-thinking.cjs');
