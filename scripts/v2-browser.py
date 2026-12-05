from playwright.sync_api import sync_playwright
from pathlib import Path
from lxml import etree
import os
root=Path(os.environ.get('PREVIEW_DIR','/tmp/v2-previews'))
out=Path('docs/previews/v2-png');out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'],headless=True)
 page=b.new_page(viewport={'width':1800,'height':1200},device_scale_factor=1)
 n=0; failures=[]
 for f in sorted(root.glob('*.svg')):
  svg=etree.fromstring(f.read_bytes()); w=int(float(svg.get('width'))); h=int(float(svg.get('height')))
  page.set_viewport_size({'width':w,'height':h}); page.set_content("<body style='margin:0'>"+f.read_text()+"</body>"); page.locator('svg').first.screenshot(path=str(out/(f.stem+'.png')),timeout=10000); n+=1
  if not f.stem.endswith('stats'):
   box=page.locator('.card-title').evaluate('(e)=>{let b=e.getBBox();return {x:b.x,w:b.width}}'); delta=abs(box['x']-(w-box['x']-box['w']));
   if delta>1: failures.append(f'{f.stem}: title delta {delta}')
 print('Chromium PNG samples:',n,'title centering failures:',failures,flush=True)
 for design in [2,3]:
  f=root/f'tokyonight-{design}.svg'; page.set_content("<body style='margin:0'>"+f.read_text()+"</body>"); page.locator('svg').first.evaluate('(s)=>s.pauseAnimations()')
  duration=page.locator('animateMotion' if design==2 else 'animate').first.get_attribute('dur'); d=float(duration[:-1]); vals=[]
  for t in [0,d/2,d-.01,d+.01]:
   page.locator('svg').first.evaluate('(s,t)=>s.setCurrentTime(t)',t)
   if design==2: val=page.locator('.contribution-motion rect[data-count]:not([data-count="0"])').first.evaluate('(e)=>e.getAttribute("fill")+" -> "+getComputedStyle(e).fill')
   else: val=page.locator('.contribution-motion .helix-node').first.evaluate('(e)=>e.cy.animVal.value')
   vals.append(val); page.locator('svg').first.screenshot(path=str(out/f'design-{design}-frame-{len(vals)}.png'),timeout=10000)
  print('Animation',design,'duration',d,'sample values',vals,flush=True)
  page.emulate_media(reduced_motion='reduce'); print('Reduced motion',design,page.locator('.contribution-motion').evaluate('(e)=>getComputedStyle(e).display'),page.locator('.contribution-static').evaluate('(e)=>getComputedStyle(e).display'),flush=True);page.emulate_media(reduced_motion='no-preference')
 b.close()
files=list(Path(os.environ.get('MATRIX_OUT','/tmp/v2-matrix')).glob('*.svg')); bad=[]
for f in files:
 try: etree.fromstring(f.read_bytes())
 except Exception as e:bad.append((str(f),str(e)))
print('XML parsed',len(files),'failures',len(bad),bad[:5])
