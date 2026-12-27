---
name: slide-layout
description: "Picks the layout pattern, grid, hierarchy and reading order for one slide. Use when arranging content on a single slide."
---

# Slide Layout

Arrange one slide so the eye reads the message first and the proof second.

## Input

- The slide's title, content elements, and any template constraints.

## Depth

- **Quick view**: the content is small and clear. Name the pattern and give the text wireframe.
- **Full layout**: give the layout spec with positions and sizes, then the wireframe.
- **Do not lay out the slide** as given when it holds two messages or two main exhibits. Say what must leave, and lay out what stays. Use `recommendation-deck` to split the slide and `appendix-builder` for backup material.

## Method

1. Choose a pattern that fits the content:
   - One exhibit, full width.
   - Exhibit with a takeaway sidebar.
   - Two columns for a comparison.
   - 2x2 matrix.
   - Process or flow, left to right.
   - Timeline.
   - Table.
   - Text only, with 3 points or fewer.
2. Apply the grid and margins from the `visual-consistency` spec, or a standard grid if none exists.
3. Set hierarchy: title, then main exhibit, then callouts, then footnotes and source.
4. Follow reading order: top-left to bottom-right.
5. Keep one main exhibit per slide. Leave white space.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Do not fit everything by shrinking it.** When the content needs two main exhibits, or body text under the template's smallest size, the slide holds too much. Name what moves to backup or to a second slide. Keep the exhibit that proves the title.
2. **Choose the pattern from the relation in the content.** Name the relation first: proof of one claim, comparison, sequence, or parts of a whole. Two columns for things that are not compared, or a flow for steps with no order, tells the reader something false.
3. **The proof gets the most space.** The main exhibit takes at least half of the content area. A sidebar wider than a third competes with it.
4. **The sizes must add up.** In each row, the margins, zones and gaps total 100% of the width. Down the slide, no zone overlaps another, the title zone or the footer. Do the sums before you present.
5. **Place each element where the eye needs it.** The takeaway sits to the right of the exhibit or under it, never above it. A callout sits beside the mark it explains. The source sits at the bottom, under the exhibit.
6. **Keep to the template.** When the person gives a title zone, a footer or margins, place nothing else in them. When they give none, state your grid and mark it [Assumption].
7. **Do not reword to make the content fit.** When the text is too long for its zone, give the zone's limit in words and flag the text to `slide-copy-editor`.
8. **The wireframe and the spec show the same zones.** Use the same names in the same order in both.

Read `references/worked-example.md` when the slide has a table or a sidebar. It shows one layout done wrongly and then correctly.

## Output

1. Layout spec: Zone | Content | Position and size as % of slide width and height.
2. A simple text wireframe of the zones.
3. One line for each element you left off the slide, with where it goes.

## Quality bar

- The message is visible in 3 seconds.
- All elements align to the grid.
- The widths in each row total 100%, and there is one main exhibit.

## Boundaries

- Not for deck-wide style rules: use `visual-consistency`.
- Not for wording: use `slide-copy-editor` or `action-titles`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
