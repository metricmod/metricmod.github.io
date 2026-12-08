# Janela de Vídeos: MP4 quadro a quadro (quadro certo e horário do arquivo), rotação do celular, rastreamento,
# intensidade ao longo do tempo × Plot Z-axis Profile do ImageJ (pilha TIFF), envio de quadros às fotos e ZIP.
import asyncio, json, numpy as np, subprocess
from PIL import Image
from playwright.async_api import async_playwright
D='/home/claude/metricmod/tests/video/'
T=json.load(open(D+'truth.json'))
ref={l.split(',')[0]:[float(v) for v in l.strip().split(',')[1:]] for l in open(D+'ij_zprofile.csv')}
CODE="""async(k)=>{await MM_VIDEO.state && null; const V=MM_VIDEO.state; const c=await V.src.frame(k); const x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let code=0; for(let b=0;b<8;b++){const i=((231)*c.width+(8+b*10))*4; if(x[i]>128) code|=1<<b;} return {code, w:c.width, h:c.height};}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx=await b.new_context(accept_downloads=True, viewport={'width':1500,'height':900}); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/metricmod/dist/MetricMod.html'); await pg.wait_for_timeout(300)
    await pg.click('#btnVideo'); await pg.set_input_files('#vFile', D+'cfr.mp4'); await pg.wait_for_timeout(2500)
    info=await pg.evaluate("()=>{const s=MM_VIDEO.state.src;return {kind:s.kind,n:s.n,W:s.W,H:s.H,t:s.times.slice(0,4)}}"); print('MP4:',info)
    ok=0; order=[37,5,59,12,13,14,0,30,58,1,46]
    for k in order:
      r=await pg.evaluate(CODE,k); ok+= r['code']==k
    print(f'quadro certo em acesso aleatório: {ok}/{len(order)}')
    # navegação por teclado
    await pg.evaluate("()=>MM_VIDEO.state.k"); await pg.keyboard.press('End'); await pg.wait_for_timeout(500); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(500)
    print('teclado (End, ←):', await pg.evaluate("()=>MM_VIDEO.state.k"))
    # todos os quadros em sequência
    seq=await pg.evaluate("""async()=>{const V=MM_VIDEO.state, out=[]; await V.src.each(0,V.src.n-1,1,(k,c)=>{const x=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let code=0; for(let b=0;b<8;b++){const i=(231*c.width+(8+b*10))*4; if(x[i]>128) code|=1<<b;} out.push([k,code]);}); return out;}""")
    print('passada completa: quadros', len(seq), 'certos', sum(1 for k,c in seq if k==c))
    # rastreamento: clica no centro verdadeiro do disco em cada 5º quadro
    await pg.click('[data-tool=track]'); await pg.fill('#vStep','5'); await pg.dispatch_event('#vStep','change'); await pg.evaluate("()=>MM_VIDEO.state.k=0"); await pg.evaluate("()=>window.dispatchEvent(new Event('x'))")
    await pg.click('[data-v=first]'); await pg.wait_for_timeout(400)
    for k in range(0,T['N'],5):
      x=T['x0']+T['vx']*k; y=T['y0']+T['vy']*k
      sx,sy=await pg.evaluate("([x,y])=>{const r=document.getElementById('vCv').getBoundingClientRect(),v=MM_VIDEO.state.view;return [r.left+v.ox+x*v.z, r.top+v.oy+y*v.z]}",[x+0.0,y+0.0])
      await pg.mouse.click(sx,sy); await pg.wait_for_timeout(350)
    st=await pg.evaluate("()=>{const V=MM_VIDEO.state,t=V.tracks[0];const P=[...t.pts.entries()].sort((a,b)=>a[0]-b[0]).map(([k,p])=>({t:V.src.times[k],x:p.x,y:p.y}));return MM.trackStats(P,1)}")
    vtrue=np.hypot(T['vx'],T['vy'])*T['fps']
    print(f"rastreamento: {len(st['rows'])} pontos, velocidade média {st['vMean']:.3f} px/s (real {vtrue:.3f}), distância {st['total']:.3f} px (real {np.hypot(T['vx'],T['vy'])*55:.3f})")
    # CSV
    async with pg.expect_download() as d: await pg.click('[data-a=csvTrack]')
    dl=await d.value; await dl.save_as('/tmp/traj.csv'); print('CSV:', open('/tmp/traj.csv',encoding='utf-8-sig').read().split('\n')[1][:90])
    # VFR
    await pg.set_input_files('#vFile', D+'vfr.mp4'); await pg.wait_for_timeout(2000)
    t=await pg.evaluate("()=>MM_VIDEO.state.src.times"); pr=[float(l.split(',')[0]) for l in subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','frame=pts_time','-of','csv=p=0',D+'vfr.mp4'],capture_output=True,text=True).stdout.split()]
    print('taxa variável: quadros', len(t), '/', len(pr), 'maior diferença de horário', max(abs(a-(b2-pr[0])) for a,b2 in zip(t,pr)))
    # rotação: deve ficar como o original girado 90° no sentido anti-horário
    await pg.set_input_files('#vFile', D+'rot.mp4'); await pg.wait_for_timeout(2000)
    img=await pg.evaluate("async()=>{const c=await MM_VIDEO.state.src.frame(0);return {w:c.width,h:c.height,d:Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)}}")
    a=np.array(img['d'],dtype=np.int16).reshape(img['h'],img['w'],4)[...,:3]; o=np.array(Image.open(D+'fr/000.png').convert('RGB').rotate(90,expand=True),dtype=np.int16)
    print('rotação:', img['w'],'×',img['h'], 'diferença média para o original girado', float(np.abs(a-o).mean()).__round__(2), '| sem girar seria', 'outro tamanho')
    # MP4 fragmentado (gravadores de tela): mesmos quadros que o ffmpeg extrai
    await pg.set_input_files('#vFile', D+'frag.mp4'); await pg.wait_for_timeout(2000)
    nf=await pg.evaluate("()=>MM_VIDEO.state.src.n"); difs=[]
    for k in [0,17,59,31]:
      subprocess.run(['ffmpeg','-v','error','-y','-i',D+'frag.mp4','-vf',f'select=eq(n\\,{k})','-fps_mode','passthrough','-frames:v','1','/tmp/fg.png'])
      img=await pg.evaluate("async(k)=>{const c=await MM_VIDEO.state.src.frame(k);return {w:c.width,h:c.height,d:Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)}}",k)
      a=np.array(img['d'],dtype=np.int16).reshape(img['h'],img['w'],4)[...,:3]; difs.append(round(float(np.abs(a-np.array(Image.open('/tmp/fg.png').convert('RGB'),dtype=np.int16)).mean()),2))
    print('MP4 fragmentado: quadros', nf, '| diferença média para o ffmpeg nos quadros 0, 17, 59, 31:', difs)
    # pilha TIFF × ImageJ
    await pg.set_input_files('#vFile', D+'pilha.tif'); await pg.wait_for_timeout(3000)
    print('TIFF:', await pg.evaluate("()=>{const s=MM_VIDEO.state.src;return {n:s.n,fromFile:s.timeFromFile,t3:s.times[3]}}"))
    for shape,roi in [('rect',[[255,185],[285,215]]),('oval',[[30,40],[90,85]])]:
      await pg.evaluate("async([sh,r])=>{const V=MM_VIDEO.state; V.roi={kind:'roi',shape:sh,a:r[0],b:r[1]}; V.a=0; V.b=V.src.n-1; await MM_VIDEO._test.runSeries();}",[shape,roi])
      m=await pg.evaluate("()=>MM_VIDEO.state.series.rows.map(q=>q.mean)")
      d=max(abs(x-y) for x,y in zip(m,ref[shape])); print(f'intensidade × Plot Z-axis Profile ({shape}): {len(m)} quadros, maior diferença {d:.2e}')
    # MP4 × quadros originais (decodificador do navegador): mesma região retangular
    await pg.set_input_files('#vFile', D+'cfr.mp4'); await pg.wait_for_timeout(2000)
    await pg.evaluate("async()=>{const V=MM_VIDEO.state; V.roi={kind:'roi',shape:'rect',a:[255,185],b:[285,215]}; await MM_VIDEO._test.runSeries();}")
    m=await pg.evaluate("()=>MM_VIDEO.state.series.rows.map(q=>q.mean)"); print('MP4 (com compressão) × original: maior diferença', round(max(abs(x-y) for x,y in zip(m,ref['rect'])),2), 'níveis de cinza')
    # extrair: ZIP e enviar às fotos
    await pg.click('[data-v=first]'); await pg.wait_for_timeout(300); await pg.fill('#vEvery','10')
    async with pg.expect_download() as d: await pg.click('[data-a=zip]')
    dl=await d.value; await dl.save_as('/tmp/q.zip'); import zipfile; z=zipfile.ZipFile('/tmp/q.zip'); print('ZIP:', z.namelist()[:3], len(z.namelist()), 'arquivos; teste de integridade', z.testzip())
    await pg.fill('#vEvery','10'); await pg.click('[data-a=sendAll]'); await pg.wait_for_timeout(2500)
    print('fotos criadas:', await pg.evaluate("()=>MetricMod.S.photos.map(p=>p.name).slice(0,3)"), await pg.evaluate("()=>MetricMod.S.photos.length"), '| janela fechada:', await pg.evaluate("()=>document.getElementById('vidWin').hidden"))
    await pg.screenshot(path='/tmp/fotos.png')
    print('ERROS', errs); await b.close()
asyncio.run(main())
