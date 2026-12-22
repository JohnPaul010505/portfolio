from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import os
import tempfile

origin = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:5500/portfolio').rstrip('/')
out = Path(tempfile.gettempdir()) / 'portfolio-final-review'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    context = browser.new_context(viewport={'width':1440,'height':1000}, color_scheme='dark', reduced_motion='reduce', accept_downloads=True)
    page=context.new_page()
    errors=[]; failures=[]; pdfs=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.on('requestfailed',lambda request:failures.append(request.url+': '+str(request.failure)))
    page.on('request',lambda request:pdfs.append(request.url) if '/certificates/' in request.url and request.url.endswith('.pdf') else None)
    page.goto(origin+'/index.html#certificates',wait_until='domcontentloaded')
    page.evaluate("document.querySelector('#certificates').scrollIntoView({behavior:'instant'})")
    page.wait_for_selector('.archive-folder',timeout=20000)
    page.wait_for_load_state('networkidle',timeout=20000)
    print('Archive loaded',flush=True)
    assert page.locator('.archive-folder').count()==3
    assert page.locator('.nav-link[href="#certificates"]').inner_text()=='Cert'
    assert page.get_by_role('button',name='UI/UX & Design folder',exact=True).count()==0
    assert page.locator('#scrollMotionToggle').count()==0
    assert len(pdfs)==0, 'PDFs were fetched eagerly'
    page.locator('#certificates').screenshot(path=str(out/'archive-desktop.png'),timeout=15000)
    results=[]
    for category,count in [('Development',2),('Cloud & Backend',1),('Other Achievements',2)]:
        page.get_by_role('button',name=category+' folder',exact=True).click()
        page.wait_for_selector('.archive-gallery')
        assert page.locator('.certificate-card').count()==count
        if count:
            trigger=page.locator('.certificate-open').first
            trigger.click()
            page.wait_for_selector('.certificate-modal[open]')
            page.wait_for_function("document.querySelector('.certificate-preview img').complete && document.querySelector('.certificate-preview img').naturalWidth > 0")
            assert page.locator('.certificate-modal').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            if category != 'Cloud & Backend': assert '/recognitions/verify/' in page.get_by_role('link',name='Verify credential').last.get_attribute('href')
            if category=='Development':
                page.screenshot(path=str(out/'certificate-preview.png'))
                with page.expect_download() as download:
                    page.get_by_role('link',name='Download certificate').click()
                download.value.save_as(out/'downloaded-certificate.pdf')
                assert (out/'downloaded-certificate.pdf').read_bytes().startswith(b'%PDF')
            page.keyboard.press('Escape')
            assert page.locator('.certificate-modal[open]').count()==0
            assert trigger.evaluate('e=>e===document.activeElement')
            if category=='Other Achievements':
                page.locator('.certificate-open').last.click()
                modal=page.locator('.certificate-modal[open]')
                assert modal.get_by_role('link',name='Open original image').get_attribute('href').endswith('.jpg')
                assert modal.get_by_role('link',name='Open original PDF').count()==0
                assert modal.get_by_role('link',name='Verify credential').count()==0
                with page.expect_download() as download:
                    modal.get_by_role('link',name='Download certificate').click()
                download.value.save_as(out/'downloaded-certificate.jpg')
                assert (out/'downloaded-certificate.jpg').read_bytes().startswith(b'\xff\xd8')
                page.keyboard.press('Escape')
        else: assert page.get_by_text('No certificates added yet.').is_visible()
        if category=='Development':page.locator('#certificates').screenshot(path=str(out/'archive-gallery.png'))
        results.append({'category':category,'count':count})
        page.get_by_role('button',name='Back to folders').click()
        assert page.get_by_role('button',name=category+' folder',exact=True).evaluate('e=>e===document.activeElement')
    responsive=[]
    for width in [375,390,430,768,1024,1440,1920]:
        page.set_viewport_size({'width':width,'height':1000})
        page.wait_for_function("[...document.querySelectorAll('.archive-folder')].every(e=>Math.abs(e.querySelector('.folder-root').getBoundingClientRect().width-Math.min(369.6,Math.max(201.6,e.getBoundingClientRect().width-52)))<1)")
        page.evaluate("document.querySelector('#certificates').scrollIntoView({behavior:'instant'})")
        dimensions=page.evaluate("""()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,columns:getComputedStyle(document.querySelector('.archive-folders')).gridTemplateColumns,folders:[...document.querySelectorAll('.folder-root')].map(e=>{let r=e.getBoundingClientRect();return {x:r.x,right:r.right,width:r.width}})})""")
        assert dimensions['documentWidth']<=width,dimensions
        assert all(f['x']>=0 and f['right']<=width for f in dimensions['folders']),dimensions
        last=dimensions['folders'][-1]
        assert abs((last['x']+last['right'])/2-width/2)<2,dimensions
        responsive.append(dimensions)
        if width in [390,768,1440]:page.locator('#certificates').screenshot(path=str(out/f'archive-{width}.png'))
        if width==390:
            page.get_by_role('button',name='Development folder',exact=True).click()
            page.locator('.certificate-open').first.click()
            page.wait_for_selector('.certificate-modal[open]')
            page.screenshot(path=str(out/'certificate-mobile.png'))
            page.get_by_role('button',name='Close certificate preview').click()
            page.get_by_role('button',name='Back to folders').click()
    page.set_viewport_size({'width':1440,'height':1000})
    page.evaluate("document.documentElement.dataset.theme='light';document.dispatchEvent(new Event('portfolio:themechange'))")
    page.locator('#certificates').screenshot(path=str(out/'archive-light.png'))
    # Check the actual animated flap with motion enabled, including keyboard use.
    motion_context=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='no-preference')
    motion=motion_context.new_page()
    motion.bring_to_front()
    motion.on('pageerror',lambda error:errors.append(str(error)))
    motion.goto(origin+'/index.html#certificates',wait_until='domcontentloaded')
    motion.keyboard.press('Escape')
    motion.evaluate("document.querySelector('#certificates').scrollIntoView({behavior:'instant'})")
    button=motion.get_by_role('button',name='Development folder',exact=True)
    button.wait_for()
    button.focus()
    motion.wait_for_function("document.querySelector('.folder-front').style.transform.length>0")
    before=motion.locator('.folder-front').first.evaluate('e=>e.style.transform')
    motion.keyboard.press('Enter')
    assert button.get_attribute('aria-expanded')=='true'
    motion.wait_for_function("before=>document.querySelector('.folder-front').style.transform!==before",arg=before,timeout=500)
    motion.wait_for_selector('.archive-gallery')
    assert motion.locator('.certificate-card').count()==2
    motion.get_by_role('button',name='Back to folders').click()
    motion.wait_for_function("document.activeElement?.getAttribute('aria-label')==='Development folder'")
    report={'categories':results,'responsive':responsive,'animatedKeyboardOpen':True,'imageOriginalDownload':True,'errors':errors,'failures':failures,'pdfRequests':pdfs}
    (out/'archive-verification.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2),flush=True)
    assert not errors,errors
    assert not failures,failures
    browser.close()

