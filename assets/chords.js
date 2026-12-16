(()=>{
const $=id=>document.getElementById(id), names='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' '),base=[40,45,50,55,59,64];
const types=[
 ['','大三','1 3 5',[0,4,7]],['m','小三','1 ♭3 5',[0,3,7]],['dim','减三','1 ♭3 ♭5',[0,3,6]],['aug','增三','1 3 ♯5',[0,4,8]],['sus2','挂二','1 2 5',[0,2,7]],['sus4','挂四','1 4 5',[0,5,7]],
 ['maj7','大七','1 3 5 7',[0,4,7,11]],['m7','小七','1 ♭3 5 ♭7',[0,3,7,10]],['7','属七','1 3 5 ♭7',[0,4,7,10]],['ø7','半减七','1 ♭3 ♭5 ♭7',[0,3,6,10]],['dim7','减七','1 ♭3 ♭5 𝄫7',[0,3,6,9]],['mMaj7','小大七','1 ♭3 5 7',[0,3,7,11]],['add9','加九','1 3 5 9',[0,4,7,14]],['maj9','大九','1 3 5 7 9',[0,4,7,11,14]],['m9','小九','1 ♭3 5 ♭7 9',[0,3,7,10,14]]];
names.forEach(n=>$('root').add(new Option(n)));types.forEach(t=>$('quality').add(new Option(t[1]+'  '+t[0])));$('quality').selectedIndex=10;
let shapes=[],pos=0,shape=[],title,ctx;
function find(root,steps){
 const tones=steps.map(n=>(root+n)%12),out=[];
 function walk(a,seen,lo,hi){
  if(seen.size+6-a.length<tones.length)return;
  if(a.length===6){if(seen.size===tones.length&&(a.filter(f=>f>0).length<=4||(!a.includes(0)&&a.some((f,i)=>f>0&&a[i+1]===f)||a.filter(f=>f===lo).length>=2)))out.push(a);return}
  if(!seen.size||seen.size===tones.length||steps.length===5)walk([...a,-1],seen,lo,hi);
  for(const n of tones){
   if(seen.has(n))continue;
   for(let f=(n-base[a.length]%12+12)%12;f<=17;f+=12){
    const l=f?Math.min(lo,f):lo,h=Math.max(hi,f);
    if(h-l<=(steps.length===5?4:3))walk([...a,f],new Set([...seen,n]),l,h);
   }
  }
 }
 walk([],new Set(),99,0);
 function cost(a){
 const frets=a.filter(f=>f>0),low=a.findIndex(f=>f>=0);
 return ((base[low]+a[low])%12===root?0:20)+Math.max(...a)+(frets.length?Math.max(...frets)-Math.min(...frets):0)*2;
 }
 return out.sort((a,b)=>cost(a)-cost(b));
}
const label=f=>f<0?'X':String(f);
const pitches=()=>shape.flatMap((f,i)=>f<0?[]:[base[i]+f]);
function show(){
 $('pitches').textContent=pitches().map(n=>names[n%12]).join(' · ');
 $('symbol').textContent=title;$('feedback').textContent='';
 $('shape').replaceChildren();
 shape.forEach((f,i)=>{
  const wrap=document.createElement('label'),s=document.createElement('select');
  wrap.textContent=(6-i)+' '+names[base[i]%12];
  for(let n=-1;n<=24;n++)s.add(new Option(label(n),n));
  s.value=f;s.onchange=()=>{shape[i]=+s.value;title='自定义';$('formula').textContent='';show()};
  wrap.append(s);$('shape').append(wrap);
 });
}
function select(){
 const t=types[$('quality').selectedIndex];title=$('root').value+t[0];shape=[...shapes[pos]];
 $('formula').textContent=t[2]+'   /   '+(pos+1)+' of '+shapes.length;$('alias').value='';show()
}
function update(){pos=0;shapes=find($('root').selectedIndex,types[$('quality').selectedIndex][3]);select()}
$('root').onchange=$('quality').onchange=update;
$('other').onclick=()=>{pos=(pos+1)%shapes.length;select()};
function sound(delay){
 if(!pitches().length)return;
 ctx??=new AudioContext();ctx.resume();
 pitches().forEach((n,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*delay;
 o.type='triangle';o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+1.8);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+1.9)})
}
$('strum').onclick=()=>sound(.035);$('arp').onclick=()=>sound(.26);
const key='music.chords.v1';
function shelf(){
 const list=storage.read(key,[]);$('saved').replaceChildren();
 for(const [i,item] of list.entries()){
  const row=document.createElement('div'),open=document.createElement('button'),remove=document.createElement('button');
  open.textContent=item.name+'  ·  '+item.shape.map(label).join(' ');
  open.onclick=()=>{shape=[...item.shape];title=item.name;$('alias').value=title;$('formula').textContent='收藏指法';show();$('library').scrollIntoView()};
  remove.textContent='移除';remove.onclick=()=>{if(confirm('移除这个收藏？')&&storage.write(key,list.filter((_,j)=>j!==i)))shelf()};
  row.append(open,remove);$('saved').append(row)
 }
}
$('keep').onclick=()=>{
 const name=$('alias').value.trim()||title;
 if(!pitches().length||name==='自定义'){$('feedback').textContent='请选择品位并命名';return}
 const list=storage.read(key,[]);
 if(list.some(x=>x.name===name&&String(x.shape)===String(shape))){$('feedback').textContent='已在收藏中';return}
 $('feedback').textContent=storage.write(key,[{name,shape},...list])?'已收藏':'保存失败';shelf()
};
update();shelf();
})();