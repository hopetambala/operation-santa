# UI principles for Operation Santa

Written after the first usability session (S01, 2026-12-03), which found the UI cluttered, over-engineered and not pointing people to the next action. Agents and contributors follow these rules for every UI change. The `macos-ux-reviewer` agent (`.claude/agents/macos-ux-reviewer.md`) checks them.

## The bar

A first-time coordinator with an Airtable export and no coaching can say within five seconds, on any screen: **what is the one thing I do next?**

## Rules

1. **Subtract before you add.** Before writing new copy, a banner, a legend or a dialog, ask what can be removed. A change that only adds text says why removing something would not work.
2. **One primary action per screen, chosen by state.** The primary button names the next job with its count ("Review 4 addresses", "Plan routes"). When nothing is left, the screen says so and offers the next step. Everything else is secondary.
3. **State-driven sentences, not paragraphs.** Show the one line that fits the current state, not a paragraph covering every case. What a person might want to know but need not act on goes behind a disclosure ("What happens next?").
4. **No number without a unit and an action.** A count names what it counts (families, groups, addresses) and links to it. Explain a zero only when it could be mistaken for "all done".
5. **Say the reason in words, in the place it matters.** Not a code, chip or count that needs a tooltip.
6. **Copy budget.** At most one line of helper text per decision, and at most three lines in a dialog before its buttons. More goes behind a disclosure or does not ship.
7. **Unproven or optional features stay off the main path:** Settings ▸ Advanced, off by default.
8. **Synthetic data only** in every review, screenshot and test.

## macOS conventions (Apple Human Interface Guidelines)

The app is Tauri/React in a WKWebView, so these are matched in web styling, not AppKit. Check against Apple's current macOS HIG.

- **Clarity, deference, consistency.** Content leads, chrome stays quiet, use platform patterns before inventing one.
- **Navigation.** The four-step bar (Import ▸ Routes ▸ Letters ▸ Print) is the navigation. Sub-pages use a segmented control, not several filled buttons. One clear primary action per header.
- **Sheets for decisions.** Confirmations and short tasks are sheets with a default button and Cancel (Esc cancels, Return confirms). A destructive action is never the default.
- **Progressive disclosure.** Show the common case, fold the rest.
- **Controls.** Real controls (checkbox, segmented control, popup, stepper, text field), generous hit targets, selects that match inputs.
- **Settings.** App preferences live in the Settings window (⌘,). Per-season data (delivery window, target, limit, timing) is not an app preference and sits next to what it changes, in the planner.
- **Keyboard and menu bar.** Every command is in the menu bar with its standard shortcut where one exists; the app works from the keyboard; focus is visible. `hig.test.ts` checks that every menu item is handled and no shortcut is used twice.
- **Type and colour.** System font, the brand tokens, semantic colours, light and dark appearance, WCAG AA contrast, never colour alone for state.
- **Windows.** Remember size and position, sensible minimum size, nothing lost on resize, and unsaved work asks before it is lost.
- **Accessibility.** Labels on icon buttons, VoiceOver order matches reading order, motion respects Reduce Motion.
- **Progress.** Show it in place without moving the page.

## How we check

1. Before building a screen: write its primary action and the sentence for each state.
2. After building: run the `macos-ux-reviewer` agent on screenshots from the Dev app with synthetic data, cut what it flags, and repeat until it reports no blockers.
3. In a usability session: watch whether the participant names the next action unprompted. That is the real test.
