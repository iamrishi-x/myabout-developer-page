# My About-Developer Page

A reusable "About the developer" section: a portrait drawn in animated 0s and 1s with binary rain and a cursor spotlight, frosted-glass cards, a binary-decode motto that loops, text that decodes when the section opens, and a neon name. Plain HTML, CSS and JS. No framework, no build step, no dependencies.

| Dark | Light |
|---|---|
| ![About page, dark mode](docs/about-dark.png) | ![About page, light mode](docs/about-light.png) |

## What is in here

| File | What it is |
|---|---|
| `index.html` | Demo page. The About section is the block between the `copy from here` / `to here` comments. |
| `about.css` | All styles, scoped under `.about-dev`. Colors, fonts and easing are `--ad-*` tokens at the top. |
| `about.js` | Portrait canvas, text decode and the looping motto. No dependencies. |
| `assets/developer.jpg` | The portrait the canvas turns into digits. Replace it with your own photo. |
| `docs/` | The screenshots above. |

## Try it

The portrait canvas reads the photo's pixels, which browsers block on `file://`. Serve the folder over http:

```bash
python -m http.server 8000
```

Open http://localhost:8000. Add `?theme=light` or `?theme=dark` to force a theme.

## Use it in another site

1. Copy `about.css`, `about.js` and `assets/developer.jpg` into your project.
2. Add the four font links from `index.html` (General Sans, DM Sans, JetBrains Mono, Instrument Serif), or change the `--ad-display`, `--ad-body`, `--ad-mono` and `--ad-serif` tokens to your own fonts.
3. Copy the `<section class="about-dev">` block into your page, link `about.css` in the head and load `about.js` at the end of the body.
4. Edit the content: name, bio, links, badge text, the motto, and the photo (`data-portrait` on the section). If you change the motto, change `TEXT` in `about.js` to match `#qFinal`.
5. Match the host site by overriding the `--ad-*` tokens (see below).

Single-page apps: the text decodes when the section first scrolls into view. Call `AboutDev.replay()` whenever your About route or tab opens to run it again.

## Make it match your site

Change tokens on `.about-dev` (or in your own stylesheet after `about.css`):

| Token | Controls |
|---|---|
| `--ad-primary`, `--ad-primary-hover`, `--ad-glow` | the button and link hover color |
| `--ad-text`, `--ad-text2`, `--ad-surface`, `--ad-border` | text, muted text, button surface, borders |
| `--ad-hero-bg`, `--ad-glass-bg`, `--ad-glass-border`, `--ad-hero-ink` | hero background, glass cards, accent ink |
| `--ad-bin`, `--ad-grad` | decoding digits and the motto shimmer |
| `--ad-nm-a`, `--ad-nm-b`, `--ad-nm-glow` | the two colors the name pulses between, and its glow |
| `--ad-display`, `--ad-body`, `--ad-mono`, `--ad-serif` | fonts |

Dark mode follows `<html data-theme="dark">`, or the OS setting when `data-theme` is not set. If you change `--ad-hero-bg`, also change the matching `bg` colors in `PAL` at the top of `binaryPortrait` in `about.js`, because the canvas paints its own background.

Portrait options (last line of the portrait block in `about.js`): `cell` is the digit size (smaller is sharper), `contrast` shapes the face, `rain: false` turns the binary rain off.

## Accessibility and performance

- `prefers-reduced-motion: reduce` turns off the decode, the motto loop, the name pulse and the portrait animation. The text and a still portrait frame show instead.
- Screen readers read the real text. The decoding digits are hidden from them.
- The canvas and the motto pause when the section is off screen or the tab is hidden.

## Prompt: add or update this page with an AI coding tool

Paste this into Claude Code, Codex or Cursor, from the root of the site you are working on. Fill in the three lines at the top. It works for adding the page to a new site and for updating a page you added earlier.

```text
Add (or update, if it already exists) an "About the developer" section on this website, based on https://github.com/iamrishi-x/myabout-developer-page

Content for the page:
- Name: <your name>
- Short bio: <1-2 sentences>
- Links: <GitHub, LinkedIn, repo, ...>
- Motto: <your quote>
- Photo: <path to the photo, or "use assets/developer.jpg as a placeholder">

How to do it:
1. Read the repo's README.md, index.html, about.css and about.js first. Do not guess the behaviour.
2. Inspect this site: framework (plain HTML, React, Next.js, Vue, Svelte, ...), how it is styled (Tailwind, CSS modules, a design-token file), its fonts, its colors, how it switches dark/light mode, and how pages or routes are added.
3. Port the section into this site's conventions. Keep the behaviour exactly: the binary-digit portrait canvas with rain and cursor spotlight, the [data-dx] decode on first view, the looping motto, the neon name pulse, the frosted-glass cards, the responsive layout below 760px.
4. Do not copy the demo's own look. Map the --ad-* tokens in about.css to this site's existing tokens: its primary color, text colors, surface and border colors, fonts and corner radius. Keep the emerald/neon-green accent only for the portrait, digits and glow unless this site's accent is clearly different, in which case adapt them too. Keep the card shape, spacing and type scale consistent with this site's other pages.
5. In a framework app, make it a component. Start the scripts from the framework's mount hook, clean up observers, timers and listeners on unmount, and call AboutDev.replay() when the About route or tab opens. Load about.js's logic without adding npm dependencies.
6. Keep: prefers-reduced-motion support, the dark/light behaviour of this site (update the PAL background colors in binaryPortrait to match the new hero background), the aria-label on the portrait, and a fallback when the photo fails to load.
7. If the page already exists, update it in place: keep the user's content, change only the styling, tokens and behaviour that differ, and list what you changed.
8. Run the site's build, lint and tests. Open the page, check light and dark mode and a phone-width viewport, and tell me what you verified and what you could not check.

Constraints: no new dependencies, no build-step changes, do not touch unrelated pages, and do not commit anything.
```

### Short version (for quick edits)

```text
Update the About-developer section to match this site's current style (tokens, fonts, radius, dark mode), keeping the behaviour from https://github.com/iamrishi-x/myabout-developer-page. Change only the About section's styles and content. Verify light, dark and mobile.
```

## Notes

- `assets/developer.jpg` is a personal photo. Replace it before you publish a site that is not about the same person.
- The decoding text uses `[data-dx]`: put that attribute on any plain-text element inside `.about-dev` (no child elements) and it decodes too.
- The sample content (name, GitHub links, motto) is placeholder text for you to replace.
