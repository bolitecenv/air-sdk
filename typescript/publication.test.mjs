import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  manifest,
  pinUrl,
  readPin,
  boardData,
  resolve,
  validateView,
} from './publication.ts';
const b = {
  id: 'main',
  name: 'Main',
  sheets: 1,
  file: 'main.view.json',
  sha256: 'a'.repeat(64),
  bom: [{ value: 'Probe', package: 'Test', refs: ['U6'] }],
};
const p = {
  repo: 'demo/fixture',
  commit: 'a'.repeat(40),
  digest: 'b'.repeat(64),
};
test('references scoped to one board', () => {
  const d = (boards) => manifest({ version: 2, boards });
  d([b, { ...b, id: 'io' }]);
  for (const list of [
    [b, b],
    [{ ...b, bom: b.bom.concat(b.bom) }],
    [{ ...b, file: '../x.json' }],
    [{ ...b, file: 'https://example.org/x.json' }],
    [{ ...b, sheets: 0 }],
  ])
    assert.throws(() => d(list));
});
test('foreign pin rejected before network', async () => {
  assert.deepEqual(readPin(p.repo, pinUrl(p)), p);
  assert.throws(() => readPin('fork/fixture', pinUrl(p)));
  await assert.rejects(resolve('demo/..'));
  await assert.rejects(resolve('fork/fixture', undefined, p));
});
test('reject changed files, oversized downloads and cyclic hierarchy', async (t) => {
  const f = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  await assert.rejects(boardData(p, b));
  f.mock.mockImplementation(async () => new Response(new Uint8Array(524289)));
  await assert.rejects(resolve(p.repo, undefined, p), /exceeds/);
  assert.throws(() =>
    validateView(
      {
        version: 1,
        name: 'Demo',
        modules: { root: {} },
        hierarchy: {
          top_module_id: 'root',
          modules: [{ id: 'root' }],
          instances: [{ parent_module_id: 'root', module_id: 'root' }],
        },
      },
      b,
    ),
  );
});
import {systemBom,productBom} from './publication.ts';
test('BOM groups by part across boards without copying purchasing data',()=>{
 const x={...b,bom:[{refs:['R1'],value:'10k',package:'0603',supplier:'private'}]};
 const out=systemBom([x,{...x,id:'io'}]);
 assert.equal(out.items[0].quantity,2);
 assert.equal(out.items[0].boards[1].id,'io');
 assert.ok(!JSON.stringify(out).includes('private'));
 assert.deepEqual(productBom([{mpn:'M3',qty:3,price:420}]).items,[{name:'M3',quantity:3,unit:'pcs'}]);
});

test('VP vectors: signed values, ties, invalid results and overflows',async()=>{
 const {runModel}=await import('./publication.ts')
 const model={name:'demo',source:'synthetic',limitations:'test only',address:72,registers:{0:{scale:2,shift:1}},tests:[[0,-1,65532],[0,1.25,4]]}
 assert.equal(runModel(model).length,2)
 for(const row of [[0,1,5],[0,16384,0],[1,1,4]]) assert.throws(()=>runModel({...model,tests:[row]}))
})

test('board-level transactions resolve by pin and advance only on wait',async()=>{
 const {runBoard}=await import('./publication.ts')
 const pins=(name)=>({pins:{1:{name,net:'signal'}}})
 const board={version:1,parts:{U1:pins('GPIO4'),SW:pins('OUT')}}
 const scenario={mcu:'U1',rails:{},devices:{SW:{kind:'button',pins:['OUT']}},events:[{us:0,inputs:{SW:0}},{us:20,inputs:{SW:1}}]}
 const v={format:'air-vp-board/1',board,models:{},scenario,steps:[{op:'read',args:[4],expected:1},{op:'wait',args:[20],expected:0},{op:'read',args:[4],expected:0}]}
 assert.deepEqual(runBoard(v).map(x=>x.output),[1,0,0])
 assert.throws(()=>runBoard({...v,steps:[{op:'exec',args:[],expected:0}]}))
 board.parts.SW.pins[1].net='other'
 assert.throws(()=>runBoard(v))
})
