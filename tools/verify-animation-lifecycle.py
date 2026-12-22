"""Check WebGL effects and offscreen folder loops without production test hooks."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5531/portfolio/')
OUT=Path(tempfile.gettempdir())/'portfolio-mobile-review';OUT.mkdir(exist_ok=True)
source=Path(__file__).with_name('profile-scroll.py').read_text(encoding='utf-8')
instrument=source.split("instrument = r'''")[1].split("'''",1)[0]
report={'sections':[],'errors':[],'visibility_test':'Synthetic hidden/visible events test handler behavior; not OS background throttling.'}
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    context=browser.new_context(**p.devices['Pixel 7'],color_scheme='dark')
    context.add_init_script(instrument)
    page=context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)))
    page.goto(URL,wait_until='domcontentloaded');page.keyboard.press('Escape')
    for section,selector in [('stack','#stackCrystal canvas'),('about','#aboutLaserFlow canvas'),('contact','#contactLanyardCanvas')]:
        target='#contactLanyard' if section=='contact' else '#'+section
        page.locator(target).scroll_into_view_if_needed()
        page.wait_for_selector(selector,state='attached',timeout=30000);page.wait_for_timeout(3500)
        page.evaluate('__resetWork()');page.wait_for_timeout(400)
        active=page.evaluate('__work.draws')
        assert active,(section,'effect did not draw')
        page.screenshot(path=str(OUT/f'{section}-mobile.png'))
        page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));__resetWork()")
        page.wait_for_timeout(400)
        hidden=page.evaluate('__work.draws');assert not hidden,(section,hidden)
        page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));__resetWork()")
        page.wait_for_timeout(500)
        resumed=page.evaluate('__work.draws');assert resumed,(section,'did not resume')
        report['sections'].append(dict(section=section,active=active,hidden=hidden,resumed=resumed))
    page.locator('#certificateArchive').scroll_into_view_if_needed();page.wait_for_selector('.folder-front')
    page.wait_for_timeout(1200)
    page.evaluate("scrollTo({top:0,behavior:'instant'})");page.wait_for_timeout(1500)
    page.evaluate('__resetWork()');page.wait_for_timeout(600)
    report['offscreen']=page.evaluate('__work')
    report['offscreen'].pop('intervals')
    assert not report['offscreen']['draws']
    assert 'certificates.bundle.js' not in report['offscreen']['callbacks']
    assert not report['errors']
    browser.close()
(OUT/'lifecycle.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report),flush=True)
