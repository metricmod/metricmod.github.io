const MM=require('../src/core.js'); const src=require('fs').readFileSync('../src/core.js','utf8');
// copia a função com prints
const {execSync}=require('child_process');
const raw=execSync(`python3 -c "from PIL import Image;import sys;im=Image.open('foto-teste.jpg').convert('RGBA');sys.stdout.buffer.write(im.tobytes())"`,{maxBuffer:2e8});
const W=1600,H=1100,rgba=new Uint8ClampedArray(raw);
let code=src.slice(src.indexOf('  MM.detectPlate = '), src.indexOf('  if (typeof module'));
code=code.replace("    let best = null;","    console.log('w,h',w,h,'edges',edges.length,'thr',thr.toFixed(1),'rMin',rMin,'rMax',rMax,'peaks',peaks.map(b=>[b%w,(b/w)|0,sm[b]]));\n    let best = null;");
code=code.replace("      if (mx < 0.7) continue;","      const prof=[];for(let r=rMin;r<=rMax;r+=4)prof.push(r+':'+sup(r).toFixed(2));console.log('pico',cx,cy,'mx',mx.toFixed(2),prof.filter(s=>+s.split(':')[1]>0.15).join(' '));\n      if (mx < 0.35) continue;");
const M2={}; new Function('MM',code.replace('MM.detectPlate','MM.detectPlate'))(M2); console.log(M2.detectPlate(rgba,W,H));
