import asyncio, json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1500,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.type+': '+m.text))
    await pg.goto('file:///home/claude/metricmod/dist/MetricMod.html')
    await pg.set_input_files('#file',['placa.jpg']); await pg.wait_for_timeout(800)
    await pg.click('[data-tool=colony]'); await pg.wait_for_timeout(1500)
    await pg.click('[data-a=colRoi]')
    v=await pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();const v=MetricMod.S.view;return [r.left,r.top,v.z,v.ox,v.oy]})()")
    await pg.mouse.move(v[0]+220*v[2]+v[3], v[1]+70*v[2]+v[4]); await pg.mouse.down(); await pg.mouse.move(v[0]+1180*v[2]+v[3], v[1]+1030*v[2]+v[4], steps=10); await pg.mouse.up(); await pg.wait_for_timeout(500)
    print('roi', await pg.evaluate("JSON.stringify(MetricMod.S.flow)"))
    v=await pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();const v=MetricMod.S.view;return [r.left,r.top,v.z,v.ox,v.oy]})()")
    x,y=v[0]+313*v[2]+v[3], v[1]+397*v[2]+v[4]
    await pg.mouse.click(x,y); await pg.wait_for_timeout(3000)
    print(await pg.evaluate("MetricMod.S.objs.map(o=>o.kind+':'+(o.auto||[]).length)"), await pg.inner_text('#toast'))
    print(errs); await b.close()
asyncio.run(main())
