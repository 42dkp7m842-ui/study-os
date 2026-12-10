const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright-core');
const url = process.env.THINKING_URL || 'http://127.0.0.1:8080/thinking-lab/';
(async () => {
 const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--no-sandbox']});
 try {
 for(const size of [{width:390,height:844},{width:820,height:1180}]){
  const context=await browser.newContext({viewport:size,isMobile:true,hasTouch:true});
  const p=await context.newPage();p.setDefaultTimeout(7500);const errors=[];const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(url).origin)external.push(r.url())});
  p.on('pageerror',err=>errors.push(err.message));p.on('dialog',d=>d.accept());
  await p.goto(url);await p.waitForSelector('#homeQ');
  const counts=await p.evaluate(()=>[DATA.length,SCENES.length,QUICK.length,CASES.length]);
  assert.deepEqual(counts,[149,36,110,77]);
  let seed={schema:'thinking-lab-v1',learned:[1],favorites:[2],logs:[],theme:'dark',quickV5:{recent:[101],favorites:[102]},practiceV3:{cases:{},caseDrafts:{},draft:null}};
  await p.evaluate(seed=>localStorage.setItem('thinking-lab-v1',JSON.stringify(seed)),seed);await p.reload();
  assert(await p.locator('html.dark').count());
  const own=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('thinking-lab-v1')));
  const go=async page=>p.evaluate(v=>go(v),page);
  const body=()=>p.locator('body').innerText();
  await p.locator('#homeQ').fill('会いたい');await p.locator('#homeRows button').first().click();assert(await p.locator('#quickPhrase').count());
  await p.locator('[data-quick-fav]').click();await p.locator('[data-quick-check]').first().check();await p.locator('[data-quick-plan]').click();
  await p.locator('#plan button[type="submit"],#plan button.primary').first().click();
  assert((await own()).logs.length===1);
  await p.evaluate(()=>go('detail',237));await p.locator('[data-one-plan]').click();assert.equal((await own()).logs.length,2);
  await go('book');await p.locator('[data-edit="principle"]').last().click();await p.locator('#bookForm textarea').fill('テスト用の原則');await p.locator('#bookForm .primary').click();await p.locator('[data-focus]').last().click();await go('today');assert((await body()).includes('テスト用の原則'));
  await go('book');await p.locator('[data-edit="rule"]').last().click();
  await p.locator('[name=pattern]').fill('架空の練習');await p.locator('[name=action]').fill('一つ頼む');await p.locator('[name=phrase]').fill('ここをお願いできる？');await p.locator('#bookForm .primary').click();
  await p.locator('#app details').last().locator('summary').click();await p.locator('[data-edit="rule"][data-index="8"]').click();await p.locator('[name=note]').fill('自分の希望を伝えた');await p.locator('#bookForm .primary').click();assert.equal((await own()).personal.rules[8].note,'自分の希望を伝えた');
  await p.locator('#app details').last().locator('summary').click();await p.locator('[data-edit="rule"][data-index="8"]').click();await p.locator('[data-del-edit]').click();assert.equal((await own()).personal.rules.length,8);
  await go('mood');await p.locator('[data-emotion]').first().click();await p.locator('#moodForm [name=f8]').fill('分担を相談する');await go('library');await go('mood');assert.equal(await p.locator('#moodForm [name=f8]').inputValue(),'分担を相談する');await p.locator('#moodForm .primary').click();assert.equal((await own()).personal.moods.length,1);
  await go('daily');await p.locator('#reflect select').first().selectOption('実践できた');await p.locator('#reflect .primary').click();
  await go('weekly');await p.locator('#reflect textarea').last().fill('意見を尋ねる');await p.locator('#reflect .primary').click();
  await go('cases');await p.locator('[data-case="12"]').click();await p.locator('[data-choice="1"]').click();assert((await body()).includes('相互協力'));await go('cases');await p.locator('[data-case="0"]').click();await p.locator('#caseAnswer').fill('期限と影響を伝える');await p.locator('#reveal').click();await p.locator('#caseNext').fill('事実を確認する');await p.locator('#saveCase').click();
  await go('review');const download=p.waitForEvent('download');await p.locator('#export').click();const backup=await fs.readFile(await (await download).path());assert.deepEqual(JSON.parse(backup),await own());
  await go('mood');await p.locator('[data-clear-moods]').click();assert.equal((await own()).personal.moods.length,0);
  await go('review');await p.locator('#import').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:backup});await p.waitForFunction(()=>S.personal?.moods?.length===1);assert.deepEqual(await own(),JSON.parse(backup));
  await p.locator('#import').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"schema":"unknown"}')});await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('復元できません'));assert.deepEqual(await own(),JSON.parse(backup));
  const stats=await p.evaluate(()=>{
   const ids=new Set(DATA.map(x=>x.id));if(ids.size!==DATA.length)throw Error('duplicate lessons');
   for(const x of DATA){if(!x.sceneIds.length||!x.related.length||[...x.related].some(id=>!E(id)))throw Error('links '+x.id);detail(x.id)}
   for(const c of [...QUICK,...SCENES]){if(c.methods.some(id=>!ids.has(id)))throw Error('bad methods');sceneId=c.id;sceneDetail()}
   for(let i=0;i<CASES.length;i++){caseIndex=i;if(CASES[i].card)simulationPage();else caseDetail()}
   return DATA.filter(x=>x.rel).length;
  });assert.equal(stats,72);
  for(const theme of ['light','dark']){
   await p.evaluate(t=>{S.theme=t;render()},theme);
   for(const view of ['today','library','scenes','mood','daily','weekly','book','tools','review','cases']){
    await go(view);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+view+' '+size.width);
   }
  }
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);await p.reload();await p.waitForSelector('#homeQ');await p.locator('#homeQ').fill('頼る');await p.locator('#homeRows button').first().click();assert(await p.locator('#quickPhrase').count());await go('review');await p.locator('[data-reset-all]').click();assert.equal((await own()).logs.length,0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS '+size.width+'×'+size.height+' — 149 lessons, 110 cards, 77 cases, legacy migration, CRUD, JSON roundtrip, offline reload');await context.close();
 }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
