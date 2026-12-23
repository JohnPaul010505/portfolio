from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import os
import tempfile
origin=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5500/portfolio').rstrip('/')
out=Path(tempfile.gettempdir())/'portfolio-final-review'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    context=browser.new_context(viewport={'width':1440,'height':1080},color_scheme='dark',permissions=['clipboard-read','clipboard-write'])
    page=context.new_page()
    errors=[];failures=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('requestfailed',lambda r:failures.append(r.url+': '+str(r.failure)))
    page.goto(origin+'/index.html#contact',wait_until='domcontentloaded')
    page.wait_for_load_state('networkidle')
    page.evaluate("document.querySelector('#contact').scrollIntoView({behavior:'instant'})")
    page.wait_for_selector('#contactLanyardCanvas')
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(1600)
    page.screenshot(path=str(out/'contact-final-dark.png'))
    print('Dark contact captured',flush=True)
    page.evaluate("document.querySelector('#contactLanyard').scrollIntoView({behavior:'instant',block:'center'})")
    page.wait_for_selector('#contactLanyardCanvas', state='visible')
    box=page.locator('#contactLanyard').bounding_box()
    x=box['x']+box['width']*.5;y=box['y']+box['height']*.67
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+65,y-20,steps=12)
    dragging=page.locator('#contactLanyardCanvas').evaluate("e=>e.style.cursor==='grabbing'")
    page.screenshot(path=str(out/'contact-drag.png'))
    page.mouse.up()
    assert dragging,'Badge drag did not activate'
    page.wait_for_timeout(1200)
    page.locator('#copyEmail').click()
    assert page.evaluate('navigator.clipboard.readText()')=='johnpaulhoquiton899@gmail.com'
    page.locator('#openMessage').click()
    assert page.locator('#messageDialog').evaluate('e=>e.open')
    page.keyboard.press('Escape')
    page.locator('#themeToggle').click()
    page.wait_for_function("document.documentElement.dataset.theme==='light'")
    page.wait_for_function("window.__contactPreloadedImages?.get('assets/contact-badge-light.jpg')?.naturalWidth>0")
    page.wait_for_timeout(1000)
    page.screenshot(path=str(out/'contact-final-light.png'))
    print('Drag, email copy, message dialog, theme switch checked',flush=True)
    dimensions=[]
    for width in [375,390,430,768,1024,1440,1920]:
        page.set_viewport_size({'width':width,'height':1000})
        page.evaluate("document.querySelector('#contactLanyard').scrollIntoView({behavior:'instant',block:'center'})")
        page.wait_for_timeout(600)
        m=page.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {width:innerWidth,documentWidth:document.documentElement.scrollWidth,lanyard:r('#contactLanyard').toJSON(),headlineBottom:r('.contact-copy').bottom,actionsTop:r('.contact-actions').top,emailBottom:r('#copyStatus').bottom}}""")
        assert m['documentWidth']<=width,m
        canvas=page.locator('#contactLanyardCanvas').bounding_box()
        assert all(abs(canvas[k]-m['lanyard'][k])<1 for k in ('x','y','width','height')),canvas
        assert m['actionsTop']>=m['headlineBottom']-4,m
        assert m['lanyard']['top']>=m['emailBottom']-4,m
        dimensions.append(m)
        if width in [390,1440]:page.locator('#contact').screenshot(path=str(out/f'contact-final-{width}.png'))
    page.set_viewport_size({'width':1440,'height':1000})
    page.evaluate("document.querySelector('#about').scrollIntoView({behavior:'instant'})")
    page.wait_for_selector('#aboutLaserFlow canvas')
    page.wait_for_timeout(6500)
    page.locator('#about').screenshot(path=str(out/'about-final-light.png'))
    page.locator('#themeToggle').click();page.wait_for_function("document.documentElement.dataset.theme==='dark'")
    page.wait_for_timeout(1500)
    page.locator('#about').screenshot(path=str(out/'about-final-dark.png'))
    page.set_viewport_size({'width':390,'height':1000})
    page.evaluate("document.activeElement?.blur(); document.querySelector('#about').scrollIntoView({behavior:'instant'})")
    page.wait_for_timeout(1000)
    page.locator('#about').screenshot(path=str(out/'about-final-mobile.png'))
    about=page.evaluate("""()=>{const a=document.querySelector('#about').getBoundingClientRect(),l=document.querySelector('#aboutLaserFlow').getBoundingClientRect();return {width:innerWidth,documentWidth:document.documentElement.scrollWidth,about:a.toJSON(),laser:l.toJSON(),cardTransform:getComputedStyle(document.querySelector('#idCard')).transform}}""")
    assert about['about']['width']==about['laser']['width']
    assert about['about']['height']==about['laser']['height']
    assert about['cardTransform']=='none'
    page.emulate_media(reduced_motion='reduce')
    page.evaluate("document.querySelector('#contactLanyard').scrollIntoView({behavior:'instant'})")
    page.wait_for_timeout(300)
    report={'drag':dragging,'responsive':dimensions,'about':about,'errors':errors,'requestFailures':failures}
    (out/'contact-verification.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2),flush=True)
    assert not errors,errors
    assert not failures,failures
    browser.close()

