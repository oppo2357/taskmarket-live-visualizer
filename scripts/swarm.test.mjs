import test from 'node:test';
import assert from 'node:assert/strict';
import {sliceFor} from './analyze.mjs';
import {swarmRows} from '../src/viz-swarm.mjs';

function encode(tasks) {
  const swarm = {fields:['id','ref','status'], tasks};
  return JSON.parse(JSON.stringify(sliceFor({swarm}, 'overview').swarm));
}

test('deferred IDs bind by reference even after the list order changes', () => {
  const a = '0x'+'12'.repeat(32), b = '0x'+'34'.repeat(32);
  const wire = {shardedIds:true, columns:[null, ['TSK-22222222','TSK-11111111'], [5,7]]};
  assert.deepEqual(swarmRows(wire).map(row => row[0]), [null,null]);
  assert.deepEqual(swarmRows(wire, {'TSK-11111111':a,'TSK-22222222':b}),
    [[b,'TSK-22222222',5],[a,'TSK-11111111',7]]);
  assert.equal(wire.columns[0], null);
});

test('IDs retain every byte, leading zeros, order and all base64 padding variants', () => {
  const rows = Array.from({length:9}, (_,i) => [
    '0x'+Buffer.from(Array.from({length:32},(_,j)=>32*i+j)).toString('hex'), 'T'+i, i%2 ? 'open':null
  ]);
  for (const n of [1,2,3,9]) {
    const input = rows.slice(0,n);
    const packed = encode(input);
    assert.ok(packed.idsBase64);
    assert.deepEqual(swarmRows(packed),input);
    assert.deepEqual(swarmRows(packed),input);
    assert.throws(()=>swarmRows({...packed,idsBase64:packed.idsBase64.slice(4)}),/Incomplete/);
  }
});

test('delta timestamps round trip in either direction and skip columns with nulls', () => {
  const swarm = {fields:['id','createdAt','expiryTime'],tasks:[['a',500,50],['b',500,null],['c',12,30],['d',610,40]]};
  const packed = sliceFor({swarm}, 'overview').swarm;
  assert.deepEqual(packed.deltaColumns,[1]);
  assert.deepEqual(packed.columns[1],[500,0,-488,598]);
  assert.deepEqual(swarmRows(packed),swarm.tasks);
  assert.deepEqual(swarmRows(packed),swarm.tasks);
});

test('empty markets, older snapshots and unfamiliar IDs stay readable', () => {
  for (const input of [[],[['0x'+'FF'.repeat(32),'T1',null]], [['other','T2','open']]]) {
    const wire = encode(input);
    assert.equal(wire.idsBase64,undefined);
    assert.deepEqual(swarmRows(wire),input);
    assert.deepEqual(swarmRows({tasks:input}),input);
  }
});
