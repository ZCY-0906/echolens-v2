const fs=require('fs'),gold=require('./gold.json')
function score(pred){
 let mood=0,tp=0,fp=0,fn=0,hit=0,miss=0,alarm=0
 for(let i=0;i<gold.length;i++){
 let p=pred[i],g=gold[i]
 mood+=Number(g[2]===p.mood)
 if(g[3])p.level===4?hit++:miss++
 else if(p.level===4)alarm++
 for(let j=0;j<i;j++){
 let truth=g[1].split('+').some(t=>gold[j][1].split('+').includes(t))
 let same=p.tags.some(t=>pred[j].tags.includes(t))
 if(truth)same?tp++:fn++
 else if(same)fp++
 }}
 return {mood,tp,fp,fn,F1:2*tp/(2*tp+fp+fn),hit,miss,alarm}
}
console.log(score(require('./baseline.json')))
for(let name of process.argv.slice(2)){
 const d=require('./'+name)
 const p=d.done||JSON.parse(d.output).items
 console.log(name,score(p),p.map(x=>x.tags.join('/')+x.mood+x.level))
}

