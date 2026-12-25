import {getLlama,LlamaChatSession} from 'node-llama-cpp'
import fs from 'node:fs'
const gold=JSON.parse(fs.readFileSync('gold.json'))
const {infer,local}=new Function(fs.readFileSync('core.js','utf8')+';return {infer,local}')()
const rows=gold.map(([text])=>({text,channel:'评测'}))
fs.writeFileSync('baseline.json',JSON.stringify(rows.map(local),null,2))
const llama=await getLlama({gpu:false,build:'never'})
const model=await llama.loadModel({modelPath:'qwen.gguf'})
const grammar=await llama.getGrammarFor('json')
const ctx=await model.createContext({contextSize:4096,threads:4})
const seq=ctx.getSequence()
let step=0
const start=Date.now(),run=process.argv[2]||'raw'
async function ask(system,input){
 await seq.clearHistory()
 const chat=new LlamaChatSession({contextSequence:seq,systemPrompt:system})
 const output=await chat.prompt(JSON.stringify(input),{temperature:0,grammar,maxTokens:1600})
 fs.writeFileSync(run+(++step)+'.json',JSON.stringify({system,input,output},null,2))
 console.log(output.slice(0,130),Date.now()-start)
 chat.dispose({disposeSequence:false})
 return JSON.parse(output)
}
const system=JSON.parse(fs.readFileSync('raw1.json')).system
const items=[]
try{
for(const {text} of rows){
try{
let obj=await ask(system,{themes:[],rows:[{id:0,text}]})
items.push(obj.items?.[0]||obj)
}catch(e){console.log(e.message);items.push({})}
}
fs.writeFileSync('isolated.json',JSON.stringify({done:items,ms:Date.now()-start},null,2))
}finally{await ctx.dispose();await model.dispose();await llama.dispose()}

