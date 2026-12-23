# Portfolio design

John Paul Hoquiton's portfolio is an editorial showcase of working web and mobile projects. Preserve the existing JPH artwork, portrait interaction, factual project copy, project screenshots, CV, and theme preferences.

## Visual language

- Ink `#0a0a0b`, warm paper `#fbf7ef`, dark surface `#141416`, dark text `#f5f5f3`, ice-blue dark accent `#9cb7d1`, amber light accent `#ad460b`.
- Instrument Serif for the name, project titles, and section headings; Inter for reading and controls; IBM Plex Mono for compact project metadata.
- Left-aligned editorial composition. On desktop, a sticky project index occupies a narrow column and the studies occupy the wider column. On mobile, one natural reading column replaces the sticky layout.
- A screenshot and its description belong together. Keep the complete screen visible and provide enlargement for details. The technology orbit retains the tools' original icon colors.
- Skills connects the stack and expertise sections in the fixed navigation. Keep Contact and the CV preview accessible. GitHub and Facebook live in the footer. On phones the portrait appears above the introduction and actions.

## Motion

The focal sequence is the relationship between the sticky index and the unfolding studies. Its active row and progress line reflect the actual scroll position. Project frames open from a small inset. The devices stay aligned with the star’s path. Scroll backward to reverse the effect.

Supporting motion is limited to major heading entrances, the scroll-linked typography ribbon, and short dialog transitions. Native document scrolling remains in control. Never pin the document, intercept the wheel, or hide essential content pending an animation.

The scroll-motion toggle persists locally. System reduced-motion preferences take priority. Content remains readable without JavaScript, and keyboard focus removes the project-frame transform immediately.

The intro plays on home page loads without playback buttons. Deep links and reduced motion go directly to the content. It traces the original JPH contours and vector outlines of the full name before filling them. Keep the original star route, trail, and navbar handoff. The splash and hero share an orbital background in the existing blue-gray palette: slow light traces, occasional shooting stars, and sparse twinkling stars. Decorative detail stays clear of the main reading area. Ambient motion pauses offscreen, in hidden tabs, and behind dialogs; its own pause control persists locally. Reduced motion stops the background loops and skips the intro, and Escape exits the intro immediately.

The preserved JPH drawing, logo docking, and hero entrance share one GSAP timeline. The single star dips gently below the logo, rounds the left edge of the hero copy, and sweeps left to right under the name. A soft horizontal mask follows the star's actual position to reveal the five content rows. The transparent portrait reveals from bottom to top without moving its layout. Its compact S-shaped orbit uses continuous curve tangents; all portrait variants retain their actual alpha edges with one pixel of clearance. Only the lower tail renders in front of the jacket; the star and upper orbit remain behind the portrait. Escape settles the entrance immediately. Preserve the original portrait interactions and keep the project viewer free of the star.

The star continues from the last featured study into the technology orbit. It and the eight technology icons share one angular phase, completing an orbit every 36 seconds. Hover, manual pause, leaving the viewport, hidden tabs, and open dialogs pause this motion. System reduced-motion and the existing scroll-motion preference take priority; the static diagram remains readable.

The settled stack reuses cached SVG paths and advances their dash offset. Icon and label masks stay unblurred, clear of the glow, and update without layout reads. Manual pause and hover ease the shared clock to rest; resuming eases it back to its steady speed. Offscreen and accessibility pauses stop immediately.

The stack uses a cosmic ellipse beside the editorial heading “My Development Stack.” A blue planet labeled “Tech Stack” anchors the diagram, with the eight existing tools in their original logo colors and upright names and categories. Keep the ink/paper themes and existing typography. The original technology descriptions remain available through the native “Explore the toolkit” disclosure.

## Gallery behavior

Each study has a shareable #case- link and three shortcuts into its gallery. Step numbers in the data count from one within the indicated platform. Each platform has its own screenshot count. Project covers show one laptop and one phone when both screen types exist. The viewer uses a single fixed laptop for desktop screenshots or a single fixed phone for mobile screenshots, with visible previous and next previews beside it. Arrows, keyboard navigation, neighbor selection, and horizontal swipes move the selected preview into the device screen over 850 milliseconds while the outgoing screenshot moves toward the opposite preview. The device frame and media viewport stay fixed. Platform switches crossfade the device in place. The viewer has no star or orbit; the main page keeps its existing artwork. Loading status and captions cannot resize the viewer. Closing immediately restores focus and page scroll. No gallery auto-advances.

Screens expose loading and retry states. A tap/click on the selected screen enlarges it, and the enlarged viewer offers fit-to-screen and actual-size modes. Escape closes the topmost dialog and restores focus. Vertical page scrolling remains native. Motion honors reduced-motion and the existing scroll-motion preference.

## Implementation

- `css/experience.css`: editorial study layout and gallery viewer.
- `js/scroll.js`, `css/scroll.css`: scroll choreography, index, and motion preference.
- `js/script.js`: project gallery, filters, and existing interactions.
- `css/devices.css`, `js/devices.js`: shared device frames, carousel positioning, and opening transition.
- `js/atmosphere.js`: animated SVG background with visibility and pause controls; the static asset is the fallback.
- `js/intro.js`, `js/journey.js`, `css/journey.css`: coordinated logo/hero entrance and the continuous scroll route.
- `js/stack-orbit.js`, `css/stack.css`: shared technology orbit clock and responsive diagram.
- Keep effects bounded to visible content; batch geometry reads before style writes.
