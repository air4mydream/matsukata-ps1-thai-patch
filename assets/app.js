'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const file=el('rom-file'),start=el('patch-button'),cancel=el('cancel-button'),result=el('result');
 const urls=[];
 let worker;
 function step(n){
   ['source','check','save'].forEach((name,i)=>el('step-'+name).className=i<n?'done':i===n?'current':'');
 }
 function clear(){
   result.hidden=true;
   while(urls.length) URL.revokeObjectURL(urls.pop());
   for(const id of ['download-bin','download-cue'])el(id).removeAttribute('href');
 }
 function status(msg,error=false){
   el('status').textContent=msg;
   el('status').className=error?'status error':'status';
 }
 function end(){
   if(worker)worker.terminate();
   worker=null;file.disabled=false;start.disabled=!file.files.length;
   cancel.hidden=true;el('progress-wrap').hidden=true;
   step(result.hidden?0:2);
 }
 function link(ext,blob){
   const a=el('download-'+ext);
   a.download='Matsukata_TheChoice_Thai_v1.0.'+ext;
   a.href=URL.createObjectURL(blob);urls.push(a.href);
 }
 function fail(msg){clear();end();status(msg,true)}
 file.onchange=()=>{
   clear();end();
   const f=file.files[0];el('selected-file').textContent=f?f.name:'ยังไม่ได้เลือกไฟล์';
   status(f?'พร้อมตรวจสอบและแปะแพตช์':'เลือกไฟล์ BIN ต้นฉบับ');
 };
 cancel.onclick=()=>{end();status('ยกเลิกแล้ว ไฟล์ต้นฉบับยังอยู่เหมือนเดิม')};
 start.onclick=()=>{
   if(!file.files.length||worker)return;
   clear();step(1);
   const f=file.files[0];
   start.disabled=true;file.disabled=true;cancel.hidden=false;
   el('progress-wrap').hidden=false;el('progress').value=0;el('progress-value').textContent='0%';
   el('progress-label').textContent='เตรียมตรวจไฟล์';status('โปรดเปิดหน้านี้ไว้จนเสร็จ');
   try{
     const job=worker=new Worker('./assets/worker.js');
     job.onerror=()=>fail('เริ่มแปะแพตช์ไม่ได้ กรุณาโหลดหน้าเว็บใหม่');
     job.onmessage=({data})=>{
       if(worker!==job)return;
       if(data.error)return fail(data.error);
       if(data.bin){
         link('bin',data.bin);
         link('cue',new Blob(['FILE "'+el('download-bin').download+'" BINARY\r\n  TRACK 01 MODE2/2352\r\n    INDEX 01 00:00:00\r\n'],{type:'application/octet-stream'}));
         result.hidden=false;end();status('แปะแพตช์สำเร็จ กรุณาบันทึกทั้ง BIN และ CUE');return;
       }
       el('progress').value=data.percent;el('progress-value').textContent=data.percent+'%';el('progress-label').textContent=data.label;
     };
     job.postMessage(f);
   }catch{fail('กรุณาใช้เบราว์เซอร์ที่รองรับ Web Worker')}
 };
 window.addEventListener('pagehide',()=>{clear();end();status('เลือกไฟล์ BIN ต้นฉบับเพื่อเริ่มใหม่')});
 end();
})();
