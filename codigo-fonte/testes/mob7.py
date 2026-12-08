import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/metricmod/dist/MetricMod.html'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='m7-0.png')
    await pg.click('#btnExamples'); await pg.wait_for_timeout(2500); await pg.screenshot(path='m7-1.png')
    await pg.click('#btnProto'); await pg.wait_for_timeout(300); await pg.screenshot(path='m7-2.png')
    await pg.click('[data-use=sementes]'); await pg.wait_for_timeout(2000); await pg.screenshot(path='m7-3.png')
    print('ERROS', errs); await b.close()
asyncio.run(main())
