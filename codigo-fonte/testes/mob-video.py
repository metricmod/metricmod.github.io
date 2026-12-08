import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    m=await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True); errs=[]; m.on('pageerror',lambda e: errs.append(str(e)))
    await m.goto('file:///home/claude/metricmod/dist/MetricMod.html'); await m.click('#btnVideo'); await m.set_input_files('#vFile','video/cfr.mp4'); await m.wait_for_timeout(2500)
    await m.screenshot(path='/tmp/mv1.png')
    d=await b.new_page(viewport={'width':1440,'height':860}); await d.goto('file:///home/claude/metricmod/dist/MetricMod.html'); await d.click('#btnVideo'); await d.set_input_files('#vFile','video/cfr.mp4'); await d.wait_for_timeout(2500)
    await d.click('[data-tool=track]')
    for k in range(0,40,5):
      sx,sy=await d.evaluate("([x,y])=>{const r=document.getElementById('vCv').getBoundingClientRect(),v=MM_VIDEO.state.view;return [r.left+v.ox+x*v.z, r.top+v.oy+y*v.z]}",[40+3*k,60+1.5*k])
      await d.mouse.click(sx,sy); await d.wait_for_timeout(250)
    await d.screenshot(path='/tmp/dv1.png'); print('ERROS', errs); await b.close()
asyncio.run(main())
