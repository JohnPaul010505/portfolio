"""Run against a local portfolio server: PORTFOLIO_URL defaults to port 5531."""
import json
import os
import re
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

origin = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:5531').rstrip('/')
out = Path(tempfile.gettempdir()) / 'portfolio-nav-review'
out.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, color_scheme='dark', reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin, wait_until='networkidle')
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(200)
    nav = page.locator('.nav-shell')
    toggle = page.locator('#navToggle')
    controls = page.locator('#navControls')
    theme = page.locator('#themeToggle')

    def settled():
        page.wait_for_function("!document.querySelector('.nav-shell').hasAttribute('data-nav-moving')")

    def assert_compact():
        box, logo = nav.bounding_box(), toggle.bounding_box()
        assert 80 <= box['width'] <= 100, box
        assert abs(logo['x'] + logo['width']/2 - page.viewport_size['width']/2) < 1, (box, logo)
        assert toggle.get_attribute('aria-expanded') == 'false'
        assert controls.evaluate('(e) => e.inert')
        assert controls.evaluate('(e) => getComputedStyle(e).visibility') == 'hidden'

    # Responsive layout, restoration, keyboard exclusion and no hero layout shifts.
    for width in [320, 375, 390, 430, 700, 701, 768, 1024, 1440, 1920]:
        page.set_viewport_size({'width': width, 'height': 1000})
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        page.wait_for_timeout(300)
        box = nav.bounding_box()
        assert abs(box['x'] + box['width']/2 - width/2) < 1, (width, box)
        assert box['x'] >= 10 and box['x'] + box['width'] <= width - 10
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        last = page.locator('#openCv').bounding_box()
        assert last['x'] + last['width'] <= box['x'] + box['width'] - 5
        first = page.locator('#menuToggle' if width <= 700 else '.nav-link').first.bounding_box()
        logo = toggle.bounding_box()
        assert first['x'] >= logo['x'] + logo['width']
        hero = page.locator('.hero-inner').bounding_box()
        for _ in range(3):
            toggle.click()
            settled()
            assert_compact()
            page.locator('#themeToggle').evaluate('(e) => e.focus()')
            assert not controls.evaluate('(e) => e.contains(document.activeElement)')
            toggle.focus()
            page.keyboard.press('Tab')
            assert not controls.evaluate('(e) => e.contains(document.activeElement)')
            toggle.focus()
            page.keyboard.press('Enter')
            settled()
            assert abs(nav.bounding_box()['width'] - box['width']) < 1
            assert not controls.evaluate('(e) => e.inert')
            assert page.locator('.hero-inner').bounding_box() == hero
        if width in [390, 1440]:
            page.screenshot(path=str(out / f'nav-dark-{width}.png'))
            toggle.click()
            page.screenshot(path=str(out / f'nav-compact-{width}.png'))
            toggle.click()
        print(f'{width}px: centered, no overflow, 3 keyboard/mouse cycles restored', flush=True)

    # Resize while minimized, including crossing the mobile breakpoint.
    toggle.click()
    for width in [390, 1440, 375]:
        page.set_viewport_size({'width': width, 'height': 900})
        page.wait_for_timeout(180)
        assert_compact()
    toggle.click()
    page.locator('#menuToggle').click()
    menu = page.locator('#navLinks')
    assert menu.is_visible()
    assert abs(menu.bounding_box()['width'] - nav.bounding_box()['width']) <= 3
    page.screenshot(path=str(out / 'nav-mobile-menu.png'))
    toggle.click()
    assert_compact()
    toggle.click()
    assert page.locator('#menuToggle').get_attribute('aria-expanded') == 'false'
    page.locator('#menuToggle').click()
    page.keyboard.press('Escape')
    assert not menu.is_visible()
    assert page.evaluate("document.activeElement.id === 'menuToggle'")
    page.locator('#menuToggle').click()
    page.locator('.nav-link[href="#certificates"]').click()
    page.wait_for_function("location.hash === '#certificates'")
    assert not menu.is_visible()
    page.locator('#openCv').click()
    assert page.locator('#cvDialog').evaluate('(e) => e.open')
    page.keyboard.press('Escape')
    assert page.locator('.nav-social').count() == 2
    assert page.locator('.nav-social').first.get_attribute('href') == 'https://github.com/JohnPaul010505'
    page.evaluate("scrollTo({top:0,behavior:'instant'})")
    print('Mobile dropdown, Cert destination, CV dialog, and resize restoration passed', flush=True)

    # Run motion checks on the real page with unrelated WebGL entry points stubbed.
    # This keeps software-rendered shaders from starving the navbar's timeline.
    # The responsive/interaction checks above used the complete unmodified page.
    browser.close()
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, color_scheme='dark', reduced_motion='reduce')
    page.route(re.compile(r'/js/(?:journey|atmosphere|stack-crystal-loader|about-laser-loader|contact-lanyard-loader)\.js'), lambda route: route.fulfill(status=200, body=''))
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin, wait_until='networkidle')
    page.evaluate('document.fonts.ready')
    nav = page.locator('.nav-shell')
    toggle = page.locator('#navToggle')
    controls = page.locator('#navControls')
    theme = page.locator('#themeToggle')

    # The actual CSS transition must have intermediate widths and continuous reversal.
    page.set_viewport_size({'width': 1440, 'height': 1000})
    page.wait_for_timeout(200)
    page.emulate_media(reduced_motion='no-preference')
    page.wait_for_timeout(200)
    frames = page.evaluate("""async () => {
      const nav=document.querySelector('.nav-shell'), button=document.querySelector('#navToggle');
      const frames=[];
      button.click();
      // Sample the real CSS timelines deterministically: software WebGL can
      // delay headless rAF enough to skip an entire 420ms transition.
      const animations=nav.getAnimations({subtree:true});
      animations.forEach(animation => animation.pause());
      for(const time of [0,50,100,150,200,250,300,350,400,420]) {
        animations.forEach(animation => animation.currentTime=time);
        const box=nav.getBoundingClientRect(), logo=button.getBoundingClientRect();
        frames.push({time, width:box.width, x:box.x, y:box.y, logoX:logo.x,
          opacity:+getComputedStyle(document.querySelector('#navControls')).opacity});
      }
      animations.forEach(animation => animation.finish());
      return frames;
    }""")
    assert len({round(f['width']) for f in frames}) > 5, frames
    assert all(abs(f['x'] + f['width']/2 - 720) < 1 for f in frames)
    assert len({f['y'] for f in frames}) == 1
    assert_compact()
    assert all(f['opacity'] < .02 for f in frames if f['time'] >= 210)
    toggle.click()
    settled()
    # Toggle mid-flight six times; CSS reverses from its current rendered size.
    jumps = page.evaluate("""async () => {
      const nav=document.querySelector('.nav-shell'), button=document.querySelector('#navToggle');
      const changes=[];
      for(let i=0;i<6;i++) {
        const before=nav.getBoundingClientRect().width;
        button.click();
        changes.push(Math.abs(nav.getBoundingClientRect().width-before));
        await new Promise(resolve => setTimeout(resolve, 65));
      }
      return changes;
    }""")
    settled()
    assert max(jumps) < 2, jumps
    assert toggle.get_attribute('aria-expanded') == 'true'
    assert not controls.evaluate('(e) => e.inert')
    (out / 'nav-animation-frames.json').write_text(json.dumps(frames, indent=2))
    print('420ms animation: intermediate frames, stable centering, 6 smooth reversals passed', flush=True)

    # Native switch semantics, actual rolling animation, persistence, both themes.
    assert theme.get_attribute('role') == 'switch'
    assert theme.get_attribute('aria-checked') == 'true'
    theme.focus()
    before = page.locator('.bb8').evaluate('(e) => e.offsetLeft')
    page.keyboard.press('Space')
    page.wait_for_function("document.documentElement.dataset.theme === 'light'")
    page.wait_for_function("!document.documentElement.classList.contains('theme-changing')")
    assert theme.get_attribute('aria-checked') == 'false'
    assert page.evaluate("localStorage.getItem('portfolio-theme')") == 'light'
    after = page.locator('.bb8').evaluate('(e) => e.offsetLeft')
    assert abs(before-after) > 20, (before, after)
    assert page.locator('.bb8__head').bounding_box()['height'] > 5
    # Freeze unrelated WebGL motion for deterministic responsive screenshots.
    page.emulate_media(reduced_motion='reduce')
    for width in [1440, 390]:
        page.set_viewport_size({'width': width, 'height': 1000})
        page.wait_for_timeout(500)
        page.screenshot(path=str(out / f'nav-light-{width}.png'))
    page.reload(wait_until='networkidle')
    page.keyboard.press('Escape')
    page.wait_for_function("!document.documentElement.classList.contains('intro-active')")
    assert theme.get_attribute('aria-checked') == 'false'
    assert toggle.get_attribute('aria-expanded') == 'true'
    page.emulate_media(reduced_motion='reduce')
    theme.click()
    assert theme.get_attribute('aria-checked') == 'true'
    assert page.evaluate("document.documentElement.dataset.theme") == 'dark'
    assert theme.evaluate("e => getComputedStyle(e.querySelector('.bb8')).transitionDuration") == '0s'
    print('BB-8 day/night, keyboard activation, saved preference and reduced motion passed', flush=True)
    assert not errors, errors
    print('PASS: navigation suite; no browser runtime errors. Screenshots: ' + str(out), flush=True)
    browser.close()
