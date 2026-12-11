"""Compare animation work before/after a scroll-performance change.

PORTFOLIO_URL controls the server. Pass a report label as the first argument.
The instrumentation is browser-only and does not ship with the portfolio.
"""
import json
import os
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

output = Path(tempfile.gettempdir()) / 'jph-lanyard-review'
output.mkdir(exist_ok=True)
origin = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:5531').rstrip('/')
label = sys.argv[1] if len(sys.argv) > 1 else 'profile'
instrument = r'''(() => {
  let active = 'event';
  const sources = new WeakMap();
  const raf = requestAnimationFrame;
  window.__work = { callbacks:{}, reads:{}, draws:{}, intervals:[] };
  window.requestAnimationFrame = callback => {
    if (!sources.has(callback)) sources.set(callback, (new Error().stack.match(/https?:[^\s)]+/g)||[]).find(s=>s.includes('/js/'))?.split('/js/')[1]?.split(':')[0] || 'other');
    const source = sources.get(callback);
    return raf(time => {
      const previous = active; active=source; const start=performance.now();
      try { callback(time); } finally {
        const row=window.__work.callbacks[source] ||= {count:0,ms:0}; row.count++; row.ms+=performance.now()-start; active=previous;
      }
    });
  };
  const bounds=Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect=function(){window.__work.reads[active]=(window.__work.reads[active]||0)+1; return bounds.call(this);};
  for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]) {
    for(const name of ['drawArrays','drawElements']) {
      const draw=proto[name];proto[name]=function(...args){const key=this.canvas.closest('[id]')?.id||this.canvas.className||'canvas';window.__work.draws[key]=(window.__work.draws[key]||0)+1;return draw.apply(this,args);};
    }
  }
  let last=0;const sample=t=>{if(last)window.__work.intervals.push(t-last);last=t;raf(sample);};raf(sample);
  window.__resetWork=()=>{window.__work={callbacks:{},reads:{},draws:{},intervals:[]};};
})();'''

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    context=browser.new_context(viewport={'width':1440,'height':1000},color_scheme='dark')
    context.add_init_script(instrument)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/index.html#about',wait_until='domcontentloaded')
    page.keyboard.press('Escape')
    page.evaluate("document.querySelector('#about').scrollIntoView({behavior:'instant'})")
    page.wait_for_selector('#aboutLaserFlow canvas')
    page.wait_for_timeout(6500)
    report={}
    for section in ['about','certificates','contact']:
        page.evaluate('(id)=>document.getElementById(id).scrollIntoView({behavior:"instant"})',section)
        if section=='contact': page.wait_for_selector('#contactLanyardCanvas')
        page.wait_for_timeout(1300)
        page.evaluate('__resetWork()')
        page.wait_for_timeout(2200)
        report[section]=page.evaluate('__work')
        print(section,json.dumps({k:v for k,v in report[section].items() if k!='intervals'}),flush=True)
    # Follow the user's route down from About, after all components have loaded.
    page.evaluate("document.querySelector('#about').scrollIntoView({behavior:'instant'})")
    page.wait_for_timeout(500)
    page.evaluate('__resetWork()')
    for _ in range(18):
        page.mouse.wheel(0,160)
        page.wait_for_timeout(100)
    report['scroll']=page.evaluate('__work')
    report['errors']=errors
    (output/(label+'.json')).write_text(json.dumps(report,indent=2))
    print('Saved',output/(label+'.json'),flush=True)
    browser.close()
