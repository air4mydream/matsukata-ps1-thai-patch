'use strict';
importScripts('./sha256.js');
const manifestHash = '7f1627f6cf6a118cc1cd5c46ab56aaf6d1c1923d7f1fa3ab37fcdaeb01b113eb';
const progress = (percent,label) => postMessage({percent,label});
async function checked(name, hash, limit) {
  for(let attempt=0;attempt<3;attempt++){
    const timeout = new AbortController();
    const id = setTimeout(()=>timeout.abort(), 150000);
    try {
      const res = await fetch('../patches/'+name,{credentials:'omit',cache:attempt?'reload':'default',signal:timeout.signal});
      if(!res.ok) throw Error();
      const bytes = await res.arrayBuffer();
      if(bytes.byteLength<=limit && hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))===hash) return bytes;
    } catch {} finally {clearTimeout(id)}
  }
  throw Error('ดาวน์โหลดแพตช์ไม่ครบหรือข้อมูลเสียหาย กรุณาตรวจการเชื่อมต่อแล้วลองอีกครั้ง');
}
const F=new Uint8Array(256), B=new Uint8Array(256), E=new Uint32Array(256);
for(let i=0;i<256;i++){
  F[i]=(i<<1)^((i&128)?0x11d:0); B[i^F[i]]=i;
  let e=i;for(let j=0;j<8;j++)e=(e>>>1)^((e&1)?0xd8018001:0);E[i]=e;
}
function ecc(buf,base,maj,min,mul,inc,dest){
  for(let j=0;j<maj;j++){
    let p=(j>>1)*mul+(j&1),a=0,b=0;
    for(let k=0;k<min;k++){
      const v=buf[base+12+p];p+=inc;if(p>=maj*min)p-=maj*min;
      b^=v;a=F[a^v];
    }
    a=B[F[a]^b];buf[base+dest+j]=a;buf[base+dest+j+maj]=a^b;
  }
}
function apply(buf,delta){
  ensure(delta.length===buf.length/2352*2048,'ขนาดแพตช์ไม่ถูกต้อง');
  const view=new DataView(buf.buffer);
  for(let p=0,q=0;p<buf.length;p+=2352){
    let diff=0;
    for(let i=24;i<2072;i++){const v=delta[q++];diff|=v;buf[p+i]^=v;}
    if(!diff)continue;
    ensure(buf[p+15]===2 && !(buf[p+18]&32),'รูปแบบแผ่นไม่ตรงกับแพตช์');
    let edc=0;for(let i=16;i<2072;i++)edc=(edc>>>8)^E[(edc^buf[p+i])&255];
    view.setUint32(p+2072,edc,true);
    const addr=view.getUint32(p+12);view.setUint32(p+12,0);
    ecc(buf,p,86,24,2,86,2076);ecc(buf,p,52,43,86,88,2248);
    view.setUint32(p+12,addr);
  }
}
self.onmessage=async({data:file})=>{
 try {
  const wrong='ไฟล์ไม่ตรงกับต้นฉบับญี่ปุ่น BPS The Choice รหัส SLPS-02041 กรุณาเลือก BIN ที่ยังไม่ลงแพตช์';
  ensure(file.size===694397424 && /\.bin$/i.test(file.name),wrong);
  ensure(self.DecompressionStream && self.crypto.subtle,'กรุณาเปิดเว็บผ่าน HTTPS ด้วยเบราว์เซอร์รุ่นใหม่');
  progress(0,'ตรวจสอบไฟล์ต้นฉบับในเครื่อง');
  const manifest=JSON.parse(new TextDecoder().decode(await checked('manifest.json',manifestHash,32768)));
  const src=new SHA256(),dst=new SHA256(),parts=[];
  let pos=0;
  for(const chunk of manifest.chunks){
    const bytes=new Uint8Array(await file.slice(pos,pos+chunk.length).arrayBuffer());
    ensure(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))===chunk.input,wrong);
    src.update(bytes);pos+=bytes.length;
    progress(Math.floor(20*pos/file.size),'ตรวจ SHA-256 ของต้นฉบับ');
  }
  ensure(pos===file.size && src.hexdigest()===manifest.source,wrong);
  pos=0;
  for(const [i,chunk] of manifest.chunks.entries()){
    progress(20+Math.floor(79*pos/file.size),'โหลดและแปะแพตช์ส่วนที่ '+(i+1)+' จาก '+manifest.chunks.length);
    const bytes=new Uint8Array(await file.slice(pos,pos+chunk.length).arrayBuffer());
    if(chunk.name){
      const compressed=await checked(chunk.name,chunk.sha256,chunk.bytes);
      const unpack=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
      apply(bytes,new Uint8Array(await new Response(unpack).arrayBuffer()));
    }
    ensure(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))===chunk.output,'ผลลัพธ์ไม่ตรงกับแพตช์ กรุณาเลือกต้นฉบับอีกครั้ง');
    dst.update(bytes);pos+=bytes.length;parts.push(new Blob([bytes]));
  }
  ensure(pos===manifest.size && dst.hexdigest()===manifest.target,'ข้อมูลเกมหลังแปะแพตช์ไม่ครบ');
  postMessage({bin:new Blob(parts,{type:'application/octet-stream'})});
 } catch(err){postMessage({error:err.message||'ไม่สามารถแปะแพตช์ได้ กรุณาลองใหม่'})}
};
