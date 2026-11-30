# Interface do recorte por IA (sem internet aqui: o modelo não baixa, o app deve avisar sem quebrar) e recorte sem fundo.
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx=await b.new_context(accept_downloads=True, viewport={'width':1400,'height':900}); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto('file:///home/claude/metricmod/dist/MetricMod.html'); await pg.set_input_files('#file','foto-teste.png'); await pg.wait_for_timeout(1200)
    await pg.click('[data-tool=area]'); await pg.click('[data-a=mode][data-v=ai]'); await pg.wait_for_timeout(300)
    print('guia:', (await pg.inner_text('#guide'))[:160].replace('\n',' | '))
    v=await pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();const v=MetricMod.S.view;return [r.left+1150*v.z+v.ox, r.top+250*v.z+v.oy]})()")
    await pg.mouse.click(*v); await pg.wait_for_timeout(6000); print('toast:', await pg.inner_text('#toast'))
    await pg.click('[data-a=mode][data-v=click]'); await pg.mouse.click(*v); await pg.wait_for_timeout(800)
    async with pg.expect_download() as d: await pg.click('[data-a=cutout]')
    dl=await d.value; await dl.save_as('/tmp/recorte.png'); print('recorte:', dl.suggested_filename)
    print('ERROS', errs); await b.close()
asyncio.run(main())
