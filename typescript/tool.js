// No network access. Used by the HUB tool submission service.
export const categories=['circuit','power','pcb','embedded','mechanical','conversion','software','other']
export const kinds=['web','download','cli','mcp']
export function repository(value){
 const match=typeof value==='string'&&/^https:\/\/github\.com\/([a-zA-Z0-9][a-zA-Z0-9-]{0,38})\/([a-zA-Z0-9_.-]{1,100})$/.exec(value)
 if(!match||/^\.{1,2}$/.test(match[2]))throw Error('repository')
 return match[1]+'/'+match[2]
}
export function validateTool(tool){
 const require=(ok,name)=>{if(!ok)throw Error(name)}
 const string=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim()&&!/[\x00-\x08\x0b-\x1f]/.test(s)
 require([1,2].includes(tool?.schemaVersion),'schemaVersion')
 if(tool.schemaVersion===2){
  const a=tool.ai
  require(a?.runtime==='javascript'&&a.export==='calculate'&&a.entrypoint==='calculate.mjs'&&typeof a.sha256==='string'&&/^[a-f0-9]{64}$/.test(a.sha256),'entrypoint')
  require(Object.keys(a).length===7&&tool.privacy?.externalTransmission===false,'offline')
  const dict=x=>x&&typeof x==='object'&&!Array.isArray(x)
  for(const map of [a.inputs,a.outputs])require(dict(map)&&Object.keys(map).length>0&&Object.keys(map).length<=20&&Object.entries(map).every(([k,v])=>/^[a-zA-Z][a-zA-Z0-9_]{0,31}$/.test(k)&&string(v,40)),'units')
  const matches=(map,x)=>dict(x)&&Object.keys(x).length===Object.keys(map).length&&Object.keys(map).every(k=>Number.isFinite(x[k]))
  require(Array.isArray(a.examples)&&a.examples.length>0&&a.examples.length<=5&&a.examples.every(e=>e&&Object.keys(e).length===2&&matches(a.inputs,e.input)&&matches(a.outputs,e.output)),'examples')
 }else require(!Object.hasOwn(tool,'ai'),'ai')
 require(string(tool.name,90),'name')
 require(kinds.includes(tool.type),'type')
 require(categories.includes(tool.category),'category')
 require(string(tool.license,90),'license')
 if(tool.type==='web'||tool.url){
  require(string(tool.url,1024)&&/^https:\/\/[a-zA-Z0-9.-]+(?:\/[^\s\\]*)?$/.test(tool.url),'url')
  const host=new URL(tool.url).hostname
  require(/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)&&!/(^|\.)(local|localhost|internal|home|lan)$/.test(host),'url')
 }
 for(const [name,n] of [['description',400],['details',8000]]){
  const obj=tool[name]
  if(name==='details'&&!obj)continue
  require(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([l,s])=>['ja','en','zh-Hans'].includes(l)&&string(s,n)),name)
  if(name==='description')require(Object.keys(obj).length>0,name)
 }
 for(const k of ['devices','components','tags'])if(tool[k]!==undefined)
  require(Array.isArray(tool[k])&&tool[k].length<=20&&tool[k].every(x=>string(x,64)),k)
 if(tool.thumbnail)require(string(tool.thumbnail,180)&&/^[\w-]+(?:\/[\w-]+)*\.(png|jpe?g|webp)$/i.test(tool.thumbnail),'thumbnail')
 require(typeof tool.privacy?.externalTransmission==='boolean'&&['browser','local','server'].includes(tool.privacy.execution),'privacy')
 require(Object.keys(tool).every(x=>['schemaVersion','name','type','category','license','url','description','details','thumbnail','devices','components','tags','privacy','ai'].includes(x))&&Object.keys(tool.privacy).every(k=>['execution','externalTransmission'].includes(k)),'unknown')
 return tool
}
