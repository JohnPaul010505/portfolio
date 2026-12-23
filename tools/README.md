# Portfolio verification

See the [motion audit](../PERFORMANCE_AUDIT.md) for measured results and limitations.

Run `verify-portfolio-motion.py` for the transition into the technology orbit, direction reversals, service panels, marquee, reduced motion and contact link. Run `verify-mobile-performance.py` and `verify-animation-lifecycle.py` for interaction and visibility checks. For a local profile use `performance-audit.py --url <portfolio-url> --label <name> --mobile`.

The page now loads the generated `css/site.bundle.css`. Run `npm run build:styles` after changing source CSS or rebuilding a component's CSS. Image derivatives can be regenerated with `python tools/optimize-assets.py`; original downloads are retained.

The interaction checks use browser emulation. Test on physical phones as well when they are available.

## Verified behavior

- Contact: the official React Bits Lanyard implementation drives a single woven strap, silver hardware, and glossy portrait badge. JPH is printed into the strap and badge textures, so it moves with the 3D objects. The existing portrait is preserved, with its existing sunglasses version in light mode.
- Badge dragging, email copying, the message dialog, theme switching, and responsive resizing pass. The complete composition stays between the headline and contact actions.
- The badge has a transparent canvas contained below the contact copy. It drops once as the slot enters view. Reduced motion shows the settled badge. Only a drag starting on the card captures the pointer.
- Large left/right/down drags and release inertia were checked against the rendered image bounds. Mobile touch dragging keeps the page stationary; the Cert menu link remains clickable and closes the mobile menu.
- About: Laser Flow occupies the full section, the profile card stays stationary, and light mode uses a subdued blue glow against a dark navy surface.
- Certificates: all three folders open, including keyboard activation and the real animated flap. Returning restores focus to the selected folder. Other Achievements is centered below the first two folders on desktop.
- All five supplied credentials appear in their galleries. The Cert navigation link leads to the archive.
- Preview dialogs open and close, restore focus, and fit on mobile. PDF and original-image downloads work. Cisco verification links come from the QR codes on the supplied certificates.
- Contact and archive layouts were checked at 375, 390, 430, 768, 1024, 1440, and 1920 pixels, with no horizontal overflow. No JavaScript errors or failed requests were recorded in the final runs.

## Run again

Install Python Playwright and its Chromium browser, then serve the portfolio directory. In a second PowerShell terminal:

```powershell
$env:PORTFOLIO_URL = 'http://127.0.0.1:5500/portfolio'
python tools/verify-certificates.py
python tools/verify-portfolio-motion.py
python tools/verify-contact.py
python tools/verify-lanyard-viewport.py
python tools/profile-scroll.py final
```

Set `PORTFOLIO_URL` to the actual URL of the directory containing `index.html`. Screenshots and JSON reports are written to `portfolio-final-review` inside Python's temporary directory. These checks use software WebGL so they can also run headlessly.

The scroll profiler writes to `jph-lanyard-review` in the same temporary directory. It measures animation callbacks, layout reads, and draw calls along About → Certificates → Contact. Its software-rendered frame timings are diagnostic, not a prediction of hardware GPU frame rate. About caches its card geometry, skips invisible shader regions, and renders only the visible viewport area with overscan; its lighting settings and rendering resolution are unchanged.

## Update assets

- Certificate records and instructions: `data/certificates.js` and `data/CERTIFICATES.md`.
- Badge textures: run `python tools/build-contact-textures.py <portfolio-url>` to compose the badge around the existing source photographs.
- Rebuild edited React components with `npm run build:certificates`, `npm run build:contact-lanyard`, or `npm run build:laser-flow`.
