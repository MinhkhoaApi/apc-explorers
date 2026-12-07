# Page style guide (applies to every page, new and existing)

Agreed with the project owner on 7 Dec 2026. Every new page, and every change to an existing page, follows these rules.

## 1. Content style: a visual design guideline, not an essay
- **Keywords, not paragraphs.** Short labels, bullet keywords, numbers with units. A lead paragraph is at most 2 sentences.
- **Show, don't tell.** Every section has at least one visual: a dimensioned drawing, diagram, flow/procedure chart, comparison table or photo.
- **Procedures as steps.** Approval routes and design processes are numbered step diagrams, not prose.
- **Interactive where it helps.** Calculators, layer toggles, tap-for-details, sliders (see social-housing tabs "Layout, units & regulations" and "Min. layouts & cost estimate").
- **Short video clips** where motion explains better than a drawing (construction sequence, how a system works). Keep clips ≤ 60 s, muted, with captions; use `<video controls preload="none" playsinline>` with a poster image, MP4 ≤ 5 MB in the page folder, or a `youtube-nocookie.com` embed with `loading="lazy"`. Only clips we made or that are licensed for reuse, with the source credited.
- **Images:** our own drawings, or images we may reuse, credited under the image. Never copy press or developer photos; link to them instead.
- **Accuracy:** every rule cites its source (decree, QCVN/TCVN with clause). Anything not checked against an official text gets `<span class="flag">Verify</span>`.

## 1b. Typography (shared `apc.css`, linked in every page's `<head>`)
- **Page title (h1):** UPPERCASE, heavy (900), so each page is recognised at a glance.
- **Intro at the top, chips, series links:** smaller, muted, *italic*: they support, they don't compete with the content.
- **Section intro (`p.lead`), notes (`.why`), sources, captions (`figcaption`, `.cap`, `.svgfoot`):** smaller, muted, *italic*. Key words inside a note stay bold and full colour.
- Content (drawings, tables, calculators, headings) keeps full size and contrast.

## 2. Menu (tabs)
- Use `nav.tabs` with `button[data-tab]` and `section.tab#id`, plus the shared `<style id="apc-tabs">` block (copy it from any page): all tabs visible in a numbered grid, uppercase and bold, 2 per row on phones. No horizontal scroll bar.
- **Order from general to detailed:** basics / types / principles → procedure → tools and detailed topics → rules and HCMC vs Hanoi comparisons → source check / documents → self-test last.
- The first tab opens by default (the shared script at the end of `<body>` does this); `#section` links still work.
- Every tab ends with the shared "what next" card from `apc-nav.js` (load it with `<script src="../apc-nav.js"></script>` before `</body>`; link `../apc.css` before `</head>`): a progress bar, a red **Next** button with the next tab's name and a one-line teaser (taken from the tab's first `p.lead`, so write a good lead), **Back to top**, **Back to section 01** and **All topics**. On the last tab, Next opens the next topic page in the series. Add a new page to `PAGES` in `apc-nav.js` in series order.
- **Next must land on content.** Pressing Next (or ◀ ▶ in the section bar) opens the tab and scrolls so its title (`.apchead`, added automatically: "02 / 11 · NAME") sits just under the top edge. No scrolling back up to find where the new section starts.
- A compact **section bar** (☰ menu · current section · ◀ ▶) slides in at the top once the big menu has scrolled out of view.
- **Google Sites:** pages run in a cross-origin iframe. Inside a frame, `apc-nav.js` turns the page into a fixed-height app: `<body>` fills the frame and scrolls on its own (window scroll calls and scroll events are routed to it), so content of any length stays reachable even when the frame cannot scroll and its height was never updated. Set the embed height once to about one screen (**800 px** on desktop) and never resize it after content edits. If a frame is taller than the page, Next opens the next section directly below the one just finished.
- The page keeps the floating `#toTop` button.
- **Company footer** (small, muted, all items linked) is added at the end of every page by `apc-footer.js`, loaded automatically by `apc-nav.js`; pages without `apc-nav.js` load `../apc-footer.js` directly. Edit its text and links only there. It sits at the end of the scrolling content (not fixed), so the Google Sites footer can be turned off.

## 3. Phones
- Check at 390 px wide: no sideways page scroll (`document.documentElement.scrollWidth` must equal the viewport). Wide tables go in `.scroll`; wide drawings pan inside their own box.
- Body text ≥ 16 px, tap targets ≥ 44 px.

## 4. Before publishing
- Bump the cache name in `sw.js` (`const C='apc-vNN'`). Pages always load fresh from the network, so Google Sites embeds update after a hard reload.
- Open the page in a browser at 1300 px and 390 px: no console errors, every tab renders.
- Add the page to `index.html` and to `P` in `sw.js`.
