const { chromium } = require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 for(const width of [375,820]){
 const ctx=await browser.newContext({viewport:{width,height:850},colorScheme:width===375?'light':'dark'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');await page.locator('nav button').first().waitFor();
 await page.clock.setFixedTime(new Date('2026-11-30T11:26:00'));
 await page.evaluate(()=>{const d=today();state.days[d]={type:'office'};state.missedTimes=[{date:d,start:'06:00',end:'09:30',reason:'睡眠・移動',resume:d+' 10:57',study:60,summary:'',earlierSlots:[]}];save();});
 await page.reload();
 const move=page.getByRole('button',{name:'振替先を確認して移動'});
 assert.ok(await move.isVisible());
 page.once('dialog',d=>d.accept());
 await move.click();
 assert.equal(await move.count(),0);
 await page.reload();
 assert.equal(await page.evaluate(()=>dayItems(today()).find(e=>e.category==='簿記論').start),'18:00');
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