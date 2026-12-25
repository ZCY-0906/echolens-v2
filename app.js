const $=id=>document.getElementById(id)
function el(parent,type,text='',cls=''){let e=document.createElement(type);e.textContent=text;e.className=cls;parent.append(e);return e}
const labels=['反馈占比','平均严重度','负向及混合占比','渠道覆盖率'],weights=[30,30,25,15]
labels.forEach((l,i)=>{
 let label=el($('weights'),'label'),t=el(label,'span',l+' · '+weights[i]),s=el(label,'input')
 s.type='range';s.value=weights[i];s.oninput=()=>{if(+s.value===0&&weights.every((v,j)=>j===i||!v))s.value=1;weights[i]=+s.value;t.textContent=l+' · '+s.value;render()}
})
let rows=[],sample=true,result=null,report='',version=0
function selected(){return rows.filter(r=>!$('channel').value||r.channel===$('channel').value)}
function reset(){version++;result=null;$('status').textContent='';render()}
function update(){
 let menu=$('channel'),manage=$('manage');menu.replaceChildren(new Option('全部渠道',''));manage.replaceChildren()
 for(let c of new Set(rows.map(r=>r.channel))){
 let n=rows.filter(r=>r.channel===c).length
 menu.add(new Option(c+' · '+n,c))
 el(manage,'button','移除 '+c+' ('+n+')').onclick=()=>{if(confirm('移除该渠道全部反馈？')){rows=rows.filter(r=>r.channel!==c);update()}}
 }
 reset()
}
$('channel').onchange=reset
$('demo').onclick=()=>{
 if(rows.length&&!sample&&!confirm('替换当前全部数据？'))return
 sample=true;rows=['打开后一直转圈，搜索也很慢','登录很方便，但导出时闪退','搜索结果很准确','希望增加深色主题','支付后未到账','打开要等半天','改写改变原意，回答与问题无关','同步后笔记丢失','搜索找不到昨天的笔记','导出 PDF 很方便','加载很快','希望支持批量分享','重复扣费，无法退款','界面很好用','生成回答会编造数据'].map((text,i)=>({text,channel:['应用商店','客服工单','社群'][i%3]}));update()
}
$('add').onclick=async()=>{
 let source=$('source').value.trim(),batch=$('raw').value.split(/\r?\n/).map(text=>({text:text.trim(),channel:source||'手动输入'})).filter(r=>r.text)
 $('add').disabled=true
 try{
 for(let file of $('files').files){
 let buf=await file.arrayBuffer(),csv=/\.csv$/i.test(file.name)
 let book=XLSX.read(csv?new TextDecoder().decode(buf):buf,{type:csv?'string':'array',raw:true,cellFormula:false})
 for(let name of book.SheetNames){
 let table=XLSX.utils.sheet_to_json(book.Sheets[name],{header:1,blankrows:false,defval:'',raw:false})
 batch=batch.concat(parseTable(table,source||file.name))
 }}
 if(!batch.length)throw Error('请选择文件或粘贴反馈')
 rows=sample?batch:rows.concat(batch);sample=false;$('raw').value=$('files').value='';update();$('status').textContent='已加入 '+batch.length+' 条，保留重复反馈。'
 }catch(e){$('status').textContent='导入失败 · '+e.message}finally{$('add').disabled=false}
}
function render(){
 let current=result?.done||selected().map(local),groups=rank(current,weights),stats=$('stats'),cards=$('cards')
 $('mode').textContent=(sample?'虚构样例':'已导入数据')+' / '+(result?'AI + 规则 · '+result.model:'离线规则 · 切换渠道后需重新运行 AI')
 stats.replaceChildren();cards.replaceChildren()
 if(result)el(stats,'p','模型格式异常转规则 '+current.filter(r=>r.source==='规则回退').length+' 条 · AI 洞察 '+result.insights.size+' / '+groups.length+' 个主题')
 let grid=el(stats,'div','','row'),bar=el(stats,'div');bar.id='bar'
 let counts=[current.length,...sentiments.map(m=>current.filter(r=>r.mood===m).length)]
 report=[$('mode').textContent,$('channel').value||'全部渠道',labels.map((l,i)=>l+' '+weights[i]).join(' / ')]
 counts.forEach((n,i)=>{
 let name=['反馈总数',...sentiments][i],d=el(grid,'div'),color=['','#59d9b5','#ff9882','#b9c7da','#c6a2ff'][i]
 el(d,'small',name);el(d,'b',n).style.color=color;report.push(name+' '+n)
 if(i)el(bar,'span').style.cssText='background:'+color+';flex:'+n
 })
 for(let g of groups){
 let card=el(cards,'article'),head=el(card,'div','','row')
 el(head,'h3',g.key+' · '+g.list.length+' 条');el(head,'em','P'+g.p+'　'+g.score+' 分'+(g.critical?' · 严重预警':''),g.p?'':'hot')
 el(card,'small',labels.map((l,i)=>l+' '+Math.round(g.metrics[i]*100)+'%').join('　'))
 let insight=result?.insights.get(g.key)
 if(insight)el(card,'p','痛点 · '+insight.pain)
 else if(result)el(card,'small',' · 无可用 AI 洞察，显示规则建议')
 el(card,'blockquote','“'+(insight?.quote||g.list.slice().sort((a,b)=>b.level-a.level)[0].text)+'”')
 el(card,'p',insight?'需求假设 · '+insight.need:'排查建议 · '+(topics.find(x=>x[0]===g.key)?.[2]||'人工复核未归类反馈'))
 let details=el(card,'details');el(details,'summary','查看原文与标签 ('+g.list.length+')')
 for(let r of g.list){let p=el(details,'p',r.text);el(p,'br');el(p,'small',[r.channel,r.source||"离线规则",r.mood,'严重度 '+r.level,...r.tags].join(' / '))}
 report.push([...card.children].map(x=>x.innerText||x.textContent).join('\n'),g.list.map(r=>[r.channel,r.source||"离线规则",r.mood,r.level,r.tags.join('/'),r.text].join(' | ')).join('\n'))
 }
 if(!groups.length)el(cards,'article','请导入反馈。')
}
$('download').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report.join('\n')],{type:'text/plain;charset=utf-8'}));a.download='EchoLens.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('ai').onclick=async()=>{
 let data=selected(),model=$('model').value.trim(),key=$('key').value.trim(),v=++version
 if(!data.length)return
 try{
 let url=new URL($('url').value)
 if(!model||url.username||url.password||!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('请填写模型和 HTTPS 或本机接口')
 if(!confirm('向 '+url.origin+' 发送 '+data.length+' 条反馈正文进行分类和洞察？请确认已脱敏。'))return
 $('ai').disabled=true
 let output=await infer(data,async(system,input)=>{
 if(v!==version)throw Error('数据已变化')
 let res=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,temperature:0,stream:false,response_format:{type:'json_object'},messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(input)}]}),signal:AbortSignal.timeout(180000)})
 if(!res.ok)throw Error('HTTP '+res.status)
 return JSON.parse((await res.json()).choices[0].message.content)
 },(i,n)=>{if(v===version)$('status').textContent=i===n?'提炼需求并核验原文…':'语义分类中 '+i+' / '+n})
 if(v===version){result={...output,model};render();$('status').textContent='已检查引用编号，仍需核对语义。'}
 }catch(e){if(v===version)$('status').textContent='AI 分析未完成，保留当前结果。检查服务、跨域权限或 JSON 格式。'+e.message}
 finally{$('ai').disabled=false}
}
$('demo').onclick()

