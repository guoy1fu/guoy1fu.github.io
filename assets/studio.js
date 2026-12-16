(() => {
'use strict';
const $=id=>document.getElementById(id);
const tuning=[64,59,55,50,45,40], ranges=[[0,12],[0,5],[5,9],[9,12],[12,24]];
const names=['C C♯ D D♯ E F F♯ G G♯ A A♯ B','C D♭ D E♭ E F G♭ G A♭ A B♭ B'].map(s=>s.split(' '));
const note=n=>names[flat][n%12], pick=a=>a[Math.floor(Math.random()*a.length)];
let flat=0,masked=false,mode=0,cells=[],target,done=false,correct=0,count=0,highlight=[],audio;
function play(n,delay=0){
 if(!window.AudioContext)return;
 audio??=new AudioContext();
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+delay;
 osc.type='triangle';osc.frequency.value=440*2**((n-69)/12);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.12,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+1.25);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+1.3);
}
function paint(){
 for(const c of cells){
  const ask=mode===1&&!done&&c===target;
  const visible=mode?done:!masked||c.reveal;
  c.el.firstChild.textContent=ask?'?':visible?note(c.n):'';
  c.el.className=[c.f===0?'nut':'',ask?'ask':'',!visible&&!ask?'dim':'',highlight.includes(c.n%12)?'hit':''].join(' ');
  c.el.setAttribute('aria-label',c.s+' 弦 '+c.f+' 品 '+c.el.textContent);
 }
 $('hide').textContent=masked?'显示音名':'隐藏音名';
 $('spell').textContent=flat?'切换 ♯':'切换 ♭';
 $('choices').replaceChildren();
 names[flat].forEach((name,i)=>{
  const b=document.createElement('button');b.textContent=name;
  b.classList.toggle('active',highlight.includes(i));b.disabled=!!mode&&done;
  b.onclick=()=>{if(mode)answer(i);else{highlight=[i];$('tones').textContent='';paint();play(60+i)}};
  $('choices').append(b);
 });
 $('choices').hidden=mode===2;
 $('prompt').textContent=mode===1?target.s+' 弦 '+target.f+' 品是什么音？':mode===2?'找一个 '+note(target.n):'点击品位试听 · 点击音名定位';
}
function answer(i){
 if(done)return;
 done=true;count++;
 const ok=i===target.n%12;if(ok)correct++;
 highlight=[target.n%12];
 $('result').textContent=(ok?'正确':'答案 '+note(target.n))+' · '+correct+' / '+count;
 paint();play(target.n);
}
function question(){
 done=false;highlight=[];target=pick(cells.filter(c=>c!==target));
 $('result').textContent='';$('tones').textContent='';paint();
 if(mode===1){
  const rail=$('neck').parentElement;
  rail.scrollLeft+=target.el.getBoundingClientRect().left-rail.getBoundingClientRect().left-rail.clientWidth/2;
 }
}
function build(){
 mode=$('mode').selectedIndex;
 const [lo,hi]=ranges[$('range').selectedIndex],neck=$('neck'),str=$('string').selectedIndex;
 cells=[];neck.replaceChildren();neck.style.setProperty('--cols',hi-lo+1);neck.style.setProperty('--width',36+44*(hi-lo+1)+'px');
 neck.append(document.createElement('small'));
 for(let f=lo;f<=hi;f++){
  const label=document.createElement('small');label.textContent=f;
  if([3,5,7,9,12,15,17,19,21,24].includes(f)){label.className='mark';label.textContent+=f%12?' •':' ••'}
  neck.append(label);
 }
 tuning.forEach((base,i)=>{
  if(str&&str!==i+1)return;
  const label=document.createElement('b');label.textContent=(i+1)+' '+note(base);neck.append(label);
  for(let f=lo;f<=hi;f++){
   const el=document.createElement('button'),c={el,s:i+1,f,n:base+f};
   el.style.setProperty('--wire',1+i*.45+'px');el.append(document.createElement('i'));cells.push(c);neck.append(el);
   el.onclick=()=>{
    if(mode===2&&!done){if(c.n%12===target.n%12)target=c;answer(c.n%12);return}
    if(!mode){c.reveal=!c.reveal;highlight=[c.n%12];$('tones').textContent='';paint()}
    play(c.n);
   };
  }
 });
 $('next').hidden=!mode;$('hide').hidden=!!mode;document.querySelector('.chords').hidden=!!mode;
 neck.parentElement.scrollLeft=0;question();
}
for(const id of ['mode','range','string'])$(id).onchange=()=>{correct=count=0;build()};
$('next').onclick=question;
$('spell').onclick=()=>{flat=1-flat;paint()};
$('hide').onclick=()=>{masked=!masked;cells.forEach(c=>c.reveal=false);highlight=[];$('tones').textContent='';paint()};
const chords={C:[48,52,55],F:[53,57,60],G:[55,59,62],Am:[45,48,52]};
document.querySelectorAll('.chords button').forEach(b=>b.onclick=()=>{
 const notes=chords[b.textContent]||[];highlight=notes.map(n=>n%12);
 $('tones').textContent=notes.map(note).join(' · ');masked=false;paint();notes.forEach((n,i)=>play(n,i*.05));
});
build();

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
 $('log').reset();$('day').value=initial;editing=null;$('cancel').hidden=true;
}
function render(){
 const rows=read();$('entries').replaceChildren();$('backup').hidden=!rows.length;
 $('total').textContent=rows.length+' ENTRIES / '+rows.reduce((n,r)=>n+r.mins,0)+' MIN';
 for(const row of rows){
  const a=document.createElement('article');
  for(const [tag,value] of [['button','编辑'],['time',row.day+(row.mins?' · '+row.mins+' min':'')],['h3',row.song],['p',row.memo]]){
   if(!value)continue;
   const el=document.createElement(tag);el.textContent=value;a.append(el);
   if(tag==='button')el.onclick=()=>{
    if(($('memo').value||$('song').value||$('mins').value)&&!confirm('放弃当前草稿？'))return;
    editing=row.id;for(const k of ['day','mins','song','memo'])$(k).value=row[k]||'';
    $('cancel').hidden=false;$('msg').textContent='编辑中';$('memo').focus();
   };
  }
  $('entries').append(a);
 }
}
$('cancel').onclick=()=>{reset();$('msg').textContent='仅存于本浏览器'};
$('capture').onclick=()=>{
 if(!count){$('msg').textContent='先完成一道指板自测';return}
 $('memo').value+=($('memo').value?'\n':'')+['mode','range','string'].map(k=>$(k).value).join(' · ')+' · 正确 '+correct+'/'+count;
};
$('log').onsubmit=e=>{
 e.preventDefault();
 const row={id:editing??Date.now(),day:$('day').value,mins:Number($('mins').value),song:$('song').value.trim(),memo:$('memo').value.trim()};
 if(!row.song&&!row.memo){$('msg').textContent='请填写练习内容或记录';return}
 try{
  const rows=read().filter(r=>r.id!==row.id);rows.push(row);localStorage.setItem(key,JSON.stringify(rows));
  reset();render();$('msg').textContent='已保存在本浏览器';
 }catch{$('msg').textContent='保存失败，请复制备份'}
};
$('backup').onclick=()=>{
 const content=read().map(r=>'## '+r.day+' '+r.song+(r.mins?' · '+r.mins+' min':'')+'\n\n'+r.memo).join('\n\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));a.download='journal-'+initial+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
try{render()}catch{$('msg').textContent='无法读取本地记录'}
})();