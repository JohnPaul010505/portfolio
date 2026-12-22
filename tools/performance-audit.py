"""Reproducible Chromium lab profile. Not a physical-device or field INP test."""
import argparse, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', required=True)
parser.add_argument('--label', required=True)
parser.add_argument('--mobile', action='store_true')
parser.add_argument('--out', default='C:/portfolio/perf-audit/reports')
parser.add_argument('--sections', nargs='+', default=['study-capstone','stack','about','certificates','contact'])
parser.add_argument('--routes', type=int, default=2)
args = parser.parse_args()
# Reuse the diagnostic wrappers; native rAF sampling is independent of app loops.
source = Path(__file__).with_name('profile-scroll.py').read_text()
instrument = source.split("instrument = r'''")[1].split("'''", 1)[0]
instrument += r'''(() => {
  window.__longtasks=[];
  new PerformanceObserver(l=>l.getEntries().forEach(e=>__longtasks.push({start:e.startTime,ms:e.duration}))).observe({type:'longtask'});
  window.__events=[];
  new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(e.interactionId)__events.push({name:e.name,ms:e.duration});})).observe({type:'event',durationThreshold:16});
})();'''
out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
file = out / (args.label + ('-mobile' if args.mobile else '-desktop') + '.json')
result = dict(url=args.url, mobile_emulation=args.mobile, stages=[], errors=[], failures=[], notes=['Instrumented lab timings; not field INP or physical phone FPS.'])
def save(): file.write_text(json.dumps(result, indent=2), encoding='utf-8')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    options=dict(p.devices['Pixel 7']) if args.mobile else dict(viewport=dict(width=1440,height=900))
    context=browser.new_context(**options, color_scheme='dark')
    context.add_init_script(instrument)
    page=context.new_page()
    page.on('pageerror', lambda e:result['errors'].append(str(e)))
    page.on('response',lambda r:result['failures'].append([r.status,r.url]) if r.status>=400 else None)
    cdp=context.new_cdp_session(page); cdp.send('Performance.enable')
    def metrics():
        return {x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics'] if x['name'] in ['JSHeapUsedSize','Nodes','JSEventListeners','LayoutCount','RecalcStyleCount','TaskDuration','ScriptDuration']}
    def sample(name, scroll=False):
        page.evaluate('__resetWork(); __longtasks=[]; __events=[]')
        before=metrics()
        if scroll:
            for delta in [160]*5+[-160]*5:
                page.mouse.wheel(0,delta); page.wait_for_timeout(120)
        page.wait_for_timeout(1200)
        data=page.evaluate('({work:__work,longtasks:__longtasks,events:__events,visibility:document.visibilityState,y:scrollY})')
        frames=sorted(x for x in data['work'].pop('intervals') if x>0)
        data['frames']=dict(samples=len(frames), median_ms=frames[len(frames)//2] if frames else None,p95_ms=frames[min(len(frames)-1,int(len(frames)*.95))] if frames else None,over_33ms=sum(x>33.4 for x in frames))
        data['name']=name; data['metrics_before']=before; data['metrics_after']=metrics()
        result['stages'].append(data); save()
        print(name, json.dumps(data['frames']), flush=True)
    page.goto(args.url,wait_until='domcontentloaded',timeout=90000)
    page.keyboard.press('Escape'); page.wait_for_timeout(1500)
    result['gpu']=page.evaluate("""() => {const c=document.createElement('canvas'),g=c.getContext('webgl');if(!g)return null;const e=g.getExtension('WEBGL_debug_renderer_info');const r=g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER);g.getExtension('WEBGL_lose_context')?.loseContext();return r;}""")
    for route in range(args.routes):
        for section in args.sections:
            page.evaluate("id=>document.getElementById(id).scrollIntoView({block:'center',behavior:'instant'})",section)
            page.wait_for_timeout(4000)
            sample(f'route{route+1}/{section}/idle')
            sample(f'route{route+1}/{section}/scroll',True)
        page.evaluate("scrollTo({top:0,behavior:'instant'})"); page.wait_for_timeout(1200)
        sample(f'route{route+1}/hero-offscreen-effects')
        cdp.send('HeapProfiler.collectGarbage')
        result[f'heap_route{route+1}']=metrics(); save()
    result['completed']=True;save();browser.close()
print(file)
