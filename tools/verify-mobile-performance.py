"""Mobile functionality, native touch, and renderer lifecycle regression checks."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

URL=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5531/portfolio/')
OUT=Path(tempfile.gettempdir())/'portfolio-mobile-review'; OUT.mkdir(exist_ok=True)
report=[]
with sync_playwright() as p:
    for engine,device in [('chromium','Pixel 7'),('webkit','iPhone 13')]:
        data=dict(engine=engine,device=device,checks=[],errors=[]);report.append(data)
        try:
            browser=getattr(p,engine).launch(headless=True)
        except Exception as error:
            data['unavailable']=str(error);continue
        context=browser.new_context(**p.devices[device],color_scheme='dark')
        context.add_init_script("""window.__interactionTimings=[];
          if (PerformanceObserver.supportedEntryTypes?.includes('event'))
            new PerformanceObserver(list=>list.getEntries().forEach(e=>{if(e.interactionId)
              __interactionTimings.push({name:e.name,duration:e.duration,id:e.interactionId});}))
              .observe({type:'event',durationThreshold:16});""")
        page=context.new_page();page.on('pageerror',lambda e:data['errors'].append(str(e)))
        try:
            page.goto(URL,wait_until='domcontentloaded')
            page.wait_for_function("!document.documentElement.classList.contains('intro-active')",timeout=10000)
            page.wait_for_function("document.querySelector('.star-journey').dataset.phase === 'hold'", timeout=10000)
            assert not page.locator('main').evaluate('e=>e.inert')
            page.locator('#replayIntro').tap()
            page.wait_for_function("document.querySelector('.star-journey').dataset.phase === 'copy-reveal'", timeout=10000)
            page.keyboard.press('Escape')
            assert not page.locator('#portraitCard').evaluate('e=>e.closest("[inert]") !== null')
            page.reload(wait_until='domcontentloaded')
            assert not page.locator('#introScreen').is_visible()
            data['checks'].append('intro settles, replays, skips and stays skipped on reload')
            page.locator('#portraitCard').tap()
            assert page.locator('#portraitCard').get_attribute('aria-pressed')=='true'
            page.locator('#themeToggle').tap()
            page.wait_for_function("document.documentElement.dataset.theme==='light' && !document.documentElement.classList.contains('theme-changing')")
            data['checks'].append('portrait and animated theme switch')
            for index in range(4):
                page.locator('.project-open').nth(index).click()
                page.wait_for_function("document.getElementById('dialogImage').naturalWidth>0")
                initial=page.locator('#galleryCount').inner_text()
                if page.locator('#galleryNext').is_enabled():
                    page.locator('#galleryNext').click()
                    page.wait_for_function("old=>document.getElementById('galleryCount').textContent!==old",arg=initial)
                else: assert initial.strip()=='01 / 01'
                if index<2:
                    page.locator('[data-platform="mobile"]').click()
                    page.wait_for_function("document.getElementById('dialogImage').naturalWidth>0")
                page.locator('#enlargeScreen').click()
                assert page.locator('#screenDialog').evaluate('e=>e.open')
                page.keyboard.press('Escape')
                steps=page.locator('#workflowSteps button')
                assert steps.count()==3
                for step in steps.all():
                    step.click()
                    assert step.get_attribute('aria-current')=='step'
                    page.wait_for_function("document.getElementById('dialogImage').naturalWidth>0")
                page.locator('#dialogClose').click()
            data['checks'].append('all 4 projects, galleries, platforms, zoom, 12 workflow steps and close')
            page.evaluate("document.getElementById('certificates').scrollIntoView({behavior:'instant'})")
            page.get_by_role('button',name='Development folder',exact=True).click()
            page.locator('.certificate-open').first.click()
            page.wait_for_function("document.querySelector('.certificate-preview img')?.naturalWidth>0")
            page.get_by_role('button',name='Close certificate preview').click()
            page.get_by_role('button',name='Back to folders').click()
            page.wait_for_function("!document.querySelector('.archive-gallery')")
            data['checks'].append('certificate folders and preview')
            page.locator('#contactLanyard').scroll_into_view_if_needed()
            page.wait_for_selector('#contactLanyardCanvas',state='attached',timeout=45000)
            page.locator('#openMessage').click()
            assert page.locator('#messageDialog').evaluate('e=>e.open')
            page.keyboard.press('Escape')
            data['checks'].append('contact message dialog')
            if engine=='chromium':
                cdp=context.new_cdp_session(page)
                page.evaluate("document.getElementById('work').scrollIntoView({behavior:'instant'})")
                page.wait_for_timeout(500)
                before=page.evaluate('scrollY')
                cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=375,y=650)]))
                for y in [600,550,500,450,400,350,300]:
                    cdp.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=375,y=y)]));page.wait_for_timeout(20)
                cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
                page.wait_for_timeout(300)
                assert page.evaluate('scrollY')>before+150
                data['checks'].append('native CDP touch swipe scrolls without interception')
            page.emulate_media(reduced_motion='reduce')
            page.wait_for_timeout(500)
            assert page.evaluate("document.documentElement.dataset.scrollMotion==='off'")
            data['checks'].append('live reduced-motion preference')
            for width,height in [(375,812),(390,844),(768,1024),(1024,768)]:
                page.set_viewport_size(dict(width=width,height=height));page.wait_for_timeout(250)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            data['checks'].append('mobile, tablet and landscape without overflow')
            page.set_viewport_size(dict(width=390,height=844))
            page.evaluate("scrollTo({top:0,behavior:'instant'})")
            page.screenshot(path=str(OUT/f'{engine}-hero.png'))
            assert not data['errors'],data['errors']
            data['passed']=True
        except Exception as error:
            data['passed']=False;data['error']=str(error)
            page.screenshot(path=str(OUT/f'{engine}-failure.png'))
        finally:
            data['lab_event_timings']=page.evaluate('window.__interactionTimings')
            browser.close();print(json.dumps(data),flush=True)
            (OUT/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(OUT)
if any(d.get('passed') is False for d in report):raise SystemExit(1)
