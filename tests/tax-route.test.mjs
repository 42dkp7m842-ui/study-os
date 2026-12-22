import {test} from 'node:test';
import assert from 'node:assert/strict';
import {empty,valid} from '../career-os/model.js';
import {migrateTaxRoute} from '../career-os/tax-route.js';

test('do not initialize a new sync client or rewrite unrelated data',()=>{
  const blank=empty();
  assert.equal(migrateTaxRoute(blank),false);
  assert.deepEqual(blank,empty());
  blank.road.push({id:"custom",title:"CFO研修"});
  assert.equal(migrateTaxRoute(blank),false);
});
for (const legacy of [true,false]) test('migration is idempotent and preserves records, variant '+legacy,()=>{
  const s=empty();
  const check=legacy?"road11":"career-check";
  s.phases.push({id:legacy?"p2":"professional",title:"PROFESSIONAL",start:2030,end:2031},
    {id:legacy?"p4":"specialization",title:"SPECIALIZATION",start:2033,end:2036});
  s.decision.push({id:legacy?"decision4":"decision-cfo",title:"CFOコンサル",reason:"2030年8月以降の第一候補"});
  s.road.push({id:check,title:"転職の検討",plan:"2030-08-01",status:"進行中"},
    {id:"expert",title:"財務・CFO領域の高度専門性獲得",actual:"2031-01-01",status:"達成"});
  s.income.push({id:"pay",year:2031,title:"給与",gross:100});
  s.market.push({id:"job",title:"調査済みの求人",url:"https://example.org/"});
  s.review.push({id:"q",title:"2030-Q1",r4:"旧案"});
  const original=structuredClone(valid(s));
  assert.equal(migrateTaxRoute(s),true);
  valid(s);
  for(const k of ["review","income","qual","funds","pay","weights"])assert.deepEqual(s[k],original[k]);
  assert.deepEqual(s.market.at(-1),original.market[0]);
  assert.deepEqual(s.road[1],original.road[1]);
  assert.equal(s.road[0].status,"進行中");
  assert.match(s.road[0].title,/税理士法人/);
  assert.equal(s.road.find(x=>x.id==="tax-external").plan,"2034-12-31");
  assert.match(s.decision[0].title,/異動/);
  assert.ok(!s.decision.at(-1).reason.includes("第一候補"));
  const migrated=structuredClone(s);
  assert.equal(migrateTaxRoute(s),false);
  assert.deepEqual(s,migrated);
});
