"""Check alignment during native scrolling and the four responsive services."""
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

origin = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:5531/').rstrip('/')
out = Path(tempfile.gettempdir()) / 'portfolio-final-review'
out.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    for engine, widths in [('chromium', [390, 768, 1024, 1440]), ('webkit', [375])]:
        browser = getattr(playwright, engine).launch()
        page = browser.new_page(viewport={'width': widths[0], 'height': 844},
                                has_touch=True, color_scheme='dark')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(origin + '/#home', wait_until='domcontentloaded')
        page.wait_for_function("!document.documentElement.classList.contains('intro-active')")
        assert not page.locator('main').evaluate('e=>e.inert')
        page.keyboard.press('Escape')
        for width in widths:
            page.set_viewport_size({'width': width, 'height': 844})
            orbit = page.locator('#stackOrbit')
            orbit.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_timeout(650)
            assert page.locator('#stack').evaluate("e=>e.scrollTop===0"), 'Nested scroll moved the orbit'
            if width < 500:
                orbit.evaluate("(e)=>scrollBy({top:e.getBoundingClientRect().top-391,behavior:'instant'})")
                page.wait_for_timeout(200)
                assert page.locator('.star-journey').get_attribute('data-phase') == 'wrap'
                assert page.locator('.stack-flight').is_visible()
                # Test the star itself against the ellipse in its rotated frame.
                radius = orbit.evaluate("""e=>{
                    const r=e.getBoundingClientRect();
                    const m=e.querySelector('.stack-flight-star').getScreenCTM();
                    const x=m.e-r.left-r.width/2, y=m.f-r.top-r.height/2;
                    const t=Math.PI/15, c=Math.cos(t), s=Math.sin(t);
                    return Math.hypot((x*c-y*s)/(r.width*.43), (x*s+y*c)/(r.height*.34));
                }""")
                assert abs(radius-1)<.015,(width,radius)
            orbit.evaluate("e=>scrollBy({top:e.getBoundingClientRect().top-80,behavior:'instant'})")
            page.wait_for_selector('.stack-flight:visible')
            # Compare rendered paths with the HTML diagram on the first paint
            # after each scroll, even when the animation callback hasn't run.
            errors_px = orbit.evaluate("""async orbit => {
                const results = [];
                for (const delta of [55, 75, 60, -50, -90, -50]) {
                    scrollBy({top: delta, behavior: 'instant'});
                    await new Promise(requestAnimationFrame);
                    const b = orbit.getBoundingClientRect();
                    const r = orbit.querySelector('.journey-stack-ribbon path').getBoundingClientRect();
                    results.push(Math.max(Math.abs(r.top+r.bottom-b.top-b.bottom),
                                          Math.abs(r.left+r.right-b.left-b.right))/2);
                }
                return results;
            }""")
            assert max(errors_px) < 2, (engine, width, errors_px)
            assert orbit.locator('.stack-logo img').count() == 8
            orbit.locator('.stack-logo img').evaluate_all('images=>Promise.all(images.map(image=>image.decode()))')
            orbit.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            page.wait_for_timeout(850)
            page.screenshot(path=out / f'{engine}-stack-{width}.jpg')
            page.locator('#approach').evaluate("e=>e.scrollIntoView({behavior:'instant'})")
            page.wait_for_timeout(720)
            page.screenshot(path=out / f'{engine}-services-{width}.jpg')
            for number in [2, 3, 4, 1]:
                button = page.locator(f'#expertiseTrigger{number}')
                button.press('Enter')
                panel = page.locator(f'#expertisePanel{number}')
                page.wait_for_timeout(510)
                assert button.get_attribute('aria-expanded') == 'true'
                assert page.locator('.expertise-trigger[aria-expanded=true]').count() == 1
                assert page.locator('.expertise-panel[inert]').count() == 3
                assert panel.evaluate('e=>e.offsetHeight>80 && e.scrollWidth<=e.clientWidth+1')
                panel.scroll_into_view_if_needed()
                panel.locator('img').evaluate('e=>e.decode()')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            print(engine, width, 'orbit max error', round(max(errors_px), 2), 'px, four panels OK', flush=True)
        ribbon = page.locator('.type-ribbon .marquee-track')
        page.locator('.type-ribbon').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(200)
        x = ribbon.bounding_box()['x']
        page.wait_for_timeout(380)
        assert abs(x - ribbon.bounding_box()['x']) > 2
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(200)
        assert ribbon.evaluate("e=>getComputedStyle(e).animationName==='none'")
        assert not page.locator('.stack-flight').is_visible()
        page.locator('#expertiseTrigger1').click()
        assert page.locator('.expertise-panel[inert]').count() == 4
        page.locator('.expertise-cta').click()
        page.wait_for_function("location.hash==='#contact'")
        assert not errors, errors
        browser.close()
        print(engine, 'marquee, reduced motion, collapse and contact link OK', flush=True)
