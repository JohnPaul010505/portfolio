# Portfolio motion audit

23 December 2026 ? GitHub Pages portfolio ? baseline `e021bab`

## Mobile load

I compared the original commit and the revised static files with Lighthouse 13.9.1, using the same Chromium executable, local HTTP server, default mobile simulation and performance category. These are individual lab runs. Scores vary with host load and neither run includes GitHub Pages network conditions.

| Metric | Original | Revised |
| --- | ---: | ---: |
| Performance | 71 | 83 |
| First Contentful Paint | 2.10 s | 1.43 s |
| Largest Contentful Paint | 5.54 s | 4.43 s |
| Total blocking time | 232 ms | 83 ms |
| Speed Index | 4.32 s | 3.15 s |
| Cumulative Layout Shift | 0 | 0 |
| Transferred | 1.52 MB | 1.32 MB |

The 2.5 s LCP goal remains open. Lighthouse identified the hero portrait image inside the SVG depth mask. Most of its measured delay occurred after the resource had loaded. The retained splash and handoff still cost time on a cold visit. A touch, wheel, Escape, reduced motion, or a direct link to a lower section bypasses the wait. The interaction timing samples do not establish field INP or sustained 60 FPS on physical phones.

## Scroll profiling

A Chromium test scrolled a 390 ? 844 touch viewport back and forth by 72 CSS px on either side of a fixed starting point for 2.8 seconds per section. It sampled browser animation frames, long tasks and DevTools performance counters. The device scale factor was 1.5. Results are single runs on a software renderer. The frame intervals describe page scrolling, not the rate of the individual shader animations.

| Section | Median frame interval | 95th percentile | Intervals above 33.4 ms | Long tasks | JS heap after GC |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stack, original | 50.0 ms | 66.7 ms | 42/60 | 1 | 3.7 MiB |
| Stack, revised | 16.7 ms | 33.3 ms | 1/159 | 0 | 3.7 MiB |
| Contact, original | 150 ms | 333.4 ms | 17/17 | 20 | 6.7 MiB |
| Contact, revised | 16.7 ms | 33.4 ms | 6/151 | 0 | 6.3 MiB |

The intro still showed variability. The original splash released at 2.07 s and the last revised run at 1.90 s, with a worst frame gap of 167 ms and 350 ms respectively. A separate revised run took 2.21 s. The intro can still stutter on a busy device. Short heap samples also cannot exclude slow leaks.

## Findings and changes

- **Splash and hero.** The splash and hero initialized separate moving skies. SVG path geometry was read after writes during drawing. The intro now starts from deferred scripts, samples paths in memory, reuses the finished ribbon during docking, and releases the page as the logo starts docking. One animated sky takes over from the illustrated splash background.
- **Traveling light and stack.** A viewport-fixed layer and the scroll animation could lag behind the page. In the original 390 ? 844 reversal test the largest vertical error was 219 px. Centering the diagram could also scroll its own section by 89 px because the decorative horizon extended past the bottom. The traveling layer now moves in document coordinates. The partial and completed ellipses share the diagram's coordinates and clock. Overflow clipping keeps the horizon from creating a nested scroll area. Native lazy loading defers the eight logos.
- **Contact.** A full-window WebGL surface and a strap anchored above the headline amplified off-center drags. A shorter strap anchors inside the badge slot. Pointer movement is projected onto a fixed plane with limited travel, tilt and release velocity. Only the card captures a drag. A flat preview can appear while the bundle loads. The renderer starts on entry and uses fewer physics steps. The compact tier uses simpler lighting and skips environment generation. During a native swipe the page carries the last rendered frame, and swinging resumes on scroll idle. A captured card drag takes priority.
- **Services.** The new layout follows the provided reference. It uses the original fonts, four services and existing skills. Six small local SVGs supply the illustrations, stars and horizon. One accordion panel opens at a time, with keyboard controls and synchronized expanded and inert states. The marquee and glow pause outside the viewport. Reduced motion disables their continuous movement.

## Interaction checks

- The largest measured center difference during six fast direction changes was 0.05 CSS px across Chromium at 390, 768, 1024 and 1440 px and WebKit at 375 px. The phone checks also verified the partial arc, including the position of its star on the tilted ellipse.
- All four panels opened by keyboard, with working previews and one expanded panel at a time. The marquee moved without scrolling and stopped under reduced motion. The contact link reached its destination.
- Chromium and WebKit mobile profiles passed the portrait, theme, four project galleries, platform switching, zoom, certificate preview, contact dialog and responsive layout checks. Separate tests covered the CV, email clipboard, menu, pointer capture, touch drags, rapid corner reversals and return to rest. Synthetic visibility tests recorded no hidden WebGL draws for Stack, About and Contact.
- Among recorded interaction IDs with event entries of 16 ms or more, the median of each interaction's longest entry was 88 ms for Chromium and 160 ms for WebKit. Peaks reached 264 ms and 424 ms respectively. These include software rendering and automated inputs. The 200 ms target is unconfirmed.

## Files

| Area | Sources |
| --- | --- |
| Structure, artwork and styling | `index.html`, `assets/expertise/*.svg`, `css/expertise.css`, `css/style.css`, `css/experience.css`, `css/scroll.css`, `css/site.css` |
| Page interactions | `js/script.js`, `js/scroll.js`, `js/theme.js` |
| Intro and orbit | `js/intro.js`, `js/atmosphere.js`, `js/journey.js`, `js/stack-orbit.js`, `components/CrystalizedBall.tsx`, `css/intro.css`, `css/journey.css`, `css/stack.css` |
| Badge | `components/Lanyard.jsx`, `js/contact-lanyard-loader.js`, `js/contact-lanyard-entry.jsx`, `css/contact-lanyard.css` |
| Generated deployable files | `css/site.bundle.css`, `js/stack-crystal.bundle.js`, `js/contact-lanyard.bundle.js` |
| Verification | `tools/verify-portfolio-motion.py`, `tools/verify-contact.py`, `tools/verify-lanyard-viewport.py`, `tools/README.md` |

Removed the unused `js/vendor/ScrollTrigger.min.js` and updated `js/vendor/README.md`. GSAP and MotionPathPlugin remain local. No new production dependencies were added.

See [verification instructions](tools/README.md) for the Playwright checks. Device profiles use Chromium and WebKit on this computer. Physical Android, iOS Safari, Messenger and Facebook in-app browsers still need device verification.
