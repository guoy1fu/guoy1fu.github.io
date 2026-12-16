(()=>{
const $=id=>document.getElementById(id), pk='music.plans.v1';
const seeds=[
 ['起点',['选一首练习曲，记下目标速度','录一遍当前版本','完成 10 道指板自测','回听，记下一个卡点']],
 ['节奏与指板',['跟节拍器弹 8 小节','限 5、6 弦找自然音','录一段主歌，标出掉拍处']],
 ['旋律与和声',['哼录一段旋律','在指板上找到长音','试两组和弦，收藏喜欢的指法']],
 ['完整演奏',['从头到尾弹一次','录下完整版本','对比 Week 0，写下下周重点']]
];
function make(i){const [title,list]=seeds[i]||['本周练习',['练习一段难点','录音并回听','写下下周重点']];return {title,tasks:list.map(text=>({text,done:false}))}}
let data=storage.read(pk,null)??{goal:'吉他 → 完整翻唱 → 原创 Demo → 合奏与现场\n阶段目标：2 首翻唱、4 段原创动机、1 首完整 Demo。',weeks:seeds.map((_,i)=>make(i)),idx:0};
let idx=data.idx,all=false;
$('goal').value=data.goal;
function save(){data.idx=idx;$('msg').textContent=storage.write(pk,data)?'已保存在本浏览器':'无法保存，请先导出';}
function draw(){
 const w=data.weeks[idx];$('weeks').replaceChildren();$('assign').replaceChildren(new Option('未分周','-1'));
 data.weeks.forEach((week,i)=>{for(const id of ['weeks','assign'])$(id).add(new Option('Week '+i+' · '+week.title,i))});
 $('weeks').value=idx;$('assign').value=idx;$('focus').value=w.title;
 $('ratio').textContent=w.tasks.filter(t=>t.done).length+' / '+w.tasks.length;
 $('tasks').replaceChildren();
 w.tasks.forEach((t,i)=>{
 const line=document.createElement('div'),box=document.createElement('input'),label=document.createElement('label'),remove=document.createElement('button');
 box.type='checkbox';box.checked=t.done;box.onchange=()=>{t.done=box.checked;save();refreshTasks()};
 label.append(box,document.createTextNode(t.text));remove.textContent='×';remove.setAttribute('aria-label','移除 '+t.text);
 remove.onclick=()=>{if(confirm('移除这项任务？')){w.tasks.splice(i,1);save();refreshTasks()}};
 line.append(label,remove);$('tasks').append(line);
 });
}
function refreshTasks(){const a=$('assign').value,f=$('focus').value;draw();$('assign').value=a;$('focus').value=f}
$('savegoal').onclick=()=>{data.goal=$('goal').value;save()};
$('rename').onclick=()=>{data.weeks[idx].title=$('focus').value.trim()||'练习';save();refreshTasks()};
$('more').onsubmit=e=>{e.preventDefault();const text=$('task').value.trim();if(text){data.weeks[idx].tasks.push({text,done:false});$('task').value='';save();refreshTasks()}};
function change(i){const prev=$('assign').value;idx=i;all=false;save();draw();if(editing!==null)$('assign').value=prev;render()}
$('weeks').onchange=()=>change(+$('weeks').value);
$('addweek').onclick=()=>{data.weeks.push(make(data.weeks.length));change(data.weeks.length-1)};
$('all').onclick=()=>{all=!all;render()};
draw();
const key='guoy1fu.music.journal.v1',today=new Date();
$('day').value=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
const initial=$('day').value;
let editing=null;
function read(){
 const rows=JSON.parse(localStorage.getItem(key)||'[]');
 if(!Array.isArray(rows))throw Error();
 return rows.sort((a,b)=>b.day.localeCompare(a.day)||b.id-a.id);
}
function reset(){
 $('log').reset();$('assign').value=idx;$('day').value=initial;editing=null;$('cancel').hidden=true;
}
function render(){
 const rows=read().filter(r=>all||r.week===idx);$('entries').replaceChildren();$('backup').hidden=false;
 $('logtitle').textContent=all?'全部记录':'Week '+idx+' · 练习记录';
 $('all').textContent=all?'仅看本周':'全部记录';
 if(!rows.length)$('entries').textContent='暂无记录';
 $('total').textContent=rows.length+' ENTRIES / '+rows.reduce((n,r)=>n+r.mins,0)+' MIN';
 for(const row of rows){
  const a=document.createElement('article');
  for(const [tag,value] of [['button','编辑'],['time',(row.week>=0?'Week '+row.week:'未分周')+' · '+row.day+(row.mins?' · '+row.mins+' min':'')],['h3',row.song],['p',row.memo]]){
   if(!value)continue;
   const el=document.createElement(tag);el.textContent=value;a.append(el);
   if(tag==='button')el.onclick=()=>{
    if(($('memo').value||$('song').value||$('mins').value)&&!confirm('放弃当前草稿？'))return;
    editing=row.id;$('assign').value=row.week??-1;for(const k of ['day','mins','song','memo'])$(k).value=row[k]||'';
    $('cancel').hidden=false;$('msg').textContent='编辑中';$('memo').focus();
   };
  }
  $('entries').append(a);
 }
}
$('cancel').onclick=()=>{reset();$('msg').textContent='仅存于本浏览器'};
$('capture').onclick=()=>{
 let score;try{score=sessionStorage.getItem('music.score')}catch{}
 if(!score){$('msg').textContent='请在同一标签页先完成指板自测';return}
 $('memo').value+=($('memo').value?'\n':'')+score;
};
$('log').onsubmit=e=>{
 e.preventDefault();
 const row={week:+$('assign').value,id:editing??Date.now(),day:$('day').value,mins:Number($('mins').value),song:$('song').value.trim(),memo:$('memo').value.trim()};
 if(!row.song&&!row.memo){$('msg').textContent='请填写练习内容或记录';return}
 try{
  const rows=read().filter(r=>r.id!==row.id);rows.push(row);localStorage.setItem(key,JSON.stringify(rows));
  if(row.week!==idx)all=true;reset();render();$('msg').textContent='已保存在本浏览器';
 }catch{$('msg').textContent='保存失败，请复制备份'}
};
$('backup').onclick=()=>{
 const content='# Journal\n'+data.goal+'\n\n'+data.weeks.map((w,i)=>'## Week '+i+' '+w.title+'\n'+w.tasks.map(t=>'- ['+(t.done?'x':' ')+'] '+t.text).join('\n')).join('\n\n')+'\n\n'+read().map(r=>'## '+(r.week>=0?'Week '+r.week:'未分周')+' '+r.day+' '+r.song+(r.mins?' · '+r.mins+' min':'')+'\n\n'+r.memo).join('\n\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));a.download='journal-'+initial+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
try{if(read().some(r=>r.week==null))all=true;render()}catch{$('msg').textContent='无法读取本地记录'}
})();