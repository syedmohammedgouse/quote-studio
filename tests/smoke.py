# Smoke test: python3 tests/smoke.py [photo1 photo2 photo3]
# Needs: pip install playwright && playwright install chromium. Writes screenshots + one PDF per template to tests/out/
import asyncio, base64, sys, subprocess, time, json
from playwright.async_api import async_playwright
import os
APP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','app')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8766','-d',APP],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
imgs=sys.argv[1:4]  # optional: 3 sample photos
U='http://localhost:8766/'
async def setup(pg):
    await pg.goto(U+'#catalog/cat-baby'); await pg.wait_for_timeout(500)
    for i,f in enumerate(imgs):
      await pg.set_input_files(f'[data-photo="{i}"]',f); await pg.wait_for_timeout(600)
    await pg.goto(U+'#new'); await pg.wait_for_timeout(400)
    await pg.click('[data-pkg="pkg-signature"]'); await pg.wait_for_timeout(200)
    await pg.fill('[data-b="client.name"]','Priya Reddy'); await pg.fill('[data-b="client.phone"]','9848012345')
    await pg.fill('[data-b="shootDate"]','2027-01-23'); await pg.fill('[data-b="location"]','KBR Park, Hyderabad')
    await pg.fill('[data-b="addons.0.qty"]','10'); await pg.click('[data-step="1"][data-d="1"]')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    # desktop
    ctx=await b.new_context(viewport={'width':1366,'height':860}); pg=await ctx.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
    await setup(pg); await pg.wait_for_timeout(800)
    await pg.screenshot(path=OUT+'/d-editor.png')
    await pg.evaluate("document.querySelector('#tpls').scrollIntoView()"); await pg.wait_for_timeout(300)
    await pg.screenshot(path=OUT+'/d-tpls.png')
    tids=await pg.evaluate("QS.TEMPLATES.map(t=>t.id)")
    for t in tids:
      r=await pg.evaluate('''async(t)=>{const q=QS.S.quotes[0];q.tpl=t;const f=await QS.buildPDF(q);const b=new Uint8Array(await f.arrayBuffer());let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)}''',t)
      open(OUT+f'/tpl-{t}.pdf','wb').write(base64.b64decode(r))
    await pg.evaluate("location.hash='quotes'"); await pg.wait_for_timeout(500); await pg.screenshot(path=OUT+'/d-home.png')
    await pg.evaluate("location.hash='settings'"); await pg.wait_for_timeout(700); await pg.screenshot(path=OUT+'/d-settings.png')
    # phone
    ctx2=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True); p2=await ctx2.new_page()
    p2.on('pageerror',lambda e:errs.append(str(e)))
    await setup(p2); await p2.wait_for_timeout(500); await p2.screenshot(path=OUT+'/m-editor.png')
    await p2.evaluate("document.querySelector('#tpls').scrollIntoView({block:'center'})"); await p2.wait_for_timeout(400); await p2.screenshot(path=OUT+'/m-tpls.png')
    await p2.click('#share2'); await p2.wait_for_timeout(4000); await p2.screenshot(path=OUT+'/m-share.png')
    await p2.evaluate("location.hash='quotes'"); await p2.wait_for_timeout(500); await p2.screenshot(path=OUT+'/m-home.png')
    print('ERRORS',errs); await b.close()
asyncio.run(main()); srv.terminate()
