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

const rows=[{text:'会员费被扣了两次'},{text:'请问怎么续费'},{text:'很快但无法登录'},{text:'没有重复扣费'}]
assert.equal(local(rows[0]).level,4)
assert.equal(local(rows[3]).level,0)
assert.equal(local(rows[2]).mood,'混合')
const model={id:0,mood:'负向',tags:['测试'],level:1}
const ask=async(s,d)=>d.rows?{items:d.rows.map(({id})=>({...model,id}))}:{evidenceId:0,pain:'问题',need:'核查'}
const r=await infer(rows,ask,()=>{})
assert.equal(r.done[0].level,4)
assert.equal(r.done[1].mood,'中性')
assert.equal(r.insights.get('计费与退款').quote,rows[0].text)
let invalid=await infer(rows,async(s,d)=>d.rows?{items:[model,model]}:{evidenceId:300,pain:'虚构',need:'虚构'},()=>{})
assert(invalid.done.every(x=>x.source==='规则回退'))
assert.equal(invalid.insights.size,0)
let singleton=await infer(rows.slice(0,1),async(s,d)=>d.rows?model:{evidenceId:0,pain:'具体痛点',need:'需求假设与验证方法'},()=>{})
assert.equal(singleton.done[0].source,'混合分析')
assert.equal(singleton.insights.size,0)
console.log('hybrid checks passed')
}
test()
