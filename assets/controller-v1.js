'use strict';
(()=>{
const guide=document.getElementById('pad-guide');
if(!guide)return;

const $=q=>guide.querySelector(q),all=q=>[...guide.querySelectorAll(q)];
const icons={
 reel:'M20 9a8 8 0 1 0-.4 7 M20 3v6h-6 M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 rod:'M3 21L16 5Q20 1 21 5V12Q21 15 18 13M7 18l2 2 2-2-2-2M4 16l3 3',
 lure:'M3 13Q11 2 19 9L21 6L20 14L17 12Q9 17 3 13ZM8 11h.3M10 15v3q3 5 5 0',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',menu:'M3 5h18M3 12h18M3 19h18',
 vibrate:'M8 4h8v16H8zM4 7q-3 5 0 10M20 7q3 5 0 10', cast:'M3 21L9 8Q13 1 21 5M11 12Q15 7 20 10M17 7l3 3-4 1',
 stop:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M10 9v6M14 9v6',fast:'M3 5l8 7-8 7zM13 5l8 7-8 7z',
 ok:'M4 12l5 5L20 6',back:'M9 5l-6 6 6 6M3 11h12q6 0 6 6v2'
};
const svg=(path,color='currentColor',w=22,sw=1.9)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="'+color+'" stroke-width="'+sw+'" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
const sym={circle:['M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0','#ff817e'],square:['M5 5H19V19H5Z','#fab3dd'],triangle:['M12 4L21 19H3Z','#81dfb6'],cross:['M5 5L19 19M5 19L19 5','#91beff']};
const names={circle:'วงกลม',square:'สี่เหลี่ยม',cross:'กากบาท',triangle:'สามเหลี่ยม',pad:'ปุ่มทิศทาง',right:'ก้านขวา',select:'SELECT',start:'START'};
const preference=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=preference.matches;
let inView=false,frame=0;
let mode='bass',type='A',idx=2,playing=!reduced,items=[],duration=4000,epoch=performance.now(),lastTime=0,freeze=false;
function commands(){
 if(mode==='menu')return [
 ['fast','เริ่มเกม',['start'],'กด START ที่หน้าไตเติ้ลเพื่อเริ่มเกม'],
 ['rod','เลื่อนตัวเลือก',['pad'],'ใช้ปุ่มทิศทางเลื่อนไปยังรายการที่ต้องการ'],
 ['ok','ยืนยัน',['circle','square'],'กดวงกลมหรือสี่เหลี่ยมเพื่อยืนยัน'],
 ['back','ย้อนกลับ',['cross'],'กดกากบาทเพื่อกลับไปเมนูก่อนหน้า'],
 ['menu','เปิดเมนูขณะตกปลา',['triangle'],'กดสามเหลี่ยมเพื่อเปิดเมนูระหว่างตกปลา'],
 ['vibrate','เปิด/ปิดระบบสั่น',['select'],'กด SELECT หนึ่งครั้งเพื่อเปิดหรือปิดระบบสั่น']];
 const [plus,minus]={A:[['R1','R2'],['L1','L2']],B:[['L1','L2'],['R1','R2']],C:[['R1'],['R2']],D:[['L1'],['L2']]}[type];
 const reel=['reel','กรอสาย',['right'],'หมุนก้านขวาเป็นวง โดยไม่กด R3'];
 const rod=['rod','ขยับคันเบ็ด',['pad'],'กดปุ่มทิศทางขณะกรอสายหรือสู้ปลา'];
 return [...(mode==='bass'?[['cast','ตีเหยื่อ',['circle','square'],'กดวงกลมหรือสี่เหลี่ยมเพื่อตีเหยื่อ'],['stop','คุมสายตอนตี',['cross'],'กดกากบาทเพื่อคุมสายขณะตีเหยื่อ'],reel,['fast','กรอเก็บเร็ว',['select'],'กด SELECT ค้างขณะกรอเหยื่อกลับเพื่อเก็บสายเร็ว'],rod]:[reel,['lure','เปลี่ยนเหยื่อ',['pad'],'กดปุ่มทิศทางเพื่อเปลี่ยนเหยื่อ'],['rod','ปั๊มคันเบ็ด',['pad'],'ใช้ปุ่มทิศทางปั๊มคันเบ็ดขณะสู้ปลา']]),
 ['plus','เพิ่มแรงเบรก',plus,'กด '+plus.join(' หรือ ')+' เพื่อเพิ่มแรงต้านของรอก'],
 ['minus','ลดแรงเบรก',minus,'กด '+minus.join(' หรือ ')+' เพื่อให้ปลาดึงสายออกได้ง่ายขึ้น'],
 ['menu','เปิดเมนู',['triangle'],'กดสามเหลี่ยมเพื่อเปิดเมนูระหว่างตกปลา'],
 ['vibrate','เปิด/ปิดระบบสั่น',['select'],'กด SELECT หนึ่งครั้งเพื่อเปิดหรือปิดระบบสั่น']];
}
function key(k){
 if(sym[k])return '<kbd class="sym" aria-label="'+names[k]+'">'+svg(...sym[k],22,2.7)+'</kbd>';
 return '<kbd class="'+(['pad','right'].includes(k)?'thai':'')+'">'+(names[k]||k)+'</kbd>';
}
function on(el,v){el.classList.toggle('on',v);el.setAttribute('aria-pressed',v)}
function selectCommand(held){
 const action=held && mode==='bass' ? 'fast' : 'vibrate';
 choose(items.findIndex(item=>item[0]===action));
}
function draw(){
 items=commands();$('.setting').hidden=mode==='menu';all('.setting button').forEach(e=>e.disabled=mode==='menu');
 all('.mode').forEach(e=>on(e,e.dataset.mode===mode));
 all('.setting button').forEach(e=>on(e,e.textContent===type));
 $('#list').innerHTML=items.map(([id,title,keys])=>'<button class="row"><span class="desc"><span class="icon">'+svg(icons[id])+'</span>'+title+'</span><span class="key">'+keys.map(key).join('<span class="or">หรือ</span>')+(id==='fast'&&mode==='bass'?'<span class="or">ค้าง</span>':id==='vibrate'?'<span class="or">กดครั้งเดียว</span>':'')+'</span></button>').join('');
 all('.row').forEach((e,i)=>e.onclick=()=>choose(i));
 all('[data-key]').forEach(el=>{
  const key=el.dataset.key, valid=items.some(i=>i[2].includes(key));
  el.style.cursor=valid?'pointer':'default';el.setAttribute('tabindex',valid?'0':'-1');el.setAttribute('aria-disabled',!valid);
  if(key==='select'){
   let timer=0,held=false;
   function start(){
    clearTimeout(timer);held=false;
    if(mode==='bass')timer=setTimeout(()=>{held=true;selectCommand(true)},550);
   }
   function stop(){clearTimeout(timer);timer=0}
   el.onpointerdown=e=>{if(e.button===0){el.setPointerCapture(e.pointerId);start()}};
   el.onpointerup=stop;
   el.onpointercancel=stop;
   el.oncontextmenu=e=>e.preventDefault();
   el.onclick=()=>{if(!held)selectCommand(false);held=false};
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)start()}};
   el.onkeyup=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();stop();el.onclick()}};
   el.onblur=stop;
   return;
  }
  el.onclick=()=>{let options=items.map((i,n)=>i[2].includes(key)?n:-1).filter(n=>n>=0);if(options.length)choose(options[(options.indexOf(idx)+1)%options.length])};
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick()}};
 });
 mark();
}
function mark(){
 epoch=performance.now();freeze=false;
 const [id,title,keys,how]=items[idx];
 $('#counter').textContent=String(idx+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
 $('#what').textContent=title;$('#how').textContent=how;
 all('.row').forEach((e,i)=>on(e,i===idx));
 all('[data-key]').forEach(e=>e.classList.toggle('lit',keys.includes(e.dataset.key)));
 $('#auto').innerHTML=playing?svg('M8 5V19M16 5V19','currentColor',19,4)+'หยุดสาธิต':svg('M7 4L19 12L7 20Z','currentColor',19,2.5)+'เล่นสาธิต';
 motion(0);
 schedule();
}
function choose(n){playing=false;idx=(n+items.length)%items.length;mark()}
$('#auto').onclick=()=>{playing=!playing;mark();freeze=!playing;if(freeze){pad.style.transform='';tag.hidden=true}};
$('#back').onclick=()=>choose(idx-1);$('#next').onclick=()=>choose(idx+1);
all('.mode').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;idx=0;draw()});
all('.setting button').forEach(b=>b.onclick=()=>{type=b.textContent;const id=items[idx][0]==='minus'?'minus':'plus';idx=items.findIndex(v=>v[0]===id);draw()});
const cap=$('#pad-right .cap'),turn=$('.turn'),dir=[0,1,2,3].map(i=>$('.dir'+i));
const pad=$('.pad'), tag=$('.vibTag');
function motion(t){
 const id=items[idx][0], rumble=id==='vibrate', quick=id==='fast'&&mode==='bass';
 // A short SELECT press switches rumble. Holding SELECT retrieves the lure.
 const cycle=t%duration, active=cycle<duration/2, afterPress=cycle%(duration/2);
 const shake=rumble&&!reduced&&active&&afterPress>140&&afterPress<840;
 pad.style.transform=shake?'translate('+ (Math.sin(t*.072)*1.8)+'px,'+(Math.cos(t*.051)*.8)+'px)':'';
 tag.hidden=!rumble||reduced;
 if(!tag.hidden && tag.dataset.state!==String(active)){
   tag.dataset.state=String(active);
   tag.classList.toggle('off',!active);
   tag.textContent=active?'ตัวอย่าง · เปิดระบบสั่น':'ตัวอย่าง · ปิดระบบสั่น';
 }
 const phase=2*Math.PI*t/1500,k=items[idx][2],rotation=k.includes('right'),peak=Math.pow(Math.max(0,Math.sin(phase*1.25)),.55);
 guide.style.setProperty('--phase',playing?Math.min(1,t/duration):0);
 cap.setAttribute('transform',rotation?'translate('+12*Math.cos(phase)+' '+12*Math.sin(phase)+')':'translate(0 0)');
 turn.setAttribute('transform','rotate('+(phase*180/Math.PI+47)+' 459 269)');
 dir.forEach((e,i)=>{e.style.filter=k.includes('pad')&&Math.floor(t/500)%4===i?'brightness(2.1)':''});
 all('.halo').forEach(e=>{e.style.strokeWidth='';e.style.strokeOpacity='';});
 all('.lit .halo').forEach((e,i)=>{const hot=k.length===1||i===Math.floor(t/1000)%2;e.style.strokeWidth=hot?7+peak*2:4;e.style.strokeOpacity=hot?1:.62});
 all('.tap').forEach(e=>e.setAttribute('transform','translate(0 0)'));
 k.forEach((x,i)=>{const e=$('#pad-'+x+' .tap');if(e)e.setAttribute('transform','translate(0 '+((k.length===1||i===Math.floor(t/1000)%2)?(rumble?(afterPress<210?4:0):quick?(cycle<3300?4:0):peak*4):0)+')')});
}
function schedule(){
 if(!frame && guide.open && inView && !document.hidden && !freeze && (playing||!reduced)){
   frame=requestAnimationFrame(animate);
 }
}
function animate(now){
 frame=0;
 if(!guide.open||!inView||document.hidden||freeze)return;
 if(now-lastTime>30){
   if(playing&&now-epoch>=duration){idx=(idx+1)%items.length;mark()}
   const elapsed=Math.max(0,now-epoch);
   if(!reduced)motion(elapsed);
   if(!playing && elapsed>=duration){if(items[idx][0]==='vibrate')motion(duration-1);return}
   lastTime=now;
 }
 schedule();
}
function resume(){if(guide.open&&inView&&!document.hidden){epoch=performance.now();schedule()}}
guide.addEventListener('toggle',resume);
document.addEventListener('visibilitychange',resume);
preference.addEventListener('change',e=>{reduced=e.matches;if(reduced)playing=false;mark()});
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;resume()});
 observer.observe($('.scene'));
}else{inView=true}
draw();
function openLinkedGuide(){
 if(location.hash==='#pad-guide')guide.open=true;
}
openLinkedGuide();
window.addEventListener('hashchange',openLinkedGuide);
})();
