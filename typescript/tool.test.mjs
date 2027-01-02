import {validateTool,repository} from './tool.js'
import assert from 'node:assert/strict'
import test from 'node:test'
const demo={schemaVersion:1,name:'Example',category:'circuit',license:'MIT',type:'web',url:'https://owner.github.io/example/',description:{ja:'例'},privacy:{execution:'browser',externalTransmission:false}}
test('tool manifest',()=>{
 assert.equal(validateTool(demo),demo)
 assert.equal(repository('https://github.com/owner/example'),'owner/example')
 for(const invalid of ['http://github.com/owner/r','https://github.com/owner/..','https://github.com.evil/owner/example','https://github.com/owner/repo?x'])assert.throws(()=>repository(invalid))
 for(const patch of [{license:''},{schemaVersion:2},{thumbnail:'../secret.png'},{description:{}},{url:'https://127.0.0.1/'},{url:'javascript:go()'},{url:'https://a@b.com'},{privacy:{}},{secret:true}])assert.throws(()=>validateTool({...demo,...patch}))
})
test('offline calculator v2',()=>{
 const ai={runtime:'javascript',entrypoint:'calculate.mjs',export:'calculate',sha256:'a'.repeat(64),inputs:{x:'V'},outputs:{y:'V'},examples:[{input:{x:1},output:{y:2}}]}
 validateTool({...demo,schemaVersion:2,ai})
 for(const patch of [{sha256:'bad'},{entrypoint:'../run'},{examples:[]},{inputs:{z:'V'}},{script:'bad'}])
  assert.throws(()=>validateTool({...demo,schemaVersion:2,ai:{...ai,...patch}}))
})
