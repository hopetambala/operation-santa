---
title: Brand
parent: Reference
nav_order: 7
description: "Operation Santa's logo, colors, type and plain-words rules, for anyone making something for the project."
---

# Brand

Operation Santa is the Pasadena Jaycees' planner for Christmas Eve gift deliveries: sign-ups in, routes planned, letters checked, team packets printed. Many of the people using it are older volunteers who use it a few times a year. Everything here serves one rule: **a first-time volunteer can read it, find it and press it without help.** Warmth comes from three holiday colors used sparingly, never from decoration.

Use this page when you make anything for Operation Santa: a screen in the app, a page in these guides, a sign-up flyer or a slide for the committee.

{: .note }
The mark is Operation Santa's own. It isn't the Pasadena Jaycees' logo and doesn't replace it. Anything that speaks for the chapter still uses the Jaycees' logo.

## Logo

<div class="logo-row">
  <figure>
    <img src="{{ '/assets/images/opsanta-mark.svg' | relative_url }}" alt="The Operation Santa mark: a gold North Star on a green tile, with a dotted route leading up to it" width="96" height="96">
    <figcaption>The mark</figcaption>
  </figure>
  <figure>
    <img src="{{ '/assets/images/opsanta-mark-mono.svg' | relative_url }}" alt="The Operation Santa mark in one color" width="96" height="96">
    <figcaption>One color</figcaption>
  </figure>
  <figure>
    <img src="{{ '/assets/images/opsanta-app-icon.svg' | relative_url }}" alt="The Operation Santa app icon" width="96" height="96">
    <figcaption>App icon</figcaption>
  </figure>
</div>

The mark is a green tile with a gold four-point star, the North Star, for the North Pole every route starts and ends at. A dotted route leads up to it from a family's door.

- **The mark** is for screens and color print: [opsanta-mark.svg]({{ '/assets/images/opsanta-mark.svg' | relative_url }}).
- **One color** is for single-ink printing, in forest green: [opsanta-mark-mono.svg]({{ '/assets/images/opsanta-mark-mono.svg' | relative_url }}).
- **The app icon** has the margin each platform expects: [opsanta-app-icon.svg]({{ '/assets/images/opsanta-app-icon.svg' | relative_url }}).

**The name is set in type, not drawn.** Put the mark first, then "Operation Santa" in {{ site.data.santa.body }}, extra bold, in ink. Under it, put "Pasadena Jaycees" smaller, in muted grey:

<div class="lockup-sample">
  <img src="{{ '/assets/images/opsanta-mark.svg' | relative_url }}" alt="" width="40" height="40">
  <span><strong>Operation Santa</strong><small>Pasadena Jaycees</small></span>
</div>

- Keep clear space around the mark of at least half its width.
- The smallest sizes are 16px for the mark alone and 32px for the mark with the name.
- Don't recolor the mark, rotate the star, add shadows or glows, or put it on a route color.
- Don't use it as a list bullet.

## Color has a job

These swatches show the [dLite](https://hopetambala.github.io/style-dictionary-dlite/catalog.html) light palette. Pair each badge with a word and each route color with its route number.

| Job | Colors | Rule |
|---|---|---|
| Ground | <span class="swatch" style="background:{{ site.data.santa.colors.background }}"></span>Paper `{{ site.data.santa.colors.background }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.surface-base }}"></span>Surface `{{ site.data.santa.colors.surface-base }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.surface-sunken }}"></span>Sunken `{{ site.data.santa.colors.surface-sunken }}` | Paper goes behind the page, surface for panels and inputs, and sunken for hover and neutral badges. |
| Text | <span class="swatch" style="background:{{ site.data.santa.colors.text-primary }}"></span>Ink `{{ site.data.santa.colors.text-primary }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.text-secondary }}"></span>Text `{{ site.data.santa.colors.text-secondary }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.text-tertiary }}"></span>Muted `{{ site.data.santa.colors.text-tertiary }}` | Ink for names and headings, text for body, muted for secondary lines. Never lighter than muted. |
| Go | <span class="swatch" style="background:{{ site.data.santa.colors.action-primary }}"></span>Forest `{{ site.data.santa.colors.action-primary }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.text-link }}"></span>Forest light `{{ site.data.santa.colors.text-link }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.feedback-success-bg }}"></span>Forest fill `{{ site.data.santa.colors.feedback-success-bg }}` | One forest button per screen, the main action. Forest light is for links and "ready". The fill is for calm backgrounds. |
| Blocks work | <span class="swatch" style="background:{{ site.data.santa.colors.site-red }}"></span>Crimson `{{ site.data.santa.colors.site-red }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.feedback-danger }}"></span>Crimson dark `{{ site.data.santa.colors.feedback-danger }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.feedback-danger-bg }}"></span>Crimson fill `{{ site.data.santa.colors.feedback-danger-bg }}` | Only for things that stop work, such as errors and the purge, and counts of them. Never for decoration. |
| Needs a look | <span class="swatch" style="background:{{ site.data.santa.colors.feedback-warning }}"></span>Gold dark `{{ site.data.santa.colors.feedback-warning }}`<br><span class="swatch" style="background:{{ site.data.santa.colors.feedback-warning-bg }}"></span>Gold fill `{{ site.data.santa.colors.feedback-warning-bg }}` | Warnings that don't block, such as proposed flags or a "doesn't fit" note. |
| Focus | <span class="swatch" style="background:{{ site.data.santa.colors.focus-ring }}"></span>Gold `{{ site.data.santa.colors.focus-ring }}` | The keyboard focus ring is gold by default. The Mac app uses its primary action color. |
| Decoration | <span class="swatch" style="background:{{ site.data.santa.colors.brand }}"></span>Star gold `{{ site.data.santa.colors.brand }}` | The North Star in the logo and empty-screen pictures. Never text. |

### Route colors

Mail merge uses route colors. The planner shows the selected route in blue, with arrows for the direction of travel. Stop numbers also appear in the list and on printed covers.

| Route | Color | Route | Color |
|---|---|---|---|
| 1 | <span class="swatch" style="background:{{ site.data.santa.colors.route-1 }}"></span>`{{ site.data.santa.colors.route-1 }}` | 6 | <span class="swatch" style="background:{{ site.data.santa.colors.route-6 }}"></span>`{{ site.data.santa.colors.route-6 }}` |
| 2 | <span class="swatch" style="background:{{ site.data.santa.colors.route-2 }}"></span>`{{ site.data.santa.colors.route-2 }}` | 7 | <span class="swatch" style="background:{{ site.data.santa.colors.route-7 }}"></span>`{{ site.data.santa.colors.route-7 }}` |
| 3 | <span class="swatch" style="background:{{ site.data.santa.colors.route-3 }}"></span>`{{ site.data.santa.colors.route-3 }}` | 8 | <span class="swatch" style="background:{{ site.data.santa.colors.route-8 }}"></span>`{{ site.data.santa.colors.route-8 }}` |
| 4 | <span class="swatch" style="background:{{ site.data.santa.colors.route-4 }}"></span>`{{ site.data.santa.colors.route-4 }}` | 9 | <span class="swatch" style="background:{{ site.data.santa.colors.route-9 }}"></span>`{{ site.data.santa.colors.route-9 }}` |
| 5 | <span class="swatch" style="background:{{ site.data.santa.colors.route-5 }}"></span>`{{ site.data.santa.colors.route-5 }}` | 10 | <span class="swatch" style="background:{{ site.data.santa.colors.route-10 }}"></span>`{{ site.data.santa.colors.route-10 }}` |

Routes after 10 reuse the colors in order. The color helps; the number decides.

## Easy to read

- Text is at least 4.5 times darker or lighter than what's behind it, and control borders and the focus ring at least 3 times. That's the WCAG AA standard.
- Use 16px body text and 44px touch targets as a starting point. The Mac app uses the system font and smaller native controls.
- Steps and tabs always show their names. An icon may stand alone only for close (×), the up and down arrows, and pin.

## Type

The guides and Windows app use **{{ site.data.santa.body }}**. The guides serve a local copy under the SIL Open Font License. On macOS the app uses the system font. Printed packets use bundled fonts for consistent rendering.

A child's letter preview uses **{{ site.data.santa.letter }}** on warm paper.

## Space, shape and depth

- Panels have rounded corners and one soft shadow. Don't put cards inside cards, and don't use gradients or colored side stripes.
- A screen reads top to bottom: the title, what's left to do, then the work.
- There is no decorative motion. The only animation is a spinner on an action that's running, and it stops for anyone whose computer is set to reduce motion.
- A disabled button is faded, and a nearby line says why, for example "Look at the flagged letters first".

## Words

- **Plain words from the volunteer's side.** Say *family*, *route*, *stop*, *team*, *team lead*, *North Pole* (the place every route starts and ends), *letter*, *packet*, *sticker*. Never a system word like *geocode cache*, *entity* or *payload*, or a planning-document ID.
- **Say what happens.** A button names its action: "Plan routes", "Print all 45 routes (one PDF)", "Try saving again". The confirmation uses the same words: "45 routes planned. Longest 3h 41m."
- **A problem says what's wrong and what to do.** For example: "36 home deliveries have no route: 30 don't fit within the 3h 45m limit, 4 need an address, 2 are out of area. Route them or record cancellations before printing every route. Add teams if the routes are full." No apologies, no "Oops".
- **Count things.** Lead with what's left: "21 to check", "6 letters to look at", "1 needs a reprint".
- **Sentence case** for buttons, headings and tabs. Uppercase only for small labels.
- **Real formats:** "4:30 PM", "3h 45m", "Route 07", "#26014" for an Entry ID, "Unit 4B".
- **No emoji.** The print font can't draw them, and they read as decoration.
- Say **"you"** to the person using the app. The app never says "I" or "we".

## Icons

- Icons are [Lucide](https://lucide.dev) line icons: 18px in rows and buttons, 20px in the sidebar, in the color of the text next to them.
- An icon always sits next to a word, except the four listed under [Easy to read](#easy-to-read).
- Holiday icons (tree, gift, star) appear only on empty screens and in the logo, never as markers in lists.

## Appearance and printing

The app and the street map follow the system’s light or dark appearance. Letter previews and printed maps stay light.

Route colors appear on the packet’s cover map. Route sheets, letters, and labels use their own print layout.
