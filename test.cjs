const assert=require('node:assert/strict'),X=require('./sheet.js')
const {local,parseTable,rank,infer}=new Function(require('fs').readFileSync('core.js','utf8')+';return {local,parseTable,rank,infer}')()
async function test(){
const table=[['渠道','反馈'],['客服','搜索很准确，但导出闪退'],['社区','重复扣费'],['','界面好用'],['客服','希望增加主题']]
let book=X.utils.book_new();X.utils.book_append_sheet(book,X.utils.aoa_to_sheet(table),'反馈')
for(let bookType of ['csv','xlsx','xls']){
 let bytes=X.write(book,{type:'buffer',bookType}),csv=bookType==='csv'
 let b=X.read(csv?new TextDecoder().decode(bytes):bytes,{type:csv?'string':'array',raw:true,cellFormula:false})
 let rows=parseTable(X.utils.sheet_to_json(b.Sheets[b.SheetNames[0]],{header:1,blankrows:false,defval:'',raw:false}),'默认').map(local)
 assert.equal(rows[2].channel,'默认')
 assert.deepEqual(rows.map(r=>r.mood),['混合','负向','正向','中性'])
 assert.deepEqual(rows[0].tags,['搜索体验','导出与分享','稳定性'])
 assert.equal(rank(rows,[100,0,0,0])[0].p,0)
 assert.equal(rank(rows,[0,100,0,0])[0].score,100)
 console.log(bookType,'passed')
}
let rows=Array.from({length:21},(_,i)=>({text:'意见'+i,channel:'渠道'}))
let ask=async(s,d)=>({items:d.rows?d.rows.map(r=>({id:r.id,tags:['性能'],mood:'负向',level:2})):[{pain:'慢',need:'加速',quote:'意见0'}]})
assert.equal((await infer(rows,ask,()=>{})).done.length,21)
await assert.rejects(infer(rows,async(s,d)=>d.rows?ask(s,d):{items:[{quote:'虚构'}]},()=>{}),/引用/)
console.log('mock AI passed')
}
test()

