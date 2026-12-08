// Leitura de MP4 (MM.parseMP4): número de quadros, horários, quadros-chave e rotação × ffprobe.
const MM=require('../../src/core.js'); const fs=require('fs'); const {execSync}=require('child_process');
(async()=>{
for (const f of ['cfr.mp4','vfr.mp4','rot.mp4','av1.mp4','frag.mp4']) {
  const fd=fs.openSync(f,'r'), size=fs.fstatSync(fd).size;
  const read=async(p,l)=>{const b=Buffer.alloc(Math.min(l,size-p)); fs.readSync(fd,b,0,b.length,p); return new Uint8Array(b);};
  const r=await MM.parseMP4(read,size);
  const pr=execSync(`ffprobe -v error -select_streams v:0 -show_entries frame=pts_time,key_frame -of csv=p=0 ${f}`).toString().trim().split('\n').map(l=>l.split(','));
  const ft=pr.map(x=>+x[1]).filter(Number.isFinite); const f0=ft[0]; let dmax=0; r.times.forEach((t,i)=>dmax=Math.max(dmax,Math.abs(t-(ft[i]-f0))));
  const rotF=execSync(`ffprobe -v error -select_streams v -show_entries stream_side_data=rotation -of csv=p=0 ${f}`).toString().trim()||'0';
  console.log(`${f}: ${r.codec} ${r.codedW}×${r.codedH} quadros ${r.samples.length}/${ft.length} maior diferença de horário ${dmax.toExponential(1)} s, chaves ${r.samples.filter(s=>s.key).length}, rotação ${r.rotation} (ffprobe ${rotF})`);
  fs.closeSync(fd);
}
const T=MM.trackStats([{t:0,x:0,y:0},{t:1,x:3,y:4},{t:3,x:3,y:10}],2);
console.log('trajetória:', JSON.stringify({total:T.total,net:T.net,vMean:T.vMean,vMax:T.vMax,rows:T.rows.map(r=>[r.d,r.v])}));
})();
