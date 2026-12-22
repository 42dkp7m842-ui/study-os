import assert from 'node:assert/strict';
import { empty, valid, shift, recalc, business, payroll, score } from '../career-os/model.js';

assert.equal(shift('2024-01-31', 1), '2024-02-29');
const rows = [
  {id:'root',plan:'2024-01-31'},
  {id:'second',parent:'root',months:1},
  {id:'third',parent:'second',months:4},
  {id:'fixed',parent:'root',plan:'2025-03-01',fixed:'固定'}
];
recalc(rows);
assert.equal(rows[2].plan,'2024-06-29');
rows[1].actual='2024-03-05';
recalc(rows);
assert.equal(rows[2].plan,'2024-07-05');
assert.equal(rows[3].plan,'2025-03-01');
rows[0].parent='third';
assert.throws(()=>recalc(rows));
assert.equal(payroll({start:3,end:5,base:20,ot:2,extra:1,bonus:20,share:50}),79);
assert.equal(payroll({}),null);
const model=business({tax:10,taxFee:1,cfo:1,cfoFee:5,deals:2,fee:10,variable:20,fixed:40,staff:0,capacity:10,taxH:2,cfoH:3,dealH:6});
assert.deepEqual(model,{sales:200,monthly:200/12,cost:80,profit:120,be:50,load:24,cap:10});
const weights=[60,40,0,0,0,0,0];
assert.equal(score({s0:'4',e0:'確認済',s1:'2',e1:'検証済'},weights),3.2);
assert.equal(score({s0:'4',e0:'確認済'},weights),null);
const old={...empty(),version:1};
delete old.funds;
assert.deepEqual(valid(old),{...empty(),tcpJuly2027Migrated:true,hybridMarch2027Migrated:true});
assert.throws(()=>valid({...empty(),version:999}));
assert.throws(()=>valid({...empty(),phases:[{id:'x',title:'A'},{id:'x',title:'B'}]}));
console.log('PASS: Career OS plans, compensation, capacity, weights, migration and validation');
