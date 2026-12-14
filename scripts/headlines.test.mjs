import test from 'node:test';
import assert from 'node:assert/strict';
import {readHeadlines} from './fetch-data.mjs';

const base = {registeredWorkers:8,activeWorkers7d:4,activeAgents7d:3,openTasks:0};
test('discard skewed pair, preserve chain-specific counters', async () => {
  let calls=0;
  const delays=[];
  const rows=await readHeadlines(path=>{
    calls++;
    return {...base,openTasks:calls===1?1:0,paidWorkers:path.endsWith('4217')?2:5,activeWallets:calls};
  },ms=>delays.push(ms),()=>{});
  assert.deepEqual(delays,[3000]);
  assert.equal(calls,4);
  assert.equal(rows[4217].activeWallets,3);
  assert.equal(rows[8453].activeWallets,4);
  assert.equal(rows[8453].paidWorkers,5);
});
for (const key of Object.keys(base)) {
  test('reject persistent mismatch on '+key,async()=>{
    let calls=0;
    await assert.rejects(readHeadlines(()=>({...base,[key]:calls++%2}),()=>{},()=>{}),new RegExp(key));
    assert.equal(calls,6);
  });
}
test('missing fields on both chains cannot pass',async()=>{
  await assert.rejects(readHeadlines(()=>({}),()=>{},()=>{}),/openTasks/);
});
