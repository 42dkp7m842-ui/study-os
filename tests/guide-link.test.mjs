import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {syncDecision} from '../personal-cloud-sync.mjs';

const window={};
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
runInNewContext(source('guide-model.js'),{window,URL});
const M=window.DailyGuideModel;
const today='2026-12-26',monday=M.week(today);
const guide=()=>({...M.blank(),since:monday});
const context=(state,logs=[])=>M.create({state,today,study:{logs}});

test('Weekly total counts a manual minimum and study logs once',()=>{
 const g=guide();
 g.days[today]={marks:{},result:'mini',mode:'minimum'};
 const logs=[{date:today,minutes:5},{date:today,minutes:20}];
 const s=context(g,logs).summarize(monday);
 assert.equal(s.complete,1);
 assert.equal(s.total,6);
 assert.equal(s.mini,0);
 assert.equal(s.minutes,25);
 assert.equal(context(g).summarize(monday).minutes,0);
 assert.equal(context(g).context(today).result,'mini');
});

test('Device-only data never appears in a shared snapshot',()=>{
 const g=guide(),url='https://device.example/user/';
 g.custom=[{name:'local only',url}];
 g.days[today]={marks:{},timer:{end:0,left:1000}};
 assert.equal(M.forCloud(g),null);
 g.days[today].note='next';
 g.plans[monday]={...M.defaultPlan(),kind:'custom',title:'Read',mini:'One page',url};
 g.reviews[monday]={step:'review on Monday',saved:today};
 const shared=M.forCloud(g);
 assert.equal(shared.plans[monday].url,'');
 assert.equal(shared.days[today].timer,undefined);
 assert.equal(shared.days[today].note,'next');
 assert.equal(shared.reviews[monday].step,'review on Monday');
 assert.ok(!JSON.stringify(shared).includes(url));
 const returned=M.fromCloud(shared,g);
 assert.equal(returned.custom[0].url,url);
 assert.equal(returned.plans[monday].url,url);
 assert.deepEqual(M.forCloud(returned),shared);
});

test('Legacy achievements migrate and invalid guide payloads are rejected',()=>{
 const g=M.normalize({version:1,days:{[today]:{marks:{focus:true},mode:'minimum'}},custom:[]});
 assert.equal(g.days[today].result,'mini');
 assert.throws(()=>M.validateCloud({...guide(),days:{bad:{marks:{}}}}));
 assert.throws(()=>M.validateCloud({...g,custom:[{name:'untrusted',url:'https://example.org/'}]}));
});

test('Unsynced changes on two devices do not trigger automatic replacement',()=>{
 const base={revision:'v1',hash:'old'},remote={revision:'v2',hash:'second'};
 assert.equal(syncDecision('first',remote,base,false),'conflict');
 assert.equal(syncDecision('old',remote,base,false),'pull');
});

test('Both apps load the same model and cache their versioned guide scripts',()=>{
 for(const file of ['index.html','daily-guide.html']){
  const html=source(file);
  assert.ok(html.includes('./guide-model.js?v='));
  for(const [,url] of html.matchAll(/src="(\.\/guide[^"]*\.js\?v=\d+)"/g))
   assert.ok(source('sw.js').includes("'"+url+"'"),url);
 }
});
