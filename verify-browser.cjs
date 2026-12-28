const { chromium } = require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 for(const width of [320,375,430,820]){
 console.log('Checking viewport',width);
 const ctx=await browser.newContext({timezoneId:'Asia/Tokyo',viewport:{width,height:850},colorScheme:width===375?'light':'dark',isMobile:width<600,hasTouch:width<600,deviceScaleFactor:width<600?3:1});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(10000);
 await page.clock.setFixedTime(new Date('2026-12-28T10:30:00+09:00'));
 const expand=async text=>{
  const summary=page.locator('#app summary').filter({hasText:text}).first();
  if(!await summary.evaluate(el=>el.parentNode.open))await summary.click();
 };
 const analysis=()=>expand('週次レビュー・詳細分析'),prep=()=>expand('明日の準備');
 await page.goto('http://127.0.0.1:8080/');await page.locator('nav button').first().waitFor();
 const picker=page.locator('dialog.replan');
 const showPicker=async()=>{
  await page.locator('.replan-open').click();
  await picker.waitFor();
  assert.ok(await picker.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 };
 const before=await page.evaluate(()=>JSON.stringify(state.rolloverPlans[today()].rows));
 await showPicker();
 await picker.getByLabel('未完了を検索').fill('Basic Concepts');
 await picker.locator('.replan-item').first().click();
 await picker.locator('input[name=minutes]').fill('15');
 assert.ok(await picker.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await picker.locator('.replan-apply').click();
 await page.locator('.replan-note').waitFor();
 assert.ok(await page.locator('.entry-title').filter({hasText:'Basic Concepts'}).first().isVisible());
 await page.reload();
 await showPicker();
 await picker.locator('[data-undo]').first().click();
 assert.equal(await page.evaluate(()=>JSON.stringify(state.rolloverPlans[today()].rows)),before);
 await showPicker();
 await picker.locator('.exec-sheet-close').click();
 assert.equal(await picker.count(),0);
 const guide=page.locator('#embedded-user-guide');
 await guide.locator(':scope > summary').click();
 await guide.locator('summary').filter({hasText:'未完了の割り当てと復習の進み方'}).click();
 assert.ok((await guide.innerText()).includes('残り10分'));
 assert.ok(await guide.locator('a[href="./daily-guide.html"]').count()>0);
 await guide.locator(':scope > summary').click();
 assert.equal(await page.locator('a.app-launch[href="shortcuts://run-shortcut?name=StudyOS-AppBlock"]').count(),1);
 // A real missed review carries just its outstanding minutes into tomorrow.
 if(width===820){
  const saved=await page.evaluate(()=>JSON.stringify(state));
  await page.evaluate(()=>{
   state.logs.push({id:uid(),date:'2026-12-23',taskId:'mcq-0',title:'MCQ｜Basic Concepts',subject:'FAR',minutes:120});
   save();render();
  });
  await showPicker();
  await picker.locator('.replan-item').filter({hasText:'1日後復習'}).first().click();
  await picker.locator('.replan-apply').click();
  await page.locator('.replan-note').waitFor();
  const mark=page.locator('#todaySchedule [data-task="mcq-0"]').first();
  page.once('dialog',dialog=>dialog.accept('5'));
  await mark.selectOption('一部実施');
  assert.equal(await page.evaluate(()=>studyProgressMap(today()).get('mcq-0').next.left),10);
  await mark.selectOption('実施済');
  assert.equal(await page.evaluate(()=>studyProgressMap(today()).get('mcq-0').next.due),'2026-12-30');
  await page.evaluate(v=>{state=JSON.parse(v);save();render()},saved);
 }
 console.log('PASS picker, persistence, undo, close and manual');
 for(const name of ['予定','教材','分析','その他','今日']){await page.getByRole('navigation').getByRole('button',{name,exact:true}).click();assert.ok(await page.locator('main').innerText());}
 await page.getByRole('button',{name:'分析',exact:true}).click();await analysis();
 assert.ok(await page.getByRole('heading',{name:'週次レビュー',exact:true}).isVisible());
 await page.getByRole('button',{name:'学習の傾向'}).click();await analysis();
 await page.getByLabel('期間',{exact:true}).selectOption('month');await analysis();
 assert.ok(await page.getByRole('heading',{name:'科目別の学習時間'}).isVisible());
 await page.getByRole('button',{name:'振り返り・改善'}).click();await analysis();
 assert.ok(await page.getByText('改善実験',{exact:true}).isVisible());
 await page.getByRole('button',{name:'その他',exact:true}).click();
 await prep();const note=page.getByLabel('明日の教材・予想される障害');
 await note.fill('FAR問題集を準備');await note.press('Tab');
 await page.reload();await page.getByRole('button',{name:'その他',exact:true}).click();
 await prep();assert.equal(await note.inputValue(),'FAR問題集を準備');
 await page.getByRole('button',{name:'明日の計画を確認した'}).click();
 await prep();assert.equal(await page.locator('#app [role=status]').innerText(),'明日の計画を確認済み');
 await page.getByRole('button',{name:'明日に予定を追加'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.locator('[name=name]').fill('夜の計画テスト');
 await dialog.locator('[name=duration]').fill('10');
 await dialog.locator('[name=duration]').press('Tab');
 await dialog.locator('#agendaFree button').first().click();
 await dialog.getByRole('button',{name:'保存',exact:true}).click();
 await prep();assert.ok(await page.getByRole('button',{name:/夜の計画テスト/}).isVisible());
 assert.ok((await page.locator('#app [role=status]').innerText()).includes('予定が変わりました'));
 await page.getByRole('button',{name:'直前の予定編集を取消'}).click();
 await prep();assert.equal(await page.locator('#app [role=status]').innerText(),'明日の計画を確認済み');
 await page.getByRole('button',{name:'明日の時間割を開く'}).click();
 assert.equal(await page.locator('nav [aria-current="page"]').innerText(),'予定');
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
 assert.ok(await page.locator('.exec-first .next-action').isVisible());
 assert.ok(await page.locator('.exec-overview .bar').isVisible());
 assert.ok(await page.getByRole('heading',{name:'今日のスケジュール'}).isVisible());
 assert.ok(await page.getByRole('button',{name:'＋ 予定追加'}).isVisible());
 if(width<600){
  assert.ok(await page.locator('.quick-status').first().evaluate(e=>e.getBoundingClientRect().height>=44));
  assert.ok(await page.locator('nav button').first().evaluate(e=>e.getBoundingClientRect().height>=44));
 }
 const ratios=await page.locator('.timetable-entry').evaluateAll(rows=>{
  const luminance=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
  const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  return rows.filter(r=>r.getClientRects().length).flatMap(r=>[...r.querySelectorAll('.entry-time,.entry-title,.exec-entry-body small,.exec-status-control span')].map(e=>contrast(getComputedStyle(e).color,getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'?getComputedStyle(r).backgroundColor:getComputedStyle(e).backgroundColor)));
 });
 assert.ok(ratios.length>0&&ratios.every(x=>x>=4.5),JSON.stringify(ratios));
 assert.ok(await page.evaluate(async()=>{const r=await fetch('./summit.jpg');return r.ok&&(await r.blob()).size>1000}));
 await settings();
 await page.getByLabel('画面の配色').selectOption('system');
 assert.equal(await currentTheme(),system);
 await page.emulateMedia({colorScheme:opposite});
 await page.waitForFunction(t=>document.documentElement.dataset.theme===t,opposite);
 await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active);await page.reload();
 await ctx.setOffline(true);await page.reload();await page.locator('nav button').first().waitFor();
 await page.getByRole('button',{name:'その他',exact:true}).click();assert.equal(await page.locator('nav #tabs svg').count(),5);assert.equal(await page.getByText('関連アプリ',{exact:true}).count(),0);await page.getByRole('button',{name:'集中用BGM',exact:true}).click();assert.equal(await page.locator('.music-track').count(),8);
 await page.locator('#tabs button').first().click();await showPicker();await picker.locator('.exec-sheet-close').click();
 assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});