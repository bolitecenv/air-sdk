// The same module runs in the publisher, HUB and the anonymous renderer.
export type Row = {
  value: string;
  package: string;
  refs: string[];
  lcsc?: string;
};
export type Board = {
  id: string;
  name: string;
  sheets: number;
  file: string;
  sha256: string;
  bom: Row[];
};
export type Manifest = { version: 2; boards: Board[] };
export type Pin = { repo: string; commit: string; digest: string };
export const viewer = 'https://eda.air-base-hub.com/review/';
const sha = /^[a-f0-9]{64}$/;
const id = /^[a-zA-Z0-9_-]{1,64}$/;
const text = (s: unknown) =>
  typeof s === 'string' && s.length <= 140 && !/[\x00-\x1f]/.test(s);
const unique = (values: string[]) => new Set(values).size === values.length;
function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid public design');
}
export function repository(repo: string) {
  check(
    typeof repo === 'string' &&
      /^[a-zA-Z0-9-]{1,39}\/[a-zA-Z0-9_.-]{1,100}$/.test(repo) &&
      !repo.endsWith('/.') &&
      !repo.endsWith('/..'),
  );
  return repo;
}
export function checkPin(p: Pin) {
  repository(p.repo);
  check(/^[a-f0-9]{40}$/.test(p.commit) && sha.test(p.digest));
  return p;
}
export function pinUrl(p: Pin) {
  checkPin(p);
  return (
    'https://github.com/' +
    p.repo +
    '/blob/' +
    p.commit +
    '/docs/air-base-hub/design.json#sha256=' +
    p.digest
  );
}
export function readPin(repo: string, url: string) {
  const m = url.match(
    /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([a-f0-9]{40})\/docs\/air-base-hub\/design\.json#sha256=([a-f0-9]{64})$/,
  );
  check(m && m[1].toLowerCase() === repo.toLowerCase());
  return checkPin({ repo, commit: m[2], digest: m[3] });
}
export function manifest(d: Manifest) {
  check(
    d?.version === 2 &&
      Array.isArray(d.boards) &&
      d.boards.length > 0 &&
      d.boards.length <= 16,
  );
  check(unique(d.boards.map((b) => b.id)));
  for (const b of d.boards) {
    check(
      text(b.id) &&
        id.test(b.id) &&
        text(b.name) &&
        !!b.name &&
        Number.isInteger(b.sheets) &&
        b.sheets >= 1 &&
        b.sheets <= 64,
    );
    check(
      text(b.file) &&
        /^[\w-]+(?:\.view)?\.json$/.test(b.file) &&
        b.file !== 'design.json' &&
        text(b.sha256) &&
        sha.test(b.sha256),
    );
    check(Array.isArray(b.bom) && b.bom.length <= 1500);
    for (const g of b.bom)
      check(
        text(g.value) &&
          text(g.package) &&
          (g.lcsc === undefined ||
            (text(g.lcsc) && /^C\d{1,12}$/.test(g.lcsc))) &&
          Array.isArray(g.refs) &&
          g.refs.length &&
          g.refs.every((r) => text(r) && !!r),
      );
    const refs = b.bom.flatMap((g) => g.refs);
    check(refs.length <= 3000 && unique(refs));
  }
  return d;
}
export function validateView(d: any, b: Board) {
  let left = 950000;
  function visit(v: any, depth = 0) {
    check(--left > 0 && depth < 32);
    if (typeof v === 'number') check(Number.isFinite(v) && Math.abs(v) <= 1e8);
    if (typeof v === 'string')
      check(
        v.length <= 16384 && !/^(?:javascript:|data:|blob:|file:)/i.test(v),
      );
    if (v && typeof v === 'object')
      for (const k of Object.keys(v)) {
        check(
          ![
            '__proto__',
            'prototype',
            'constructor',
            'dangerouslySetInnerHTML',
          ].includes(k),
        );
        visit(v[k], depth + 1);
      }
  }
  visit(d);
  check(
    d.version === 1 &&
      text(d.name) &&
      d.hierarchy.modules.length === b.sheets &&
      Object.keys(d.modules).length === b.sheets,
  );
  check(
    Object.prototype.hasOwnProperty.call(
      d.modules,
      d.hierarchy.top_module_id,
    ) &&
      Array.isArray(d.hierarchy.instances) &&
      d.hierarchy.instances.length <= 512,
  );
  const keys: string[] = d.hierarchy.modules.map((m: any) => m.id);
  check(unique(keys) && keys.includes(d.hierarchy.top_module_id));
  let budget = 512;
  function walk(key: string, stack: string[]) {
    check(
      --budget >= 0 &&
        keys.includes(key) &&
        !stack.includes(key) &&
        stack.length < 24,
    );
    for (const edge of d.hierarchy.instances)
      if (edge.parent_module_id === key) walk(edge.module_id, [...stack, key]);
  }
  walk(d.hierarchy.top_module_id, []);
  const refs: string[] = [];
  for (const { id: key } of d.hierarchy.modules) {
    const m = d.modules[key],
      s = d.sheets[key];
    check(
      text(key) &&
        m.id === key &&
        Array.isArray(m.components) &&
        Array.isArray(m.nets) &&
        Array.isArray(s.wires) &&
        s.wires.length <= 12000,
    );
    for (const c of m.components) {
      check(text(c.refdes) && !!c.refdes && text(c.id) && text(c.value));
      refs.push(c.refdes);
    }
  }
  check(
    refs.length <= 3000 &&
      unique(refs) &&
      b.bom.every((g) => g.refs.every((r) => refs.includes(r))),
  );
  for (const k of ['parts', 'traces', 'vias', 'zones'])
    check(Array.isArray(d.board[k]) && d.board[k].length <= 50000);
  check(
    d.board.parts.length <= 3000 &&
      d.board.parts.every((p: any) => refs.includes(p.refdes)),
  );
  check(
    Array.isArray(d.pads.pads) &&
      d.render &&
      d.connectivity &&
      d.symbols &&
      d.footprints,
  );
}
export async function digest(bytes: ArrayBuffer) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    (n) => n.toString(16).padStart(2, '0'),
  ).join('');
}
async function load(url: string, limit: number, signal?: AbortSignal) {
  const res = await fetch(url, {
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
      : AbortSignal.timeout(15000),
  });
  check(res.ok && res.body);
  const reader = res.body.getReader(),
    out = new Uint8Array(limit);
  let offset = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (offset + value.length > limit) {
      await reader.cancel();
      throw Error('Design exceeds limit');
    }
    out.set(value, offset);
    offset += value.length;
  }
  const bytes = out.slice(0, offset);
  return {
    data: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)),
    hash: await digest(bytes.buffer),
  };
}
function base(repo: string, commit: string) {
  check(/^[a-f0-9]{40}$/.test(commit));
  return (
    'https://raw.githubusercontent.com/' +
    repository(repo) +
    '/' +
    commit +
    '/docs/air-base-hub/'
  );
}
export async function resolve(repo: string, signal?: AbortSignal, pin?: Pin) {
  if (pin) check(checkPin(pin).repo === repo);
  const commit =
    pin?.commit ??
    (
      await load(
        'https://api.github.com/repos/' +
          repository(repo) +
          '/commits?per_page=1&path=docs%2Fair-base-hub%2Fdesign.json',
        524288,
        signal,
      )
    ).data[0].sha;
  const { data, hash } = await load(
    base(repo, commit) + 'design.json',
    524288,
    signal,
  );
  if (pin) check(hash === pin.digest);
  return { pin: { repo, commit, digest: hash }, boards: manifest(data).boards };
}
export async function boardData(pin: Pin, b: Board, signal?: AbortSignal) {
  checkPin(pin);
  manifest({ version: 2, boards: [b] });
  const { data, hash } = await load(
    base(pin.repo, pin.commit) + b.file,
    8388608,
    signal,
  );
  check(hash === b.sha256);
  validateView(data, b);
  return data;
}

// Optional companion files. The v2 viewer still reads board BOMs from design.json.
export function systemBom(boards: Board[]) {
  manifest({ version: 2, boards });
  const items = new Map<string, {value:string;package:string;quantity:number;boards:{id:string;refs:string[]}[]}>();
  for (const b of boards) for (const row of b.bom) {
    const key = JSON.stringify([row.value,row.package,row.lcsc || '']);
    const item = items.get(key) ?? {value:row.value,package:row.package,quantity:0,boards:[] as {id:string;refs:string[]}[]};
    item.quantity += row.refs.length;
    item.boards.push({id:b.id,refs:[...row.refs]});
    items.set(key,item);
  }
  return {version:1,items:[...items.values()]};
}
export function productBom(parts: {mpn:string;qty:number;unit?:string}[]) {
  return {version:1,items:parts.map(p=>{
    check(text(p.mpn) && !!p.mpn.trim() && Number.isFinite(p.qty) && p.qty>0 && (!p.unit || text(p.unit)));
    return {name:p.mpn,quantity:p.qty,unit:p.unit || 'pcs'};
  })};
}

// Virtual Platform public previews use inert test vectors, never firmware or scripts.
export async function previewModel(pin: Pin, kind:'device'|'simulation'){
  checkPin(pin)
  check(kind==='device'||kind==='simulation')
  const {data,hash}=await load(base(pin.repo,pin.commit)+kind+'.json',262144)
  check(hash===pin.digest)
  if(kind==='simulation' && data?.format==='air-vp-board/1')return runBoard(data)
  return runModel(data)
}
export function runModel(d:any){
  check(typeof d?.name==='string' && /^[\w-]{1,80}$/.test(d.name) && typeof d.source==='string' && d.source.length>=8 && typeof d.limitations==='string' && d.limitations.length>=5)
  const int=(x:number,max:number)=>Number.isInteger(x)&&x>=0&&x<=max
  check(int(d.address,127)&&Array.isArray(d.tests)&&d.tests.length>0&&d.tests.length<=256)
  check(d.registers && Object.keys(d.registers).length<=256)
  return d.tests.map((test:number[])=>{
    check(Array.isArray(test)&&test.length===3)
    const [reg,input,want]=test, r=d.registers[reg]
    check(int(reg,255)&&Number.isFinite(input)&&int(want,65535)&&r&&Number.isFinite(r.scale)&&r.scale>0&&r.scale<=1e6&&int(r.shift,15))
    const value=Object.hasOwn(r,'fixed')?r.fixed:input
    check(Number.isFinite(value))
    const x=value*r.scale, floor=Math.floor(x)
    // Python round uses ties to even.
    const n=(x-floor===0.5 ? floor+Math.abs(floor%2):Math.round(x))*2**r.shift
    check(n>=-32768&&n<=65535&&(n&65535)===want)
    return {reg,input,output:want}
  })
}

// Transaction-level preview of the AIR Virtual Platform Engine, no firmware.
export function runBoard(data:any){
  const {board,scenario:s,steps,models}=data
  check(data.format==='air-vp-board/1'&&board.version===1&&Object.keys(board.parts).length<=128)
  check(Array.isArray(steps)&&steps.length>0&&steps.length<=512&&Array.isArray(s.events)&&s.events.length<=512)
  check(Object.keys(models).length<=32&&Object.keys(s.devices).length<=128)
  const own=(obj:any,key:string)=>{check(Object.hasOwn(obj,key));return obj[key]}
  const part=(ref:string)=>own(board.parts,ref)
  const pins=(ref:string)=>Object.values<any>(part(ref).pins)
  const net=(ref:string,name:string)=>{
    const found=pins(ref).filter(p=>p.name===name)
    check(found.length===1&&typeof found[0].net==='string'&&found[0].net.length>0)
    return found[0].net
  }
  const rails=new Map<string,number>(Object.entries(s.rails))
  const powered=(ref:string)=>{
    for(const p of pins(ref)){
      if(p.name==='GND')check(rails.get(p.net)===0)
      if(p.name==='VDD')check((rails.get(p.net)??0)>0)
    }
  }
  for(const m of Object.values(models))runModel(m)
  const devices=Object.keys(s.devices).map(ref=>{
    const d=s.devices[ref]
    check(Array.isArray(d.pins)&&d.pins.length===own({button:1,led:1,echo:2,rgb565:3,i2c:2},d.kind))
    const nets=d.pins.map((p:string)=>net(ref,p))
    check(new Set(nets).size===nets.length)
    return {ref,nets,kind:d.kind,model:d.kind==='i2c'?own(models,d.model):null}
  })
  const events=[...s.events].sort((a,b)=>a.us-b.us)
  const values=new Map<string,number>()
  let us=0,next=0
  for(const e of events)check(Number.isSafeInteger(e.us)&&e.us>=0)
  function advance(){
    while(next<events.length&&events[next].us<=us){
      for(const [k,v] of Object.entries<number>(events[next++].inputs)){
        check(Number.isFinite(v))
        if(rails.has(k))rails.set(k,v)
        else{
          check(own(s.devices,k).kind!=='button'||v===0||v===1)
          values.set(k,v)
        }
      }
    }
  }
  advance()
  return steps.map(({op,args,expected}:any)=>{
    check(Array.isArray(args)&&args.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9)&&Number.isSafeInteger(expected))
    powered(s.mcu)
    let ref='',output=0
    if(op==='wait'){check(args.length===1);us+=args[0];advance()}
    else{
      const [kind,count,total]=own({read:['button',1,1],write:['led',1,2],uart:['echo',2,3],spi:['rgb565',3,4],i2c:['i2c',2,4]},op)
      check(args.length===total)
      const wires=args.slice(0,count).map((n:number)=>net(s.mcu,'GPIO'+n))
      const hits=devices.filter(d=>d.kind===kind&&wires.every((w:string,i:number)=>w===d.nets[i])&&(op!=='i2c'||d.model.address===args[2]))
      check(hits.length===1)
      ref=hits[0].ref;powered(ref)
      const v=args.at(-1)
      if(op==='read'){check(values.has(ref));output=values.get(ref)?0:1}
      if(op==='uart')output=v
      if(op==='spi'||op==='write'){check(v<=(op==='spi'?65535:1));values.set(ref,v)}
      if(op==='i2c'){
        const model=hits[0].model
        const reg=own(model.registers,String(v))
        check(Object.hasOwn(reg,'fixed')||values.has(ref))
        output=runModel({...model,tests:[[v,values.get(ref)??0,expected]]})[0].output
      }
    }
    check(output===expected)
    return {us,op,ref,output,value:values.get(ref)}
  })
}
