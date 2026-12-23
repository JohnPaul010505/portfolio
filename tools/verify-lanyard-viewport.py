"""Regression checks for bounded dragging and the Contact scroll entrance."""
import base64
import io
import json
import os
import tempfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

origin = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:5531').rstrip('/')
out = Path(tempfile.gettempdir()) / 'portfolio-final-review'
out.mkdir(exist_ok=True)

def save_capture(data, name):
    image = Image.open(io.BytesIO(base64.b64decode(data.split(',')[1])))
    image.save(out / name)
    return image.getchannel('A').getbbox()

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'])
    page = browser.new_page(viewport={'width':1440, 'height':1000}, color_scheme='dark')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(origin + '/index.html#certificates', wait_until='networkidle')
    page.evaluate("scrollTo({top:document.querySelector('#contact').offsetTop-innerHeight+100,behavior:'instant'})")
    page.wait_for_selector('#contactLanyardCanvas', state='attached')
    assert page.locator('.contact-lanyard').get_attribute('data-entrance') == 'waiting'
    # Capture the actual transparent WebGL output, after a complete render and
    # before the browser discards its drawing buffer. No production hooks needed.
    page.evaluate("""() => {
      window.__dropFrames=[]; window.__dropCount=0; let queued=false;
      const proto=WebGL2RenderingContext.prototype;
      for(const name of ['drawElements','drawArrays']) {
        const original=proto[name]; proto[name]=function(...args) {
          original.apply(this,args);
          if(this.canvas.id!=='contactLanyardCanvas'||queued)return;
          const canvas=this.canvas; queued=true;
          queueMicrotask(()=>{
            queued=false;
            if(document.querySelector('.contact-lanyard').dataset.entrance==='dropped') {
              window.__dropCount++;
              if([1,15,55].includes(window.__dropCount))window.__dropFrames.push(canvas.toDataURL());
            }
            if(window.__captureNext) { window.__captureNext=false; window.__capture=canvas.toDataURL(); }
          });
        };
      }
    }""")
    page.evaluate("document.querySelector('#contactLanyard').scrollIntoView({behavior:'instant',block:'center'})")
    page.wait_for_function('__dropFrames.length===3', timeout=60000)
    frames = page.evaluate('__dropFrames')
    drop = [save_capture(data, f'lanyard-drop-{i}.png') for i, data in enumerate(frames)]
    assert drop[-1][3] - drop[0][3] > 30, ('No downward entrance', drop)
    print('Drop entrance:', drop, flush=True)

    def capture(name):
        page.evaluate('window.__capture=null; window.__captureNext=true')
        page.wait_for_function('__capture!==null')
        return save_capture(page.evaluate('__capture'), name)

    slot = page.locator('#contactLanyard').bounding_box()
    page.mouse.move(slot['x']+slot['width']/2, slot['y']+slot['height']*.65)
    page.mouse.down()
    assert page.locator('#contactLanyardCanvas').evaluate("e=>e.style.cursor==='grabbing'")
    bounds=[]
    for side,x,y in [('right',1438,995),('left',2,5),('bottom',720,995),('upper-right',1438,5)]:
        page.mouse.move(x, y, steps=4)
        page.wait_for_timeout(500)
        b=capture(f'lanyard-drag-{side}.png')
        # The anchor reaches the top edge. Even extreme motion must leave
        # a margin around the card inside its own local canvas.
        assert b[0]>=3 and b[2]<=slot['width']-3 and b[1]==0 and b[3]<=slot['height']-3,(side,b)
        assert b[2]-b[0] < slot['width']*.53 and b[3] > slot['height']*.65,(side,b)
        bounds.append(b)
    assert bounds[0][2] > drop[-1][2]+70, bounds
    assert bounds[1][0] < drop[-1][0]-70, bounds
    page.mouse.up()
    page.wait_for_timeout(1200)
    release=capture('lanyard-release.png')
    assert max(abs(a-b) for a,b in zip(release,drop[-1])) < 30, release
    print('Drag boundaries:', bounds, flush=True)

    page.evaluate("document.querySelector('#certificates').scrollIntoView({behavior:'instant'})")
    page.wait_for_timeout(300)
    assert page.locator('#contactLanyardCanvas').evaluate("e=>getComputedStyle(e).visibility==='hidden'")
    page.evaluate("document.querySelector('#contactLanyard').scrollIntoView({behavior:'instant',block:'center'})")
    page.wait_for_timeout(500)
    assert page.locator('.contact-lanyard').get_attribute('data-entrance')=='dropped'
    page.screenshot(path=str(out/'lanyard-viewport-final.png'))
    print('Desktop viewport and entrance checks passed',flush=True)
    page.close()
    reduced = browser.new_page(viewport={'width':390,'height':1000},reduced_motion='reduce')
    reduced.goto(origin+'/index.html#contact',wait_until='networkidle')
    reduced.locator('#contactLanyard').scroll_into_view_if_needed()
    reduced.wait_for_selector('#contactLanyardCanvas')
    assert reduced.locator('.contact-lanyard').get_attribute('data-entrance')=='static'
    for width in [701,768,1024,1440]:
        reduced.set_viewport_size({'width':width,'height':1000})
        nav=reduced.locator('.nav-shell').bounding_box()
        cv=reduced.locator('#openCv').bounding_box()
        assert cv['x']+cv['width']<=nav['x']+nav['width']+1,(width,nav,cv)
    print('Reduced motion and navigation widths passed',flush=True)
    reduced.close()
    mobile=browser.new_page(viewport={'width':390,'height':1000},has_touch=True,is_mobile=True)
    mobile.on('pageerror',lambda e:errors.append(str(e)))
    mobile.goto(origin+'/index.html#contact',wait_until='networkidle')
    mobile.evaluate("document.querySelector('#contactLanyard').scrollIntoView({behavior:'instant',block:'center'})")
    mobile.wait_for_selector('#contactLanyardCanvas')
    mobile.wait_for_timeout(2500)
    slot=mobile.locator('#contactLanyard').bounding_box()
    y=slot['y']+slot['height']*.65
    scroll=mobile.evaluate('scrollY')
    cdp=mobile.context.new_cdp_session(mobile)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':195,'y':y}]})
    assert mobile.locator('#contactLanyardCanvas').evaluate("e=>e.style.cursor==='grabbing'")
    for x in range(210,381,17):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-40}]})
        mobile.wait_for_timeout(30)
    mobile.wait_for_timeout(300)
    assert abs(mobile.evaluate('scrollY')-scroll)<2,'Dragging the badge scrolled the page'
    assert mobile.locator('#contactLanyardCanvas').evaluate("e=>e.style.cursor==='grabbing'")
    mobile.screenshot(path=str(out/'lanyard-touch-drag.png'))
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    mobile.locator('#menuToggle').click()
    mobile.locator('.nav-link[href="#certificates"]').click()
    mobile.wait_for_function("location.hash==='#certificates'")
    assert mobile.locator('#menuToggle').get_attribute('aria-expanded')=='false'
    print('Touch drag and Cert navigation passed',flush=True)
    assert not errors,errors
    (out/'lanyard-viewport-verification.json').write_text(json.dumps({'drop':drop,'drag':bounds,'release':release,'errors':errors},indent=2))
    browser.close()
