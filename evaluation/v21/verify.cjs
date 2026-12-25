const fs=require('fs')
for(let run of process.argv.slice(2)){
 const gold=require(run==='final'?'./gold.json':'./fresh.json')
 const {done,insights,ms}=JSON.parse(fs.readFileSync(run+'-result.json'))
 let correct=0,tp=0,fp=0,fn=0,fallback=0
 done.forEach((r,i)=>{
 const g=gold[i]
 if(r.text!==g[0])throw Error('row mismatch')
 correct+=+(r.mood===g.at(-2));fallback+=+(r.source==='规则回退')
 if(r.level===4)g.at(-1)?tp++:fp++;else if(g.at(-1))fn++
 })
 console.log(run,{correct,tp,fp,fn,fallback,ms},insights.map(a=>a[0]))
}
