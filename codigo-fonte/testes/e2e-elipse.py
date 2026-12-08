# Área → Elipse e Retângulo desenhados na tela principal × ImageJ (makeOval/makeRectangle com os mesmos cantos inteiros)
import asyncio, subprocess
from playwright.async_api import async_playwright
BOX=[(300.4,300.6,401.2,233.3),(1050,190,200,120),(117.7,812.2,63.6,151.4)]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1500,'height':950}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/metricmod/dist/MetricMod.html'); await pg.set_input_files('#file','foto-teste.png'); await pg.wait_for_timeout(1200)
    await pg.click('[data-tool=area]'); out=[]
    for mode in ['oval','rect']:
      await pg.click(f'[data-a=mode][data-v={mode}]')
      for (x,y,w,h) in BOX:
        sc=lambda X,Y: pg.evaluate("([x,y])=>{const r=document.getElementById('cv').getBoundingClientRect(),v=MetricMod.S.view;return [r.left+x*v.z+v.ox, r.top+y*v.z+v.oy]}",[X,Y])
        a=await sc(x,y); c=await sc(x+w,y+h)
        await pg.mouse.move(*a); await pg.mouse.down(); await pg.mouse.move(*c,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
        r=await pg.evaluate("()=>{const S=MetricMod.S,o=S.objs[S.objs.length-1];const m=MetricMod.measureArea(o);return {box:o.box, n:MM.maskCount(o.mask), per:m.perimeter, fe:m.feret, mf:m.minFeret, mean:m.int&&m.int.mean}}")
        out.append((mode,r))
    print('ERROS', errs); await b.close(); return out
out=asyncio.run(main())
mac='open("/home/claude/metricmod/tests/foto-teste.png"); run("Set Measurements...", "area mean perimeter feret\'s redirect=None decimal=6"); s="";\n'
for mode,r in out:
  x,y,w,h=r['box']; mac+=f'make{"Oval" if mode=="oval" else "Rectangle"}({x},{y},{w},{h}); s=s+getValue("Area")+","+d2s(getValue("Mean"),6)+","+d2s(getValue("Perim."),6)+","+d2s(getValue("Feret"),6)+","+d2s(getValue("MinFeret"),6)+"\\n";\n'
mac+='File.saveString(s,"/tmp/el_ij.csv");\n'; open('/tmp/el.ijm','w').write(mac)
subprocess.run(['/home/claude/projeto/ferramentas/rodar-macro-referencia.sh','/tmp/el.ijm'],capture_output=True,timeout=120)
ij=[l.split(',') for l in open('/tmp/el_ij.csv').read().split()]
for (mode,r),q in zip(out,ij):
  print(mode, r['box'], 'pixels', r['n'], '/', q[0], '| perímetro', round(r['per'],6), '/', q[2], '| Feret', round(r['fe'],6), '/', q[3], '| Feret mín.', round(r['mf'],6), '/', q[4], '| média', round(r['mean'],6), '/', q[1])
